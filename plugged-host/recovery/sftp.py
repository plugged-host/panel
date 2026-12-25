# plugged.host: a socket-activated, read-only SFTP session for one volume.
import hmac
import io
import sys
sys.path.insert(0, str(__import__("pathlib").Path(__file__).parent))
from verify import digest
import os
import re
import signal
import socket
import stat
import time
from pathlib import Path
import paramiko as ssh

DIR = os.O_DIRECTORY | os.O_NOFOLLOW | os.O_RDONLY
ROOT = '/srv/recovery/data'
CRED = Path(os.environ.get('CREDENTIALS_DIRECTORY', '/run/credentials'))
DENIED = ssh.SFTP_PERMISSION_DENIED


def descend(base, parts):
    fd = os.dup(base)
    try:
        for part in parts:
            child = os.open(part, DIR, dir_fd=fd)
            os.close(fd)
            fd = child
        return fd
    except BaseException:
        os.close(fd)
        raise


def components(path):
    parts = [p for p in path.split('/') if p not in ('', '.')]
    if len(parts) > 128 or any(p in ('..', '.ph-rsync-partial') or '\x00' in p for p in parts):
        raise PermissionError()
    return parts


class Session(ssh.ServerInterface):
    root = None
    opened = False

    def get_allowed_auths(self, username):
        return 'password'

    def check_auth_password(self, username, password):
        if self.root is not None or not re.fullmatch('[a-f0-9]{8}(?:-[a-f0-9]{4}){3}-[a-f0-9]{12}', username):
            return ssh.AUTH_FAILED
        try:
            payload, signature = password.rsplit('.', 1)
            key = (CRED / 'key').read_bytes().strip()
            if len(key) < 32 or not hmac.compare_digest(hmac.digest(key, payload.encode(), 'sha256').hex(), signature):
                return ssh.AUTH_FAILED
            version, expiry, nonce, node, legacy, server = payload.split('.')
            left = int(expiry) - int(time.time())
            self.verify = version == 'restore'
            if (version not in ('v2', 'restore') or server != username or not 0 < left <= 3600 or
                    not re.fullmatch('[0-9a-f]{32}', node) or not re.fullmatch('[a-z]+[0-9]+|_', legacy)):
                return ssh.AUTH_FAILED
            base = os.open(ROOT, DIR)
            try:
                try:
                    parent = os.open('core-' + node, DIR, dir_fd=base)
                except FileNotFoundError:
                    if legacy == '_':
                        raise
                    parent = os.open(legacy, DIR, dir_fd=base)
                try:
                    self.root = descend(parent, [server])
                finally:
                    os.close(parent)
            finally:
                os.close(base)
            signal.alarm(left)
            return ssh.AUTH_SUCCESSFUL
        except (ValueError, TypeError, OSError):
            return ssh.AUTH_FAILED

    def check_channel_request(self, kind, chanid):
        if kind == 'session' and not self.opened and self.root is not None:
            self.opened = True
            return ssh.OPEN_SUCCEEDED
        return ssh.OPEN_FAILED_ADMINISTRATIVELY_PROHIBITED


class Files(ssh.SFTPServerInterface):
    def __init__(self, server):
        super().__init__(server)
        self.root = server.root
        self.verify = server.verify

    def list_folder(self, path):
        try:
            fd = descend(self.root, components(path))
            try:
                result = []
                with os.scandir(fd) as listing:
                    for item in listing:
                        if item.name == '.ph-rsync-partial' or item.is_symlink():
                            continue
                        info = item.stat(follow_symlinks=False)
                        if stat.S_ISDIR(info.st_mode) or stat.S_ISREG(info.st_mode):
                            result.append(ssh.SFTPAttributes.from_stat(info, item.name))
                return result
            finally:
                os.close(fd)
        except OSError:
            return DENIED

    def stat(self, path):
        if self.verify and path == '/.mirror-proof':
            info = ssh.SFTPAttributes()
            info.st_size = 64
            info.st_mode = stat.S_IFREG | 0o400
            return info
        try:
            parts = components(path)
            fd = descend(self.root, parts[:-1])
            try:
                info = os.stat(parts[-1], dir_fd=fd, follow_symlinks=False) if parts else os.fstat(fd)
                if stat.S_ISDIR(info.st_mode) or stat.S_ISREG(info.st_mode):
                    return ssh.SFTPAttributes.from_stat(info)
            finally:
                os.close(fd)
        except FileNotFoundError:
            return ssh.SFTP_NO_SUCH_FILE
        except OSError:
            pass
        return DENIED

    lstat = stat

    def open(self, path, flags, attr):
        if flags != os.O_RDONLY:
            return DENIED
        if self.verify and path == '/.mirror-proof':
            handle = ssh.SFTPHandle(flags)
            handle.readfile = io.BytesIO(digest(self.root))
            handle.stat = lambda: self.stat(path)
            return handle
        try:
            parts = components(path)
            if not parts:
                return DENIED
            fd = descend(self.root, parts[:-1])
            try:
                f = os.open(parts[-1], os.O_RDONLY | os.O_NOFOLLOW | os.O_NONBLOCK, dir_fd=fd)
            finally:
                os.close(fd)
            if not stat.S_ISREG(os.fstat(f).st_mode):
                os.close(f)
                return DENIED
            handle = ssh.SFTPHandle(flags)
            handle.readfile = os.fdopen(f, 'rb')
            handle.stat = lambda: ssh.SFTPAttributes.from_stat(os.fstat(f))
            return handle
        except OSError:
            return DENIED


if __name__ == '__main__':
    signal.alarm(30)
    transport = ssh.Transport(socket.socket(fileno=0), strict_kex=True)
    transport.add_server_key(ssh.Ed25519Key.from_private_key_file(str(CRED / 'host')))
    transport.set_subsystem_handler('sftp', ssh.SFTPServer, Files)
    transport.start_server(server=Session())
    while transport.is_active():
        time.sleep(1)
