"""Offline original Unity two-point line geometry with explicit render inputs.

Import performs no reads, emulation, collection or generated writes.
"""
from pathlib import Path
import hashlib
import json
import math
import struct
import sys


def run_fixtures() -> dict:
    from elftools.elf.elffile import ELFFile
    from elftools.dwarf.callframe import FDE
    from capstone import Cs, CS_ARCH_ARM64, CS_MODE_ARM
    from unicorn import Uc, UC_ARCH_ARM64, UC_MODE_ARM, UC_HOOK_CODE
    from unicorn.arm64_const import (
        UC_ARM64_REG_X0, UC_ARM64_REG_X1, UC_ARM64_REG_X2,
        UC_ARM64_REG_X3, UC_ARM64_REG_X4, UC_ARM64_REG_X5,
        UC_ARM64_REG_X6, UC_ARM64_REG_X7, UC_ARM64_REG_X30,
        UC_ARM64_REG_S0, UC_ARM64_REG_S1, UC_ARM64_REG_SP, UC_ARM64_REG_PC,
    )
    root = Path(__file__).resolve().parents[2]
    reference = root.parent / 'hok-reference'
    source = reference / 'recovered/libunity-valid.so'
    sha = lambda raw: hashlib.sha256(raw).hexdigest()
    source_sha = sha(source.read_bytes())
    assert source_sha == '85e7f264d19b79e356666b431e51d0f8a541062c7579d7baa53bd9d10fe39a31'
    recovery_path = source.with_suffix('.so.recovery.json')
    recovery = json.loads(recovery_path.read_bytes())
    assert recovery['output_sha256'] == source_sha and recovery['full_input_consumed']
    assert recovery['target_executed'] is False
    with source.open('rb') as stream:
        elf = ELFFile(stream)
        sections = [dict(name=s.name, address=s['sh_addr'], data=s.data())
                    for s in elf.iter_sections()
                    if s['sh_flags'] & 2 and s['sh_type'] != 'SHT_NOBITS']
        relocations = {r['r_offset']: r['r_addend'] for s in elf.iter_sections()
                       if s['sh_type'] == 'SHT_RELA' for r in s.iter_relocations()}
        bounds = {entry['initial_location']: entry['address_range']
                  for entry in elf.get_dwarf_info().EH_CFI_entries()
                  if isinstance(entry, FDE)}
    def raw(address, length):
        s = next(s for s in sections if s['address'] <= address
                 and address + length <= s['address'] + len(s['data']))
        offset = address - s['address']
        return s['data'][offset:offset + length]
    expected_bounds = {0xd80290: 0x18b8, 0xd7fcbc: 0x5d4,
                       0x962edc: 0xc8, 0xc530fc: 0x130,
                       0xd81b48: 0x2c8, 0xd81e10: 0x328}
    assert all(bounds[a] == length for a, length in expected_bounds.items())
    rodata = next(s for s in sections if s['name'] == '.rodata')
    registrations = []
    for cell in range(0x1c030c8, 0x1c0a918, 8):
        address = relocations[cell]
        offset = address - rodata['address']
        end = rodata['data'].index(0, offset)
        name = rodata['data'][offset:end].decode()
        if 'LineRenderer::BakeMesh' in name:
            target_cell = 0x1c0a918 + cell - 0x1c030c8
            registrations.append(dict(name=name, nameCellRva=hex(cell),
                                      nameRva=hex(address), targetCellRva=hex(target_cell),
                                      targetRva=hex(relocations[target_cell])))
    assert len(registrations) == 1 and registrations[0]['targetRva'] == '0x9656f8'
    cs = Cs(CS_ARCH_ARM64, CS_MODE_ARM)
    def assembly(address, length):
        return [f'{i.address:x}: {i.mnemonic} {i.op_str}'
                for i in cs.disasm(raw(address, length), address)]
    assert assembly(0x965d88, 4) == ['965d88: bl #0xd80290']
    bake_assembly = assembly(0x9656f8, bounds[0x9656f8])
    assert any('bl #0x1929d90' in line for line in bake_assembly)

    sys.path.insert(0, str(root / 'tools/extraction'))
    from native_sparkforged_visual_assets import read_assets
    assets = read_assets()
    prefab = next(p for p in assets['prefabs'] if p['join']['kind'] == 'beam'
                  and p['join']['suffix'] == '_LOD4')
    renderer = next(o for o in prefab['objects'] if o['type'] == 'LineRenderer')
    parameters = renderer['data']['m_Parameters']
    width_keys = parameters['widthCurve']['m_Curve']
    assert [(k['time'], k['value'], k['inSlope'], k['outSlope'], k['weightedMode'])
            for k in width_keys] == [(0.0, 0.5000019073486328, 0.0, 0.0, 0),
                                    (1.0, 0.5151481628417969, 0.0, 0.0, 0)]
    assert parameters['widthMultiplier'] == 2.0
    assert parameters['numCornerVertices'] == parameters['numCapVertices'] == 0
    assert parameters['textureMode'] == parameters['alignment'] == 0
    key_bytes = b''.join(struct.pack('<4fi2f', k['time'], k['value'], k['inSlope'],
                                    k['outSlope'], k['weightedMode'],
                                    k['inWeight'], k['outWeight']) for k in width_keys)
    assert len(key_bytes) == 56
    identity = [1.0 if i % 5 == 0 else 0.0 for i in range(16)]

    class Machine:
        def __init__(self):
            self.u = Uc(UC_ARCH_ARM64, UC_MODE_ARM)
            self.pages = set()
            self.stubs = {}
            self.u.hook_add(UC_HOOK_CODE, self.hook)
        def ensure(self, address, length):
            pages = [p for p in range(address & ~4095,
                     (address + length + 4095) & ~4095, 4096) if p not in self.pages]
            if not pages:
                return
            start = previous = pages[0]
            for page in pages[1:]:
                if page != previous + 4096:
                    self.u.mem_map(start, previous + 4096 - start)
                    start = page
                previous = page
            self.u.mem_map(start, previous + 4096 - start)
            self.pages.update(pages)
        def write(self, address, payload):
            self.ensure(address, len(payload))
            self.u.mem_write(address, payload)
        def q(self, address, value):
            self.write(address, struct.pack('<Q', value))
        def w(self, address, value):
            self.write(address, struct.pack('<I', value))
        def floats(self, address, values):
            self.write(address, struct.pack('<' + 'f' * len(values), *values))
        def direct(self, address, callback):
            self.write(address, bytes.fromhex('c0035fd6'))
            self.stubs[address] = callback
        def hook(self, uc, address, size, unused):
            if address in self.stubs:
                self.stubs[address](self)

    def fixture(name, first, second):
        m = Machine()
        # Every synthetic buffer/stack is outside Unity's mapped source image.
        out, indices, config, view, obj, points, keys = range(0x20000000, 0x20007000, 0x1000)
        stack, sentinel = 0x2001ff00, 0x20020000
        m.ensure(0x20000000, 0x21000)
        for s in sections:
            if s['name'] in ['.rodata', '.text']:
                m.write(s['address'], s['data'])
        heap, events = 0x40000000, []
        def allocate(v):
            nonlocal heap
            size = v.u.reg_read(UC_ARM64_REG_X1)
            assert 0 < size < 100000
            address = heap
            heap += (size + 4095) & ~4095
            v.ensure(address, max(size, 4096))
            v.u.reg_write(UC_ARM64_REG_X0, address)
            events.append(dict(kind='allocate', bytes=size, address=hex(address)))
        def copy(v):
            dest, src, length = [v.u.reg_read(r) for r in
                                [UC_ARM64_REG_X0, UC_ARM64_REG_X1, UC_ARM64_REG_X2]]
            if length:
                v.u.mem_write(dest, bytes(v.u.mem_read(src, length)))
            events.append(dict(kind='copy', bytes=length))
        def free(v):
            events.append(dict(kind='free request',
                               allocatorHandleX0=hex(v.u.reg_read(UC_ARM64_REG_X0)),
                               memoryX1=hex(v.u.reg_read(UC_ARM64_REG_X1)),
                               valueW2=v.u.reg_read(UC_ARM64_REG_X2) & 0xffffffff))
        m.q(0x1d81cf0, 1)
        m.direct(0xc4acb0, allocate)
        m.direct(0x1be9960, copy)
        m.direct(0xc47e38, free)
        m.direct(0x8cdcac, lambda v: events.append(dict(kind='allocator callback')))
        m.q(config + 0x48, keys)
        m.q(config + 0x58, 2)
        m.write(keys, key_bytes)
        m.floats(config + 8, [parameters['widthMultiplier']])
        # Prepared constant white. The serialized gradient packing is not joined.
        m.floats(config + 0x78, [1.0] * 32)
        m.w(config + 0x118, 0x00000202)
        m.floats(config + 0x12c, [1.0, 1.0])
        m.w(config + 0x124, 0)
        m.w(config + 0x128, 0)
        m.floats(view, identity)
        m.floats(obj, identity)
        m.floats(points, first + second)
        for register, value in zip([UC_ARM64_REG_X0, UC_ARM64_REG_X1,
                                   UC_ARM64_REG_X2, UC_ARM64_REG_X3,
                                   UC_ARM64_REG_X4, UC_ARM64_REG_X5,
                                   UC_ARM64_REG_X6, UC_ARM64_REG_X7],
                                  [out, indices, config, view, obj, points, 0, 2]):
            m.u.reg_write(register, value)
        m.u.reg_write(UC_ARM64_REG_S0, 0)
        m.u.reg_write(UC_ARM64_REG_S1, 0)
        m.u.reg_write(UC_ARM64_REG_SP, stack)
        m.u.reg_write(UC_ARM64_REG_X30, sentinel)
        m.w(stack, 0)
        m.w(stack + 8, 0)
        m.u.emu_start(0xd80290, sentinel, count=100000)
        assert m.u.reg_read(UC_ARM64_REG_PC) == sentinel
        vertices_raw = bytes(m.u.mem_read(out, 4 * 24))
        index_raw = bytes(m.u.mem_read(indices, 6 * 2))
        vertices = []
        for offset in range(0, len(vertices_raw), 24):
            v = vertices_raw[offset:offset + 24]
            floats = struct.unpack('<3fI2f', v)
            def readable(value):
                return value if math.isfinite(value) else str(value)
            vertices.append(dict(position=[readable(x) for x in floats[:3]],
                                 colorU32=floats[3], uv=[readable(x) for x in floats[4:]],
                                 wordsU32=list(struct.unpack('<6I', v)), bytesHex=v.hex()))
        index_values = list(struct.unpack('<6H', index_raw))
        assert index_values == [0, 1, 2, 1, 3, 2]
        return dict(name=name, points=[first, second], vertices=vertices,
                    vertexBytesHex=vertices_raw.hex(), vertexBytesSha256=sha(vertices_raw),
                    indexBytesHex=index_raw.hex(), indices=index_values, events=events)

    cases = [fixture(name, first, second) for name, first, second in [
        ('horizontal6', [0.0, 0.0, 0.0], [6.0, 0.0, 0.0]),
        ('translated', [3.0, 4.0, 0.0], [9.0, 4.0, 0.0]),
        ('rotated90', [0.0, 0.0, 0.0], [0.0, 6.0, 0.0]),
        ('diagonal', [0.0, 0.0, 0.0], [3.0, 4.0, 0.0]),
        ('length30', [0.0, 0.0, 0.0], [30.0, 0.0, 0.0]),
        ('degenerate', [0.0, 0.0, 0.0], [0.0, 0.0, 0.0]),
    ]]
    code_ranges = [('icall BakeMesh', 0x9656f8, bounds[0x9656f8]),
                   ('native job setup', 0x1929d90, bounds[0x1929d90])]
    code_ranges.extend(('whole native geometry/dependency', a, n) for a, n in expected_bounds.items())
    return dict(nativeImage=dict(path=str(source), sha256=source_sha,
                                 recoveryPath=str(recovery_path), recoverySha256=sha(recovery_path.read_bytes()),
                                 recovery=recovery), icallRegistrations=registrations,
                sourceAsset=dict(join=prefab['join'], rendererIdentity=renderer['identity'],
                                 carrier=assets['sourceFiles'][prefab['join']['fileKey']],
                                 widthMultiplier=parameters['widthMultiplier'], widthKeys=width_keys,
                                 packedKeyBytesHex=key_bytes.hex()),
                preparedInputs=dict(pointCount=2, numCornerVertices=0, numCapVertices=0,
                                    textureMode=0, viewMatrix=identity, objectMatrix=identity,
                                    matrixAdmission='Both native matrix arguments are supplied identity, not live camera/object matrices.',
                                    gradient='Prepared constant white only; source serialized gradient packing is unbound.'),
                fixtures=cases,
                code=[dict(name=name, rva=hex(a), length=n, fdeLength=bounds[a],
                           sha256=sha(raw(a, n)), bytesHex=raw(a, n).hex(), assembly=assembly(a, n))
                      for name, a, n in code_ranges],
                endpoints=dict(allocate='C4ACB0 returns fresh host-owned memory sized by X1.',
                               copy='1BE9960 copies exact supplied byte count.', free='C47E38 records allocator handle X0, memory X1 and value W2 only; no native allocator release executes.',
                               allocatorCallback='8CDCAC records callback only.',
                               freeAbiEvidence=dict(rva='0xc47e38', length=0x40,
                                                    sha256=sha(raw(0xc47e38, 0x40)),
                                                    bytesHex=raw(0xc47e38, 0x40).hex(),
                                                    assembly=assembly(0xc47e38, 0x40))),
                limits=['Whole original D80290 geometry executes with original D7FCBC/962EDC/D81B48/D81E10/C530FC dependencies; outputs preserve exact f32 words and packed color/UV bytes.',
                        'These are isolated two-point, 16-bit-index, no-corner/no-cap, texture-mode0 fixtures. No native mesh installation, GPU render or accepted MoveBeam endpoint update executes.',
                        'Source width keys/multiplier are admitted; constant white gradient and both identity matrices are prepared inputs. No live camera/alignment parity or source gradient/color packing is claimed.',
                        'Retained LOD4 is source identity only, not an observed current runtime LOD. Atlas clocks, material keywords/shader state, alpha/blending and native presentation cadence remain separate.'])
