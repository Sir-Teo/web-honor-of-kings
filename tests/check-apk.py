"""Run with .work/env/bin/python tests/check-apk.py. No reference APK required."""
from hashlib import sha256
from pathlib import Path
from struct import pack, pack_into
import subprocess
import sys
from tempfile import TemporaryDirectory
import unittest
from unittest.mock import patch
from zipfile import ZipFile
import lz4.block

sys.path.insert(0, 'tools')
import check_apk

KEY = '0123456789abcdef'
RECORD = dict(key=KEY, sha256=sha256(b'example').hexdigest())


def database(key, value):
    """A single leaf page with one dummy row, no overflow and no index."""
    page = 64
    row = page + 4096
    data = bytearray(row)
    data[:8] = bytes.fromhex('0100000201020304')
    pack_into('<I', data, 16, page)
    pack_into('<I', data, 48, 52)  # Empty address table.
    pack_into('<I', data, page+2040, row)
    pack_into('<I', data, page+4080, page)
    pack_into('<HH', data, page+4092, 1, 3)
    payload = value + bytes(-len(value) % 4) + key
    return data + pack('<7I', row, 0, 28+len(payload), 0, 0, len(key), len(value)) + payload


def write_group(archive, group, payload):
    base = f'assets/bin/Data/Package/builtin/{group}/{group}'
    key = bytes.fromhex(KEY)
    row = pack('<8x8sQ16xI4xHHI', key, len(payload), 1, 0, 5, len(payload))
    block = pack('<I', len(payload)) + lz4.block.compress(payload, store_size=False)
    archive.writestr(base+'.db', database(key, row))
    archive.writestr(base+'_0.db', database(key+bytes(8), block))


class CheckApk(unittest.TestCase):
    def test_manifest(self):
        index = check_apk.source_index({'a': RECORD, 'b': RECORD, 'crop': {'atlas': 'a'}})
        self.assertEqual(list(index['0']), [KEY])
        with self.assertRaisesRegex(ValueError, 'Conflicting hashes'):
            check_apk.source_index({'a': RECORD, 'b': dict(RECORD, sha256='a'*64)})
        with self.assertRaisesRegex(ValueError, 'JSON object'):
            check_apk.source_index([])
        for invalid in [None, {}, [], 'bad', {'key': KEY}, {'package': '1'},
                        dict(RECORD, sha256='a'*63), dict(RECORD, package='../')]:
            with self.subTest(source=invalid), self.assertRaisesRegex(ValueError, 'Invalid .* for b'):
                check_apk.source_index({'a': RECORD, 'b': invalid})

    def test_package_and_record_checks_are_read_only(self):
        second = dict(RECORD, package='1', sha256=sha256(b'other').hexdigest())
        index = check_apk.source_index({'a': RECORD, 'b': second})
        with TemporaryDirectory() as folder:
            apk = Path(folder)/'test.apk'
            with ZipFile(apk, 'w') as archive:
                write_group(archive, '0', b'example')
                write_group(archive, '1', b'other')
                archive.writestr('assets/bin/Data/Package/builtin/3/3_0.db', b'truncated')
            before = apk.read_bytes()
            digest = sha256(before).hexdigest()
            almost = digest[:-1] + ('0' if digest[-1] != '0' else '1')
            with patch.object(check_apk, 'APK_SHA256', almost), self.assertRaisesRegex(ValueError, 'SHA-256'):
                check_apk.verify(apk, index)
            with patch.object(check_apk, 'APK_SHA256', digest):
                check_apk.verify(apk, index)
                for change, message in [
                    (dict(sha256=RECORD['sha256']), 'Wrong source hash for b in package 1'),
                    (dict(key='f'*16), 'package 1 missing .*'+'f'*16),
                    (dict(package='2'), 'package 2 missing data'),
                    (dict(package='3'), 'Invalid database in APK package 3'),
                ]:
                    with self.subTest(change=change), self.assertRaisesRegex(ValueError, message):
                        check_apk.verify(apk, check_apk.source_index({'a': RECORD, 'b': dict(second, **change)}))
            self.assertEqual(apk.read_bytes(), before)

    def test_optimized_python_cannot_skip_checks(self):
        for script in ('skill_actions', 'unpack'):
            run = subprocess.run([sys.executable, '-O', f'tools/{script}.py', '--check'],
                                 capture_output=True, text=True)
            self.assertNotEqual(run.returncode, 0)
            self.assertIn('require assertions', run.stderr)


if __name__ == '__main__':
    unittest.main()
