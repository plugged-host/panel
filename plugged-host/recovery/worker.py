# plugged.host: run behind the dedicated recovery host's TLS listener.
import contextlib
import hashlib
import hmac
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
import os
import re
import sqlite3
import stat
import threading
import time
from urllib.parse import parse_qs
import zipfile

DIRECTORY = os.O_DIRECTORY | os.O_NOFOLLOW | os.O_RDONLY
LIMIT = threading.BoundedSemaphore(2)
TOKEN = re.compile(r'v1\.([0-9]{10})\.([a-f0-9]{32})\.([a-f0-9]{32})\.([a-z0-9-]{1,64}|_)\.([a-f0-9]{8}(?:-[a-f0-9]{4}){3}-[a-f0-9]{12})')


def redeem(ticket, key, database):
    data, _, signature = ticket.rpartition('.')
    match = TOKEN.fullmatch(data)
    if not match or not hmac.compare_digest(
            hmac.new(key, data.encode(), hashlib.sha256).hexdigest(), signature):
        raise ValueError()
    expires, nonce, node, legacy, server = match.groups()
    now = int(time.time())
    if not now < int(expires) <= now + 90:
        raise ValueError()
    with contextlib.closing(sqlite3.connect(database)) as conn, conn:
        conn.execute('CREATE TABLE IF NOT EXISTS used(nonce TEXT PRIMARY KEY, expires INTEGER)')
        conn.execute('DELETE FROM used WHERE expires<=?', (now,))
        if not conn.execute('INSERT OR IGNORE INTO used VALUES(?,?)', (nonce, int(expires))).rowcount:
            raise ValueError()
    return node, legacy, server


@contextlib.contextmanager
def directory(path, parent=None):
    fd = os.open(path, DIRECTORY, dir_fd=parent)
    try:
        yield fd
    finally:
        os.close(fd)


@contextlib.contextmanager
def volume(root, node, legacy, server):
    with directory(root) as base, contextlib.ExitStack() as stack:
        try:
            parent = stack.enter_context(directory('core-' + node, base))
        except FileNotFoundError:
            if legacy == '_' or legacy.startswith('core-'):
                raise
            parent = stack.enter_context(directory(legacy, base))
        with directory(server, parent) as fd:
            yield fd


def entries(fd, prefix=''):
    with os.scandir(fd) as listing:
        for item in listing:
            name = item.name
            if name == '.ph-rsync-partial' or '\\' in name or ':' in name or name.rstrip(' .') == '':
                continue
            path = prefix + name
            if item.is_dir(follow_symlinks=False):
                yield path + '/', None
                with directory(name, fd) as child:
                    yield from entries(child, path + '/')
            elif item.is_file(follow_symlinks=False):
                handle = os.open(name, os.O_RDONLY | os.O_NOFOLLOW | os.O_NONBLOCK, dir_fd=fd)
                with os.fdopen(handle, 'rb') as source:
                    if not stat.S_ISREG(os.fstat(handle).st_mode):
                        raise OSError()
                    yield path, source


class Stream:
    def __init__(self, output):
        self.output = output

    def write(self, data):
        if self.output is None:
            raise OSError()
        return self.output.write(data)

    def flush(self):
        self.output.flush()


def archive(files, output):
    stream = Stream(output)
    with zipfile.ZipFile(stream, 'w', allowZip64=True) as z:
        try:
            for path, source in files:
                if source is None:
                    z.writestr(path, b'')
                    continue
                before = os.fstat(source.fileno())
                with z.open(path, 'w', force_zip64=True) as dest:
                    while chunk := source.read(512 * 1024):
                        dest.write(chunk)
                if source.tell() != before.st_size or os.fstat(source.fileno()).st_mtime_ns != before.st_mtime_ns:
                    raise OSError()
        except BaseException:
            # Never finalize a broken archive with a valid central directory.
            stream.output = None
            raise


class Handler(BaseHTTPRequestHandler):
    def log_message(self, *args):
        pass

    def do_POST(self):
        if self.path != '/download' or self.headers.get_content_type() != 'application/x-www-form-urlencoded':
            return self.send_error(400)
        if not LIMIT.acquire(False):
            return self.send_error(503, 'Busy, request a new download shortly')
        started = False
        try:
            self.connection.settimeout(60)
            size = int(self.headers.get('Content-Length', '0'))
            if not 0 < size <= 1024:
                raise ValueError()
            form = parse_qs(self.rfile.read(size).decode('ascii'), max_num_fields=1)
            node, legacy, server = redeem(form.get('ticket', [''])[0], self.server.key, 'used.sqlite')
            with volume(self.server.root, node, legacy, server) as fd:
                with contextlib.closing(entries(fd)) as files:
                    import itertools
                    first = next(files, None)
                    if first is None:
                        return self.send_error(404)
                    started = True
                    self.send_response(200)
                    self.send_header('Content-Type', 'application/zip')
                    self.send_header('Content-Disposition', f'attachment; filename="{server}.zip"')
                    self.send_header('Cache-Control', 'private, no-store')
                    self.send_header('X-Accel-Buffering', 'no')
                    self.end_headers()
                    archive(itertools.chain([first], files), self.wfile)
        except (ValueError, TypeError, OSError, sqlite3.Error, RecursionError):
            if not started:
                self.send_error(403, 'Recovery unavailable, request a new download in the panel')
            self.close_connection = True
        finally:
            LIMIT.release()


if __name__ == '__main__':
    with ThreadingHTTPServer(('127.0.0.1', int(os.environ['RECOVERY_PORT'])), Handler) as http:
        http.key = os.environ.pop('RECOVERY_KEY').encode()
        http.root = os.environ['RECOVERY_ROOT']
        if len(http.key) < 32 or not os.path.isabs(http.root):
            raise ValueError('Invalid recovery settings')
        http.serve_forever()
