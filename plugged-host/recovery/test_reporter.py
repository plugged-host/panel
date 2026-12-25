# plugged.host: exercise the exact bootstrap asset without contacting a node.
import io
import json
from pathlib import Path
import runpy
import socket
import sys
import types
import unittest
from unittest.mock import patch
import uuid

ASSET = Path(__file__).resolve().parents[2] / 'docker/edge-node/rsync-recovery'


class Reporter(unittest.TestCase):
    def setUp(self):
        for name, result in [('os.path.islink', False), ('os.listdir', ['file'])]:
            mock = patch(name, return_value=result)
            mock.start()
            self.addCleanup(mock.stop)

    def run_batch(self, status, capped):
        args = [str(ASSET), '-rltx', '--safe-links', '--delete-delay', '--timeout=180',
                '--from0', '--files-from=-', '-e', 'ssh -F /etc/plugged-host/mirror.ssh',
                './', 'ph-mirror:current/']
        if capped:
            args.insert(5, '--bwlimit=4096')
        server = str(uuid.uuid4())
        raw = server.encode() + b'/\0'
        second = str(uuid.uuid4())
        if isinstance(status, list):
            raw += second.encode() + b'/\0'
        cfg = {'remote': 'https://panel.example.com', 'token_id': 'example', 'token': 'example'}
        with (patch.object(sys, 'argv', args),
              patch.object(sys, 'stdin', types.SimpleNamespace(buffer=io.BytesIO(raw))),
              patch('subprocess.run') as run,
              patch('urllib.request.build_opener') as opener,
              patch.object(Path, 'is_file', return_value=True),
              patch.object(Path, 'read_text', return_value=json.dumps(cfg)),
              patch.object(Path, 'exists', return_value=False),
              patch.object(Path, 'write_text'),
              patch('subprocess.check_output', return_value=b'1234 volume')):
            run.return_value.returncode = status
            if isinstance(status, list):
                events = []
                def transfer(*args, input):
                    events.append(input)
                    return types.SimpleNamespace(returncode=status.pop(0))
                run.side_effect = transfer
                opener.return_value.open.side_effect = lambda request, timeout: (
                    events.append(next(iter(json.loads(request.data)))) or unittest.mock.MagicMock())
                with self.assertRaises(SystemExit) as result:
                    runpy.run_path(str(ASSET))
                self.assertEqual(result.exception.code, 23)
                self.assertEqual(events, [server.encode()+b'/\0', server, second.encode()+b'/\0'])
                return
            if status:
                with self.assertRaises(SystemExit) as result:
                    runpy.run_path(str(ASSET))
                self.assertEqual(result.exception.code, status)
                opener.assert_not_called()
            else:
                runpy.run_path(str(ASSET))
                request = opener.return_value.open.call_args.args[0]
                self.assertEqual(request.full_url, cfg['remote'] + '/api/remote/mirror')
                self.assertEqual(json.loads(request.data), {server: 1234})
            self.assertEqual(run.call_args.kwargs['input'], raw)
            self.assertIn('--partial-dir=.ph-rsync-partial', run.call_args.args[0])
            self.assertNotIn('--bwlimit=4096', run.call_args.args[0])
            transport = run.call_args.args[0][run.call_args.args[0].index('-e') + 1]
            self.assertIn('ProxyUseFdpass=yes', transport)
            self.assertIn('--mirror-connect %h %p', transport)

    def test_completed(self):
        for capped in (True, False):
            self.run_batch(0, capped)

    def test_partial(self):
        self.run_batch(23, True)

    def test_first_success_reported_before_second_transfer_fails(self):
        self.run_batch([0, 23], True)

    def test_only_connected_mirror_socket_is_tuned(self):
        for error in (None, OSError(2, 'unsupported')):
            with (patch.object(sys, 'argv', [str(ASSET), '--mirror-connect', 'storage.example.com', '22']),
                  patch('socket.create_connection') as connect, patch('socket.socket') as channel,
                  patch('socket.send_fds') as send, patch('sys.stderr', io.StringIO())):
                stream = connect.return_value.__enter__.return_value
                stream.setsockopt.side_effect = error
                with self.assertRaises(SystemExit) as result:
                    runpy.run_path(str(ASSET))
                self.assertEqual(result.exception.code, 0)
                stream.setsockopt.assert_called_once_with(socket.IPPROTO_TCP, socket.TCP_CONGESTION, b'bbr')
                send.assert_called_once_with(channel.return_value.__enter__.return_value,
                                             [bytes(1)], [stream.fileno()])
