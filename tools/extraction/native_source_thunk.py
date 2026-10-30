"""Resolve exact ARM64 ADRP/LDR/BR source thunks through ELF relocations.

This is offline source evidence. It neither reads a process nor establishes
that a current instance selects the same cells. Never infer a body by adjacency.
"""
from pathlib import Path
import hashlib
import json
import struct
import sys
from functools import cache

REF = Path('/Users/teodev/Developer/hok-reference/recovered')
CODE = REF / 'gamecore-live-executable/libGameCore-live-code.so'
ELF = REF / 'libGameCore-valid.so'


def decode_thunk(pc, code):
    """Return the selected pointer cell only for an exact three-op thunk."""
    if len(code) != 12:
        raise ValueError('Exactly12 bytes required')
    adrp, load, branch = struct.unpack('<III', code)
    if adrp & 0x9f000000 != 0x90000000 or load & 0xffc00000 != 0xf9400000 or branch & 0xfffffc1f != 0xd61f0000:
        return None
    page_register = adrp & 31
    if (load >> 5) & 31 != page_register or (branch >> 5) & 31 != load & 31:
        return None
    immediate = ((adrp >> 29) & 3) | (((adrp >> 5) & 0x7ffff) << 2)
    if immediate & (1 << 20):
        immediate -= 1 << 21
    return (pc & ~4095) + (immediate << 12) + ((load >> 10) & 4095) * 8


@cache
def source_relocations():
    from elftools.elf.elffile import ELFFile
    with ELF.open('rb') as f:
        elf = ELFFile(f)
        return {r['r_offset']: (r['r_info_type'], r['r_addend'])
                for s in elf.iter_sections() if s['sh_type'] == 'SHT_RELA'
                for r in s.iter_relocations()}


def resolve(rva, max_hops=8):
    if not isinstance(rva, int) or rva < 0 or not 1 <= max_hops <= 16:
        raise ValueError('Explicit nonnegative RVA and bounded hop count required')
    from elftools.elf.elffile import ELFFile
    relocations = source_relocations()
    with CODE.open('rb') as f:
        elf = ELFFile(f)
        segments = [dict(s.header) for s in elf.iter_segments() if s['p_type'] == 'PT_LOAD']

        def source(address, n):
            s = next(s for s in segments if s['p_vaddr'] <= address and address + n <= s['p_vaddr'] + s['p_filesz'])
            if not s['p_flags'] & 1:
                raise ValueError('Thunk/leaf must be in executable file-backed PT_LOAD')
            f.seek(s['p_offset'] + address - s['p_vaddr'])
            return f.read(n)

        steps, seen, pc = [], set(), rva
        for _ in range(max_hops):
            if pc in seen:
                raise ValueError('Thunk cycle')
            seen.add(pc)
            code = source(pc, 12)
            cell = decode_thunk(pc, code)
            if cell is None:
                leaf = source(pc, 64)
                return dict(scope='Offline exact source thunk chain only; current runtime selection remains separate.',
                            entryRva=hex(rva), steps=steps, leafRva=hex(pc),
                            leafBytesHex=leaf.hex(), leafSha256=hashlib.sha256(leaf).hexdigest())
            if cell not in relocations or relocations[cell][0] != 1027:
                raise ValueError(('No exact AARCH64_RELATIVE source relocation for cell', hex(cell)))
            typ, target = relocations[cell]
            source(target, 12)
            steps.append(dict(thunkRva=hex(pc), bytesHex=code.hex(), sha256=hashlib.sha256(code).hexdigest(),
                              cellRva=hex(cell), relocationType=typ, selectedSourceTargetRva=hex(target)))
            pc = target
    raise ValueError('Bounded thunk chain did not reach a leaf')


if __name__ == '__main__':
    print(json.dumps(resolve(int(sys.argv[1], 0)), indent=2))
