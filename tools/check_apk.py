"""Verify the reference APK and its source hashes without writing any files."""
from argparse import ArgumentParser
from hashlib import file_digest, sha256
import json
from pathlib import Path
import re
from zipfile import BadZipFile, ZipFile

APK = Path('HonorOfKings-12.1.1.10-EN.apk')
APK_SHA256 = 'a72ebfe064f77393bdabe2ed1bece0b9dc65e97ca8ea0ac542d3783d3ca6b1e4'


def check_derived(name, source, manifest):
    # A derived asset can precede its source. The main loop validates every
    # referenced record's key, package and digest, regardless of their order.
    fields = ('atlas', 'stream', 'prefab')
    if not any(field in source for field in fields):
        raise ValueError(f'Invalid derived source for {name}: expected an atlas, stream or prefab')
    for field in fields:
        if field not in source:
            continue
        ref = source[field]
        target = manifest.get(ref) if isinstance(ref, str) else None
        if not isinstance(target, dict) or 'key' not in target:
            raise ValueError(f'Invalid {field} reference for {name}: {ref!r}')


def check_crop(name, source):
    rect, rotation = source.get('rect'), source.get('rotation', 0)
    if not (isinstance(rect, list) and len(rect) == 4 and
            all(type(x) is int and x >= 0 for x in rect) and
            rect[0] < rect[2] and rect[1] < rect[3]):
        raise ValueError(f'Invalid crop rectangle for {name}')
    if type(rotation) is not int or rotation % 90:
        raise ValueError(f'Invalid crop rotation for {name}')


def source_index(manifest):
    if not isinstance(manifest, dict):
        raise ValueError('Expected a JSON object in sources.json')
    packages = {}
    for name, source in manifest.items():
        if not isinstance(source, dict) or not source:
            raise ValueError(f'Invalid source metadata for {name}')
        if 'rect' in source or 'rotation' in source:
            check_crop(name, source)
        if 'key' not in source and 'sha256' not in source and 'package' not in source:
            check_derived(name, source, manifest)
            continue
        group = source.get('package', '0')
        key, digest = source.get('key'), source.get('sha256')
        if not isinstance(group, str) or not re.fullmatch('0|[1-9][0-9]*', group):
            raise ValueError(f'Invalid APK package number for {name}')
        if not (isinstance(key, str) and re.fullmatch('[0-9a-f]{16}', key) and
                isinstance(digest, str) and re.fullmatch('[0-9a-f]{64}', digest)):
            raise ValueError(f'Invalid source key or SHA-256 for {name}')
        records = packages.setdefault(group, {})
        if key in records and records[key][0] != digest:
            raise ValueError(f'Conflicting hashes for {records[key][1]} and {name} in package {group}, key {key}')
        records[key] = digest, name
    if not packages:
        raise ValueError('No APK source records found')
    return packages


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
    args = parser.parse_args()
    try:
        packages = source_index(json.loads(Path('web/assets/sources.json').read_bytes()))
        count = sum(map(len, packages.values()))
        if args.manifest_only:
            print(f'Checked metadata for {count} unique source records. APK contents were not checked.')
        else:
            verify(args.apk, packages)
            print(f'Verified {args.apk} and {count} unique source records.')
    except (OSError, ValueError, BadZipFile) as error:
        parser.error(str(error))
