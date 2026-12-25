#!/usr/bin/python3 -I
# plugged.host: destination-side staging. Never overwrite an existing volume.
import ctypes
import fcntl
import json
import os
from pathlib import Path
import pwd
import subprocess
import sys
import tempfile
import uuid
import urllib.request
import yaml

sys.path.insert(0, str(Path(__file__).resolve().parent))
from verify import digest


def restore(job, root, owner):
    server = str(uuid.UUID(job['server']))
    volume = root / server
    if os.path.lexists(volume):
        raise ValueError('volume exists')
    host, port = job['host'], int(job['port'])
    with tempfile.TemporaryDirectory(dir=root.parent, prefix='.restore-') as name:
        work = Path(name)
        (work/'hosts').write_text(f"[{host}]:{port} {job['public']}\n")
        (work/'pass').write_text(job['password'])
        (work/'ask').write_text('#!/bin/sh\ncat pass\n')
        (work/'ask').chmod(0o700)
        env = dict(os.environ, SSH_ASKPASS_REQUIRE='force', SSH_ASKPASS=str(work/'ask'), DISPLAY=':0')
        args = ['sftp', '-F', '/dev/null', '-oBatchMode=no', '-oStrictHostKeyChecking=yes',
                '-oUserKnownHostsFile=hosts', '-oPreferredAuthentications=password',
                '-oNumberOfPasswordPrompts=1', '-P', str(port), '-b', '-', f'{server}@{host}']
        subprocess.run(args, cwd=work, env=env, input=b'get -pr / files\nget /.mirror-proof proof\n',
                       timeout=3550, check=True, stdout=subprocess.DEVNULL)
        files = work/'files'
        fd = os.open(files, os.O_DIRECTORY | os.O_NOFOLLOW)
        try:
            if digest(fd) != (work/'proof').read_bytes():
                raise ValueError('checksum mismatch')
        finally:
            os.close(fd)
        if job.get("drill"):
            return
        for directory, dirs, names in os.walk(files):
            for file in names:
                os.chown(Path(directory)/file, owner.pw_uid, owner.pw_gid)
            os.chown(directory, owner.pw_uid, owner.pw_gid)
        if ctypes.CDLL(None).renameat2(-100, os.fsencode(files), -100, os.fsencode(volume), 1):
            raise OSError('could not publish verified volume')


def main():
    config = next(p for p in map(Path, ['/data/wings/config.yml','/etc/calagopus-wings/config.yml']) if p.exists())
    cfg = yaml.safe_load(config.read_text())
    root = Path(cfg.get('system',{}).get('data','{root_directory}/volumes').replace('{root_directory}',cfg.get('system',{}).get('root_directory','/var/lib/calagopus-wings')))
    owner = pwd.getpwnam(cfg.get('system',{}).get('username','calagopus'))
    if not owner.pw_uid or not root.is_absolute() or not root.is_dir():
        raise ValueError('invalid volume settings')
    url = cfg['remote'].rstrip('/') + '/api/remote/mirror/restore'
    if not url.startswith('https://'):
        raise ValueError()
    headers = {'User-Agent':'Wings-Mirror/1.0', 'Authorization': 'Bearer '+cfg['token_id']+'.'+cfg['token'], 'Content-Type':'application/json'}
    class NoRedirect(urllib.request.HTTPRedirectHandler):
        def redirect_request(self, *args):
            return None
    def request(body):
        req = urllib.request.Request(url, json.dumps(body).encode(), headers)
        with urllib.request.build_opener(NoRedirect).open(req, timeout=15) as result:
            return json.load(result)
    with open('/run/mirror-restore.lock','w') as lock:
        fcntl.flock(lock, fcntl.LOCK_EX | fcntl.LOCK_NB)
        job = request({})
        if not job.get('server'):
            return
        try:
            restore(job,root,owner)
        except Exception:
            request({'job':job['job'],'success':False})
            raise
        request({'job':job['job'],'success':True})


if __name__ == '__main__':
    import time
    while True:
        try:
            main()
        except Exception as exc:
            print("Mirror poll:",type(exc).__name__, file=sys.stderr)
        time.sleep(45)
