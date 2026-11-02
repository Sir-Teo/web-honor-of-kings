#!/usr/bin/env python3
"""Passive, bounded buff-ability factory metadata capture. Never launches a target.

Reads existing su0 procfs only. No hooks, writes, ptrace, target calls or UI.
A null lazy singleton is a valid recorded gap, never a reason to initialize it.
"""
import argparse
import datetime
import hashlib
import json
from pathlib import Path
import struct
import subprocess
import sys

REF = Path('/Users/teodev/Developer/hok-reference')
MASK = 0x00ffffffffffffff
q = lambda b, o=0: struct.unpack_from('<Q', b, o)[0] & MASK
u = lambda b, o=0: struct.unpack_from('<I', b, o)[0]
sha = lambda b: hashlib.sha256(b).hexdigest()


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--adb', type=Path, required=True)
    parser.add_argument('--serial', required=True)
    parser.add_argument('--package', required=True)
    parser.add_argument('--output', type=Path, required=True)
    args = parser.parse_args()
    adb = [str(args.adb), '-s', args.serial]

    def package_pid():
        values = subprocess.check_output(adb + ['shell', 'pidof', args.package], text=True).split()
        assert len(values) == 1 and values[0].isdecimal(), 'Expected one existing package PID'
        return int(values[0])

    pid = package_pid()

    def maps():
        return subprocess.check_output(adb + ['exec-out', f'su 0 cat /proc/{pid}/maps'])

    initial_maps = maps()
    ranges = []
    biases = set()
    for line in initial_maps.decode().splitlines():
        fields = line.split()
        lo, hi = (int(v, 16) for v in fields[0].split('-'))
        ranges.append((lo, hi, fields[1], line))
        if fields[-1].endswith('/libGameCore.so') and int(fields[2], 16) == 0:
            biases.add(lo)
    assert len(biases) == 1, 'Expected one loaded libGameCore offset-zero mapping'
    bias = biases.pop()
    args.output.mkdir(parents=True, exist_ok=False)
    (args.output / 'maps-start.txt').write_bytes(initial_maps)
    guards, captures, used_mapping_lines = [], [], set()
    result = dict(schemaVersion=1, authority='Sequential passive existing su0 procfs reads; no direct native calls, hooks or target-memory writes',
                  serial=args.serial, package=args.package, pid=pid, bias=hex(bias), gaps=[], completed=False)

    def read(name, address, length, guard=True):
        assert address > 0 and 0 < length <= 65536, (name, hex(address), length)
        cursor = address
        for lo, hi, perms, line in ranges:
            if lo <= cursor < hi and 'r' in perms:
                used_mapping_lines.add(line)
                cursor = min(address + length, hi)
                if cursor == address + length:
                    break
        assert cursor == address + length, ('Range not entirely readable', name, hex(address), length)
        block = 1
        while block < 4096 and address % (block * 2) == 0 and length % (block * 2) == 0:
            block *= 2
        command = f"su 0 sh -c 'dd if=/proc/{pid}/mem bs={block} skip={address // block} count={length // block} 2>/dev/null'"
        data = subprocess.check_output(adb + ['exec-out', command])
        assert len(data) == length, ('Short or contaminated read', name, len(data), length)
        path = args.output / (f'{len(captures):03d}-{name}.bin')
        path.write_bytes(data)
        captures.append(dict(name=name, address=hex(address), length=length, sha256=sha(data),
                             output=str(path.resolve()), timeUtc=datetime.datetime.now(datetime.timezone.utc).isoformat()))
        if guard:
            guards.append((name, address, data))
        return data

    def descriptor(name, address, length=0x168):
        raw = read(name, address, length)
        size, flags = u(raw, 8), u(raw, 12)
        assert size <= 512, 'Descriptor name exceeds bounded read'
        if not size:
            text = ''
        elif flags < 2:
            assert size <= 8
            text = raw[16:16 + size].decode('utf-8')
        else:
            string = read(name + '-name', q(raw, 16), size + 1)
            assert string[-1] == 0
            text = string[:-1].decode('utf-8')
        item = dict(address=hex(address), name=text, nameHash18=hex(u(raw, 0x18)),
                    rawWord1c=u(raw, 0x1c), rawSize24=u(raw, 0x24), vtable=hex(q(raw)))
        if length >= 0x168:
            item['factory160'] = hex(q(raw, 0x160))
            item['factory160Rva'] = hex(q(raw, 0x160) - bias) if q(raw, 0x160) else None
        local = u(raw, 0x110)
        count = local & 0x7fff
        assert count <= 256, 'Local attribute count exceeds scope'
        item.update(localAttribute110Raw=hex(local), localAttributeCount=count)
        if count:
            array = q(raw, 0x114) if local >> 30 else address + 0x114
            attributes = read(name + '-local-attribute-pointers', array, count * 8)
            item['localAttributes'] = []
            for index in range(count):
                attr_address = q(attributes, index * 8)
                attr = read(name + '-local-attribute-' + str(index), attr_address, 32)
                item['localAttributes'].append(dict(address=hex(attr_address), vtable=hex(q(attr)),
                                                    rawWord8=u(attr, 8), rawWordc=u(attr, 12)))
        return item, raw

    try:
        sys.path.insert(0, str(REF / 'recovered/angela-s3-particle-transform'))
        from core_code import data, rel, b as original_code_image
        assert sha(original_code_image) == '6af82b5f4baaf6cf86140dd25f5cfceb943c2ab9b81af5569da53abb2f481d40'
        source_elf = REF / 'recovered/libGameCore-valid.so'
        source_sha = sha(source_elf.read_bytes())
        assert source_sha == 'faa93bebc938dc2161d883adf447035b59610129ca3aa56ce2ad48fee4fa29ea'
        result['nativeImages'] = dict(sourceSha256=source_sha, derivedSha256=sha(original_code_image))
        # Original source bindings, not historical process addresses.
        code_ranges = [(0x2b3ee08, 0x178), (0x2b3ecb8, 0x11c), (0x22cb084, 0x1bc),
                       (0x21f4c98, 0x20), (0x236c644, 0x20), (0x2cb8d34, 0x20),
                       (0x3c51bf4, 0x7c)]
        result['sourceCode'] = []
        for rva, length in code_ranges:
            original = data(rva, length)
            assert read('source-' + hex(rva), bias + rva, length) == original, 'Original code mismatch'
            result['sourceCode'].append(dict(rva=hex(rva), length=length, sha256=sha(original)))
        links = {0x4ab8fb8: 0x2b3ee08, 0x4a4a960: 0x22cb084, 0x4a3ed90: 0x21f4c98,
                 0x4a536d8: 0x236c644, 0x4acb0f8: 0x2cb8d34, 0x4b9f270: 0x3c51bf4}
        result['relocations'] = []
        for slot, target in links.items():
            assert rel[slot] == target
            actual = q(read('relocation-' + hex(slot), bias + slot, 8))
            assert actual == bias + target, 'Runtime relocation differs from original binding'
            result['relocations'].append(dict(slotRva=hex(slot), targetRva=hex(target)))

        factory = q(read('factory-cell', bias + 0x4d6ec90, 8))
        result['factory'] = dict(cellRva='0x4d6ec90', pointer=hex(factory))
        if not factory:
            result['gaps'].append('Factory singleton is null; no initialization requested.')
        else:
            header = read('factory-map-header', factory, 32)
            array, capacity, count = q(header), u(header, 0x18), u(header, 0x1c)
            assert count <= capacity <= 4096, 'Factory map count/capacity outside bounded scope'
            result['factory'].update(array=hex(array), count=count, capacity=capacity)
            rows = read('factory-map-records', array, count * 16) if count else b''
            keys = [u(rows, index * 16) for index in range(count)]
            assert all(a < b for a, b in zip(keys, keys[1:])), 'Factory keys not strictly sorted'
            result['factory']['records'] = [dict(key=key, descriptor=hex(q(rows, index * 16 + 8))) for index, key in enumerate(keys)]
            if 33 in keys:
                address = q(rows, keys.index(33) * 16 + 8)
                assert address, 'Key33 has null descriptor'
                result['key33'], _ = descriptor('key33-descriptor', address)
            else:
                result['gaps'].append('Factory map has no key33.')

        base = q(read('base-class-cell', bias + 0x4d5a9b0, 8))
        wanted = q(read('wanted-attribute-cell', bias + 0x4d5a9b8, 8))
        if base:
            result['baseClass'], raw = descriptor('base-class-descriptor', base)
            array, count = q(raw, 0x30), u(raw, 0x4c)
            assert count <= 4096, 'Descendant count outside bounded scope'
            descendants = read('base-class-descendant-array', array, count * 8) if count else b''
            result['baseClass']['descendants'] = dict(array=hex(array), count=count,
                pointers=[hex(q(descendants, index * 8)) for index in range(count)])
        else:
            result['gaps'].append('Base class cell is null; descendants unavailable.')
        if wanted:
            result['wantedAttribute'], _ = descriptor('wanted-attribute-descriptor', wanted, 0x160)
        else:
            result['gaps'].append('Wanted attribute class cell is null.')
        result['completed'] = True
    except Exception as error:
        result['failure'] = dict(type=type(error).__name__, message=str(error))
        raise
    finally:
        changes = []
        recheck_errors = []
        for name, address, original in list(guards):
            try:
                if read('end-' + name, address, len(original), False) != original:
                    changes.append(name)
            except (AssertionError, subprocess.SubprocessError) as error:
                recheck_errors.append(dict(name=name, error=str(error)))
        try:
            final_maps = maps()
            final_pid = package_pid()
        except (AssertionError, subprocess.SubprocessError) as error:
            final_maps, final_pid = b'', None
            recheck_errors.append(dict(name='final-process-identity', error=str(error)))
        (args.output / 'maps-end.txt').write_bytes(final_maps)
        final_lines = set(final_maps.decode().splitlines())
        result.update(stableUsedBytes=not changes and not recheck_errors, changedRanges=changes,
                      recheckErrors=recheck_errors, pidUnchanged=final_pid == pid,
                      mapsEqual=initial_maps == final_maps,
                      usedMappingsEqual=used_mapping_lines <= final_lines,
                      mapsStartSha256=sha(initial_maps), mapsEndSha256=sha(final_maps), captures=captures,
                      limits=['Sequential end equality is not atomic and cannot exclude ABA or intermediate changes.',
                              'Metadata registration is not observed gameplay execution or effect activation.',
                              'Pointer tags are stripped for reads; original tagged bytes remain retained.',
                              'Null lazy globals are recorded gaps; no initialization, target calls or lifecycle changes.'])
        (args.output / 'summary.json').write_text(json.dumps(result, indent=2) + '\n')
    assert result['stableUsedBytes'] and result['pidUnchanged'] and result['usedMappingsEqual'], 'Capture guards changed; inspect summary'
    print(json.dumps({key: value for key, value in result.items() if key != 'captures'}, indent=2))


if __name__ == '__main__':
    main()
