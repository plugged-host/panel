# plugged.host: staged restore verification, without real credentials or a network.
import os
from pathlib import Path
import pwd
import sys
import tempfile
import unittest
from unittest.mock import patch
import uuid

sys.path.insert(0, str(Path(__file__).resolve().parents[2] / 'docker/edge-node'))
import restore
from verify import digest


def tree(path):
    fd = os.open(path, os.O_DIRECTORY)
    try:
        return digest(fd)
    finally:
        os.close(fd)


class RestoreTest(unittest.TestCase):
    def setUp(self):
        tmp = tempfile.TemporaryDirectory()
        self.addCleanup(tmp.cleanup)
        self.root = Path(tmp.name) / 'volumes'
        self.root.mkdir()
        self.job = dict(host='files.example.com', port=22, public='test',
                        server=str(uuid.uuid4()), password='test')
        self.target = self.root / self.job['server']
        self.owner = pwd.getpwuid(os.getuid())
        self.tamper = False

    def transfer(self, args, cwd, **kwargs):
        self.assertIn('-oStrictHostKeyChecking=yes', args)
        files = cwd / 'files'
        files.mkdir()
        (files / 'empty directory').mkdir()
        (files / '.hidden').write_bytes(b'current')
        (cwd / 'proof').write_bytes(tree(files))
        if self.tamper:
            (files / '.hidden').write_bytes(b'changed')

    def attempt(self):
        with patch.object(restore.subprocess, 'run', self.transfer):
            restore.restore(self.job, self.root, self.owner)

    def test_publish_once(self):
        self.attempt()
        self.assertEqual((self.target / '.hidden').read_bytes(), b'current')
        with self.assertRaises(ValueError):
            self.attempt()

    def test_changed_contents(self):
        self.tamper = True
        with self.assertRaises(ValueError):
            self.attempt()
        self.assertFalse(self.target.exists())

    def test_drill(self):
        self.job['drill'] = True
        self.attempt()
        self.assertFalse(self.target.exists())

    def test_empty_links_and_partial(self):
        with self.assertRaises(ValueError):
            tree(self.root)
        (self.root / 'escape').symlink_to(self.root.parent)
        with self.assertRaises(OSError):
            tree(self.root)
        (self.root / '.ph-rsync-partial').mkdir()
        with self.assertRaises(ValueError):
            tree(self.root)
