# plugged.host: exercise real HTTP streaming against temporary volumes.
import hmac
import io
import os
from pathlib import Path
import tempfile
import threading
import time
import unittest
import urllib.error
import urllib.request
import uuid
import zipfile

import worker


class Recovery(unittest.TestCase):
    def setUp(self):
        temp = tempfile.TemporaryDirectory()
        self.addCleanup(temp.cleanup)
        cwd = os.getcwd()
        os.chdir(temp.name)
        self.addCleanup(os.chdir, cwd)
        self.node = uuid.uuid4().hex
        self.server = str(uuid.uuid4())
        self.path = Path('old1', self.server)
        self.path.mkdir(parents=True)
        self.http = worker.ThreadingHTTPServer(('127.0.0.1', 0), worker.Handler)
        self.http.key = os.urandom(32)
        self.http.root = temp.name
        threading.Thread(target=self.http.serve_forever, daemon=True).start()
        self.addCleanup(self.http.server_close)
        self.addCleanup(self.http.shutdown)

    def ticket(self, seconds=90):
        data = f'v1.{int(time.time())+seconds}.{uuid.uuid4().hex}.{self.node}.old1.{self.server}'
        return data + '.' + hmac.digest(self.http.key, data.encode(), 'sha256').hex()

    def post(self, ticket):
        url = f'http://localhost:{self.http.server_port}/download'
        with urllib.request.urlopen(url, ('ticket=' + ticket).encode(), timeout=4) as response:
            return response.read()

    def test_stream_and_replay(self):
        (self.path / '.hidden').write_bytes(b'current')
        (self.path / 'escape').symlink_to(Path.cwd())
        (self.path / '.ph-rsync-partial').mkdir()
        (self.path / '.ph-rsync-partial' / 'partial').write_bytes(b'incomplete')
        ticket = self.ticket()
        with zipfile.ZipFile(io.BytesIO(self.post(ticket))) as z:
            self.assertEqual(z.namelist(), ['.hidden'])
            self.assertEqual(z.read('.hidden'), b'current')
        with self.assertRaises(urllib.error.HTTPError):
            self.post(ticket)

    def test_core_and_invalid(self):
        (self.path / 'world').write_bytes(b'test')
        Path('old1').rename('core-' + self.node)
        for ticket in (self.ticket(-1), self.ticket(300), self.ticket()+'0',
                       self.ticket().replace(self.server, str(uuid.uuid4()))):
            with self.assertRaises(urllib.error.HTTPError):
                self.post(ticket)
        self.assertTrue(zipfile.is_zipfile(io.BytesIO(self.post(self.ticket()))))

    def test_empty_and_linked_volume(self):
        with self.assertRaises(urllib.error.HTTPError):
            self.post(self.ticket())
        self.path.rmdir()
        self.path.symlink_to(Path.cwd())
        with self.assertRaises(urllib.error.HTTPError):
            self.post(self.ticket())

    def test_interruption(self):
        def broken():
            yield 'folder/', None
            raise OSError()
        data = io.BytesIO()
        with self.assertRaises(OSError):
            worker.archive(broken(), data)
        self.assertFalse(zipfile.is_zipfile(data))
