# plugged.host: digest a descriptor-rooted tree without following untrusted links.
import hashlib
import os
import stat


def digest(root):
    tree = hashlib.sha256()
    def scan(fd):
        count = 0
        for name in sorted(os.listdir(fd)):
            if name in ('.ph-rsync-partial', '.mirror-proof'):
                raise ValueError('incomplete or reserved path')
            flags = os.O_NOFOLLOW | os.O_RDONLY | os.O_NONBLOCK
            child = os.open(name, flags, dir_fd=fd)
            try:
                info = os.fstat(child)
                tree.update(os.fsencode(name) + b'\0')
                if stat.S_ISDIR(info.st_mode):
                    tree.update(b'D')
                    count += scan(child)
                    tree.update(b'\0')
                elif stat.S_ISREG(info.st_mode):
                    content = hashlib.sha256()
                    while block := os.read(child, 524288):
                        content.update(block)
                    tree.update(b'F' + content.digest())
                    count += 1
                else:
                    raise ValueError('unsupported file')
                after = os.fstat(child)
                if (info.st_size, info.st_mtime_ns) != (after.st_size, after.st_mtime_ns):
                    raise ValueError('file changed')
            finally:
                os.close(child)
        return count
    if not scan(root):
        raise ValueError('empty mirror')
    return tree.hexdigest().encode()
