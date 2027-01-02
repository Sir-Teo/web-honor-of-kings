"""Run with .work/env/bin/python tests/check-apk.py. No reference APK required."""
from hashlib import sha256
import json
from pathlib import Path
from shutil import which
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
    def test_cli_rejects_shadowed_source_names_and_fields(self):
        record = json.dumps(RECORD)
        other = json.dumps(dict(RECORD, sha256='b'*64))
        with TemporaryDirectory() as folder:
            manifest = Path(folder)/'web/assets/sources.json'
            manifest.parent.mkdir(parents=True)
            for field, text in [
                ('sprite', '{"sprite":' + record + ',"sprite":' + other + '}'),
                ('sha256', '{"sprite":{"sha256":"' + 'b'*64 + '",' + record[1:] + '}'),
                ('key', r'{"sprite":{"\u006bey":"invalid",' + record[1:] + '}'),
            ]:
                with self.subTest(field=field):
                    manifest.write_text(text)
                    run = subprocess.run([sys.executable, Path(check_apk.__file__).resolve(), '--manifest-only'],
                                         cwd=folder, capture_output=True, text=True)
                    self.assertNotEqual(run.returncode, 0)
                    self.assertIn(f'Duplicate APK metadata key: {field!r}', run.stderr)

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

    def test_derived_sources_require_a_direct_record(self):
        manifest = {'crop': {'atlas': 'pixels', 'rect': [1, 0, 4, 5], 'rotation': 90},
                    'map': {'stream': 'pixels'}, 'guard': {'prefab': 'scene'},
                    'pixels': RECORD, 'scene': dict(RECORD, package='1', prefab='SceneName')}
        self.assertEqual(check_apk.source_index(manifest),
                         check_apk.source_index({k: manifest[k] for k in ('pixels', 'scene')}))
        for invalid in [{'texture': 'no source'}, {'atlas': 'missing'}, {'stream': []},
                        {'prefab': 'bad'}, {'atlas': 'crop'}, {'atlas': 'pixels', 'stream': 'missing'}]:
            with self.subTest(source=invalid), self.assertRaisesRegex(ValueError, 'Invalid .* for bad'):
                check_apk.source_index(dict(manifest, bad=invalid))

    def test_linked_forms_and_textures_are_checked_on_direct_and_derived_entries(self):
        manifest = {'panel': {'atlas': 'art', 'forms': ['layout', 'normal']},
                    'button': {'stream': 'art', 'form': 'layout'},
                    'model': dict(RECORD, pixels='art', dye='colors', prefab='UnityName'),
                    'layout': RECORD, 'normal': RECORD, 'art': RECORD, 'colors': RECORD}
        self.assertEqual(list(check_apk.source_index(manifest)['0']), [KEY])
        for name, field, value in [
            ('panel', 'forms', ['layout', 'missing']), ('panel', 'forms', 'layout'),
            ('panel', 'forms', []), ('panel', 'forms', [None]),
            ('button', 'form', 'panel'), ('model', 'form', 'missing'),
            ('model', 'pixels', 'missing'), ('model', 'dye', {}),
        ]:
            invalid = {**manifest, name: {**manifest[name], field: value}}
            with self.subTest(name=name, field=field, value=value), self.assertRaisesRegex(
                    ValueError, f'Invalid {field} .* for {name}'):
                check_apk.source_index(invalid)

    def test_module_exports_are_checked_with_their_package(self):
        module = {'control.js#source': dict(RECORD, package='1', sha256='b'*64)}
        with self.assertRaisesRegex(ValueError, 'No APK source records'):
            check_apk.source_index({}, module)
        index = check_apk.source_index({'a': RECORD}, module)
        self.assertEqual(index['1'][KEY], ('b'*64, 'control.js#source'))
        self.assertEqual(index['0'][KEY], (RECORD['sha256'], 'a'))
        with self.assertRaisesRegex(ValueError, 'Conflicting hashes'):
            check_apk.source_index({'a': RECORD}, {'action.js#source': dict(RECORD, sha256='b'*64)})
        for invalid in [{}, {'a': RECORD}, {'control.js#source': {'atlas': 'a'}}]:
            with self.subTest(exports=invalid), self.assertRaisesRegex(ValueError, 'Invalid'):
                check_apk.source_index({'a': RECORD}, invalid)

    def test_actor_clips_require_their_own_package_zero_record(self):
        actors = {'lizard': {'Born': KEY, 'Look': KEY}}
        manifest = {'lizard-born.json': RECORD, 'lizard-look.json': dict(RECORD, package='0')}
        check_apk.check_actor_clips(manifest, actors)
        for stale in [None, {'atlas': 'lizard-look.json'}, dict(RECORD, key='a'*16), dict(RECORD, package='1')]:
            changed = {'lizard-look.json': RECORD}
            if stale is not None:
                changed['lizard-born.json'] = stale
            with self.subTest(stale=stale), self.assertRaisesRegex(ValueError, 'lizard-born.json'):
                check_apk.check_actor_clips(changed, actors)
        for invalid in [{}, [], {'lizard': []}, {'lizard': {}}, {'lizard': {'Born': None}},
                        {'lizard': {'Born': KEY, 'born': KEY}}]:
            with self.subTest(actors=invalid), self.assertRaises(ValueError):
                check_apk.check_actor_clips(manifest, invalid)

    @unittest.skipUnless(which('node'), '--include-exports uses Node.js')
    def test_include_exports_catches_stale_actor_keys_before_reading_the_apk(self):
        with TemporaryDirectory() as folder:
            manifest = Path(folder)/'web/assets/sources.json'
            manifest.parent.mkdir(parents=True)
            manifest.write_text(json.dumps({'lizard-born.json': RECORD}))
            clips = Path(folder)/'tools/clips.json'
            clips.parent.mkdir()
            clips.write_text(json.dumps({'lizard': {'Born': 'b'*16}}))
            command = [sys.executable, Path(check_apk.__file__).resolve(), '--include-exports']
            for mode in [['--manifest-only'], ['--apk', 'absent.apk']]:
                with self.subTest(mode=mode):
                    run = subprocess.run(command+mode, cwd=folder, capture_output=True, text=True)
                    self.assertNotEqual(run.returncode, 0)
                    self.assertIn('lizard-born.json', run.stderr)

    def test_invalid_crop_metadata(self):
        for rect in [None, '0123', [1, 2, 3], [-1, 1, 2, 3], [False, 1, 2, 3],
                     [1, 1, 1, 2], [1, 3, 2, 1], [1, 1.5, 2, 3]]:
            with self.subTest(rect=rect), self.assertRaisesRegex(ValueError, 'crop rectangle for a'):
                check_apk.source_index({'a': dict(RECORD, rect=rect)})
        for rotation in [True, '90', 15]:
            with self.subTest(rotation=rotation), self.assertRaisesRegex(ValueError, 'crop rotation for b'):
                check_apk.source_index({'a': RECORD, 'b': dict(atlas='a', rect=[0, 0, 4, 5], rotation=rotation)})

    def test_package_and_record_checks_are_read_only(self):
        second = dict(RECORD, package='1', sha256=sha256(b'other').hexdigest())
        index = check_apk.source_index({'a': RECORD}, {'b': second})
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
