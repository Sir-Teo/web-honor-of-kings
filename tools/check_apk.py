"""Verify the reference APK and its source hashes without writing any files."""
from argparse import ArgumentParser
from hashlib import file_digest, sha256
import json
from pathlib import Path
import re
import subprocess
from zipfile import BadZipFile, ZipFile

APK = Path('HonorOfKings-12.1.1.10-EN.apk')
APK_SHA256 = 'a72ebfe064f77393bdabe2ed1bece0b9dc65e97ca8ea0ac542d3783d3ca6b1e4'


def read_metadata(data):
    # json.loads would otherwise keep only the last declaration, before
    # source_index has a chance to detect conflicting records or hashes.
    def unique_fields(pairs):
        obj = {}
        for field, value in pairs:
            if field in obj:
                raise ValueError(f'Duplicate APK metadata key: {field!r}')
            obj[field] = value
        return obj

    return json.loads(data, object_pairs_hook=unique_fields)


def check_links(name, source, manifest, derived):
    # A link can precede its target. The main loop validates the target's
    # key, package and digest independently of declaration order.
    def check(field, ref):
        target = manifest.get(ref) if isinstance(ref, str) else None
        if not isinstance(target, dict) or 'key' not in target:
            raise ValueError(f'Invalid {field} reference for {name}: {ref!r}')

    if derived and source.keys().isdisjoint(('atlas', 'stream', 'prefab')):
        raise ValueError(f'Invalid derived source for {name}: expected an atlas, stream or prefab')
    # Keyed entries use prefab for a Unity object name. Their form and
    # texture links still refer to other records in the manifest.
    if derived and 'prefab' in source:
        check('prefab', source['prefab'])
    for field in ('atlas', 'stream', 'form', 'pixels', 'dye'):
        if field in source:
            check(field, source[field])
    if 'forms' in source:
        forms = source['forms']
        if not isinstance(forms, list) or not forms:
            raise ValueError(f'Invalid forms list for {name}')
        for ref in forms:
            check('forms', ref)


def check_crop(name, source):
    rect, rotation = source.get('rect'), source.get('rotation', 0)
    if not (isinstance(rect, list) and len(rect) == 4 and
            all(type(x) is int and x >= 0 for x in rect) and
            rect[0] < rect[2] and rect[1] < rect[3]):
        raise ValueError(f'Invalid crop rectangle for {name}')
    if type(rotation) is not int or rotation % 90:
        raise ValueError(f'Invalid crop rotation for {name}')


def source_index(manifest, exports=None):
    if not isinstance(manifest, dict):
        raise ValueError('Expected a JSON object in sources.json')
    if not manifest:
        raise ValueError('No APK source records found in sources.json')
    records = manifest
    if exports is not None:
        if not isinstance(exports, dict) or not exports or manifest.keys() & exports.keys():
            raise ValueError('Invalid or conflicting JavaScript source names')
        records = {**manifest, **exports}
    packages = {}
    for name, source in records.items():
        if not isinstance(source, dict) or not source:
            raise ValueError(f'Invalid source metadata for {name}')
        if 'rect' in source or 'rotation' in source:
            check_crop(name, source)
        if name in manifest:
            derived = source.keys().isdisjoint(('key', 'sha256', 'package'))
            check_links(name, source, manifest, derived)
            if derived:
                continue
        group = source.get('package', '0')
        key, digest = source.get('key'), source.get('sha256')
        if not isinstance(group, str) or not re.fullmatch('0|[1-9][0-9]*', group):
            raise ValueError(f'Invalid APK package number for {name}')
        if not (isinstance(key, str) and re.fullmatch('[0-9a-f]{16}', key) and
                isinstance(digest, str) and re.fullmatch('[0-9a-f]{64}', digest)):
            raise ValueError(f'Invalid source key or SHA-256 for {name}')
        entries = packages.setdefault(group, {})
        if key in entries and entries[key][0] != digest:
            raise ValueError(f'Conflicting hashes for {entries[key][1]} and {name} in package {group}, key {key}')
        entries[key] = digest, name
    return packages


def check_actor_clips(manifest, actors):
    # export.py lowercases each action for the filename and reads its key
    # from package 0. Matching a key elsewhere does not verify this assignment.
    if not isinstance(actors, dict) or not actors:
        raise ValueError('Expected actor assignments in tools/clips.json')
    seen = set()
    for actor, actions in actors.items():
        if not actor or not isinstance(actions, dict) or not actions:
            raise ValueError(f'Invalid actor clips for {actor!r}')
        for action, key in actions.items():
            name = f'{actor}-{action.lower()}.json'
            if name in seen:
                raise ValueError(f'Duplicate actor clip filename: {name}')
            seen.add(name)
            source = manifest.get(name, {})
            if (not action or not isinstance(key, str) or
                    source.get('key') != key or source.get('package', '0') != '0'):
                raise ValueError(f'Expected actor clip {name} in package 0 with key {key!r} from tools/clips.json')


def module_sources():
    script = Path(__file__).with_name('apk-sources.mjs')
    result = subprocess.run(['node', script], stdout=subprocess.PIPE)
    if result.returncode:
        raise ValueError('Could not read JavaScript APK sources')
    return read_metadata(result.stdout)


def verify(apk, packages):
    with apk.open('rb') as stream:
        digest = file_digest(stream, 'sha256').hexdigest()
        if digest != APK_SHA256:
            raise ValueError(f'Expected {APK} (SHA-256 {APK_SHA256}), got {digest}')
        from unpack import selected_records
        stream.seek(0)
        with ZipFile(stream) as archive:
            for group, records in packages.items():
                for key, data in selected_records(archive, group, records):
                    expected, name = records[key]
                    if sha256(data).hexdigest() != expected:
                        raise ValueError(f'Wrong source hash for {name} in package {group}, key {key}')


if __name__ == '__main__':
    parser = ArgumentParser(description=__doc__)
    options = parser.add_mutually_exclusive_group()
    options.add_argument('--apk', type=Path, default=APK, help=f'reference package (default {APK})')
    options.add_argument('--manifest-only', action='store_true', help='check source metadata without an APK')
    parser.add_argument('--include-exports', action='store_true',
                        help='also check actor clips and JavaScript action and control sources (requires Node.js)')
    args = parser.parse_args()
    try:
        manifest = read_metadata(Path('web/assets/sources.json').read_bytes())
        packages = source_index(manifest, module_sources() if args.include_exports else None)
        if args.include_exports:
            check_actor_clips(manifest, read_metadata(Path('tools/clips.json').read_bytes()))
        count = sum(map(len, packages.values()))
        if args.manifest_only:
            print(f'Checked metadata for {count} unique source records. APK contents were not checked.')
        else:
            verify(args.apk, packages)
            print(f'Verified {args.apk} and {count} unique source records.')
    except (OSError, ValueError, BadZipFile) as error:
        parser.error(str(error))
