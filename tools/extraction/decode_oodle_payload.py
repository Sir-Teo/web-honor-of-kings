#!/usr/bin/env python3
"""Recover an Oodle-compressed ELF or IL2CPP metadata payload without executing it.

Requires a caller-built libooz with ooz_first_block and ooz_decompress exports.
The decoder's source/license/build provenance is recorded separately. Never
assumes compressed bytes are encrypted or native executable code.
"""
import argparse, ctypes, hashlib, json, struct
from pathlib import Path

p = argparse.ArgumentParser()
p.add_argument('input', type=Path)
p.add_argument('output', type=Path)
p.add_argument('--decoder', type=Path, required=True)
a = p.parse_args()
if a.output.exists():
    raise SystemExit(f'Refusing to overwrite {a.output}')
source = a.input.read_bytes()
lib = ctypes.CDLL(str(a.decoder.resolve()))
first = lib.ooz_first_block
first.argtypes = [ctypes.c_void_p, ctypes.c_size_t, ctypes.c_void_p, ctypes.c_size_t, ctypes.POINTER(ctypes.c_size_t), ctypes.POINTER(ctypes.c_size_t)]
first.restype = ctypes.c_int
full = lib.ooz_decompress
full.argtypes = [ctypes.c_void_p, ctypes.c_size_t, ctypes.c_void_p, ctypes.c_size_t]
full.restype = ctypes.c_int
head = ctypes.create_string_buffer(262144 + 64)
consumed, produced = ctypes.c_size_t(), ctypes.c_size_t()
first_source = ctypes.create_string_buffer(source, len(source) + 64)
if not first(first_source, len(source), head, 262144, ctypes.byref(consumed), ctypes.byref(produced)) or produced.value != 262144:
    raise SystemExit('First full Oodle block could not be decoded; output size remains unknown')
b = head.raw[:produced.value]
if b.startswith(b'\x7fELF\x02\x01'):
    section_offset = struct.unpack_from('<Q', b, 40)[0]
    section_size, section_count = struct.unpack_from('<HH', b, 58)
    target_size = section_offset + section_size * section_count
    classification = 'ELF64-little-endian'
    if section_size != 64 or not section_count or section_offset < 64:
        raise SystemExit('Unsupported ELF section table')
elif b[:4] == bytes.fromhex('af1bb1fa'):
    first_data = struct.unpack_from('<I', b, 8)[0]
    if first_data < 16 or first_data > 4096 or first_data % 8:
        raise SystemExit('Unsupported IL2CPP metadata header extent')
    pairs = [struct.unpack_from('<II', b, i) for i in range(8, first_data, 8)]
    target_size = max(offset + count for offset, count in pairs)
    classification = f'IL2CPP-metadata-v{struct.unpack_from("<I", b, 4)[0]}'
else:
    raise SystemExit(f'Decoded first block has unrecognized identity: {b[:16].hex()}')
if not 64 <= target_size <= 512 * 1024 * 1024:
    raise SystemExit(f'Derived length outside supported bounds: {target_size}')
dest = ctypes.create_string_buffer(target_size + 64)
full_source = ctypes.create_string_buffer(source, len(source) + 64)
written = full(full_source, len(source), dest, target_size)
if written != target_size:
    raise SystemExit(f'Full decoder did not consume the entire input at derived size: {written} != {target_size}')
result = dest.raw[:written]
a.output.parent.mkdir(parents=True, exist_ok=True)
a.output.write_bytes(result)
report = {
    'input': str(a.input.resolve()), 'input_bytes': len(source), 'input_sha256': hashlib.sha256(source).hexdigest(),
    'output': str(a.output.resolve()), 'output_bytes': written, 'output_sha256': hashlib.sha256(result).hexdigest(),
    'classification': classification, 'size_basis': 'ELF section-table end' if classification.startswith('ELF') else 'maximum IL2CPP header offset plus length',
    'decoder': str(a.decoder.resolve()), 'decoder_sha256': hashlib.sha256(a.decoder.read_bytes()).hexdigest(),
    'full_input_consumed': True, 'target_executed': False,
}
a.output.with_suffix(a.output.suffix + '.recovery.json').write_text(json.dumps(report, indent=2) + '\n')
print(json.dumps(report))
