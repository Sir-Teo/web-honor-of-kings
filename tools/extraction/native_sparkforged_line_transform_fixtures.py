"""Offline original Unity nonidentity two-point line and source-gradient fixtures.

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
        UC_ARM64_REG_S0, UC_ARM64_REG_S1, UC_ARM64_REG_SP, UC_ARM64_REG_PC, UC_ARM64_REG_X19, UC_ARM64_REG_X20, UC_ARM64_REG_X21, UC_ARM64_REG_W0, UC_ARM64_REG_W4, UC_ARM64_REG_Q0, UC_ARM64_REG_Q3, UC_ARM64_REG_Q7, UC_ARM64_REG_Q9, UC_ARM64_REG_Q17, UC_ARM64_REG_Q19,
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

    def run_gradient_fixtures():
        from unicorn import Uc, UC_ARCH_ARM64, UC_MODE_ARM, UC_HOOK_CODE
        from unicorn.arm64_const import UC_ARM64_REG_X0, UC_ARM64_REG_X1, UC_ARM64_REG_X2, UC_ARM64_REG_X30, UC_ARM64_REG_SP, UC_ARM64_REG_S0, UC_ARM64_REG_W0, UC_ARM64_REG_W1, UC_ARM64_REG_PC
        gradient = renderer['data']['m_Parameters']['colorGradient']
        u = Uc(UC_ARCH_ARM64, UC_MODE_ARM)
        pages = set()
        stubs = {}
        events = []

        def ensure(a, n):
            missing = [p for p in range(a & ~4095, a + n + 0xfff & ~4095, 4096) if p not in pages]
            if not missing:
                return
            start = previous = missing[0]
            for p in missing[1:]:
                if p != previous + 0x1000:
                    u.mem_map(start, previous + 0x1000 - start)
                    start = p
                previous = p
            u.mem_map(start, previous + 0x1000 - start)
            pages.update(missing)

        def write(a, b):
            ensure(a, len(b))
            u.mem_write(a, b)

        def q(a, v):
            write(a, struct.pack('<Q', v))

        def w(a, v):
            write(a, struct.pack('<I', v & 0xffffffff))

        def direct(a, fn):
            write(a, bytes.fromhex('c0035fd6'))
            stubs[a] = fn

        def hook(uc, a, n, _):
            if a in stubs:
                stubs[a]()
        u.hook_add(UC_HOOK_CODE, hook)
        for s in sections:
            if s['name'] in ['.text', '.rodata']:
                write(s['address'], s['data'])
        ensure(0x20000000, 0x80000)
        sentinel = 0x20070000
        stack = 0x2006ff00
        allocations = iter([0x20010000, 0x20011000])

        def allocate():
            size = u.reg_read(UC_ARM64_REG_W0)
            assert size == 164
            address = next(allocations)
            u.reg_write(UC_ARM64_REG_X0, address)
            events.append(dict(kind='native Gradient allocation request', bytes=size, address=hex(address)))
        direct(0x8cde34, allocate)

        def start(a, x0=0, x1=0, x2=0, s0=None):
            for r, v in [(UC_ARM64_REG_X0, x0), (UC_ARM64_REG_X1, x1), (UC_ARM64_REG_X2, x2), (UC_ARM64_REG_SP, stack), (UC_ARM64_REG_X30, sentinel)]:
                u.reg_write(r, v)
            if s0 is not None:
                u.reg_write(UC_ARM64_REG_S0, struct.unpack('<I', struct.pack('<f', s0))[0])
            u.emu_start(a, sentinel, count=0x30d40)
            assert u.reg_read(UC_ARM64_REG_PC) == sentinel
            return u.reg_read(UC_ARM64_REG_X0)
        native = start(0x9a1e4c)
        ctor = bytes(u.mem_read(native, 164))
        assert ctor[160:164] == bytes.fromhex('020200ff')
        color_input, alpha_input, gradient_wrapper, renderer_wrapper, native_renderer, config, copy_wrapper = range(0x20020000, 0x20027000, 4096)
        colors = []
        alphas = []
        for i in range(gradient['m_NumColorKeys']):
            k = gradient[f'key{i}']
            colors.append([k['r'], k['g'], k['b'], k['a'], gradient[f'ctime{i}'] / 65535])
        for i in range(gradient['m_NumAlphaKeys']):
            alphas.append([gradient[f'key{i}']['a'], gradient[f'atime{i}'] / 65535])
        write(color_input, b''.join((struct.pack('<5f', *key) for key in colors)))
        write(alpha_input, b''.join((struct.pack('<2f', *key) for key in alphas)))
        start(0xe889cc, native, color_input, len(colors))
        start(0xe88b18, native, alpha_input, len(alphas))
        q(gradient_wrapper + 0x8, native)
        start(0x9a23fc, gradient_wrapper, gradient['m_Mode'])
        start(0x9a2454, gradient_wrapper, gradient['m_ColorSpace'] & 0xffffffff)
        packed = bytes(u.mem_read(native, 164))
        source_bytes = b''.join((struct.pack('<4f', *(gradient[f'key{i}'][channel] for channel in ['r', 'g', 'b', 'a'])) for i in range(8))) + struct.pack('<8H', *(gradient[f'ctime{i}'] for i in range(8))) + struct.pack('<8H', *(gradient[f'atime{i}'] for i in range(8))) + bytes([gradient['m_NumColorKeys'], gradient['m_NumAlphaKeys'], gradient['m_Mode'], gradient['m_ColorSpace'] & 255])
        assert packed == source_bytes
        assert list(struct.unpack_from('<8H', packed, 128))[:2] == [gradient['ctime0'], gradient['ctime1']]
        assert list(struct.unpack_from('<8H', packed, 144))[:2] == [gradient['atime0'], gradient['atime1']]
        assert packed[160:164] == bytes([2, 2, 0, 255])
        q(renderer_wrapper + 0x8, native_renderer)
        q(native_renderer + 0x290, config)
        ensure(0x1d86678, 1)
        direct(0x962568, lambda: events.append(dict(kind='prepared unique writable config')))
        start(0x966140, renderer_wrapper, gradient_wrapper)
        assert bytes(u.mem_read(config + 0x78, 164)) == packed
        direct(0x109d044, lambda: events.append(dict(kind='managed gradient class lookup')))
        q(0x1d81980, 0x20040000)
        direct(0x20040000, lambda: u.reg_write(UC_ARM64_REG_X0, copy_wrapper))
        result_wrapper = start(0x966090, renderer_wrapper)
        assert result_wrapper == copy_wrapper
        copied = struct.unpack('<Q', u.mem_read(copy_wrapper + 0x8, 8))[0]
        assert bytes(u.mem_read(copied, 164)) == packed
        first_color = 0x20050000
        start(0x964c00, renderer_wrapper, first_color)
        first_bits = list(struct.unpack('<4I', u.mem_read(first_color, 16)))
        first_floats = list(struct.unpack('<4f', u.mem_read(first_color, 16)))
        evaluate = []
        for t in [0.0, 0.25, 0.5, 43562 / 65535, 1.0]:
            value = start(0x962edc, native, s0=t) & 0xffffffff
            evaluate.append(dict(timeInput=t, timeF32Bits=struct.unpack('<I', struct.pack('<f', t))[0], rgbaU32=value, rgbaBytes=list(struct.pack('<I', value))))
        assert evaluate[0]['rgbaBytes'] == [4, 78, 255, 255] and evaluate[-1]['rgbaBytes'] == [255] * 4
        for mode in [1]:
            start(0x9a23fc, gradient_wrapper, mode)
            value = start(0x962edc, native, s0=0.25) & 0xffffffff
            evaluate.append(dict(modeControl=mode, timeInput=0.25, rgbaU32=value, rgbaBytes=list(struct.pack('<I', value))))
            start(0x9a23fc, gradient_wrapper, 0)
        with source.open('rb') as stream:
            elf = ELFFile(stream)
            rel = {r['r_offset']: r['r_addend'] for section in elf.iter_sections() if section['sh_type'] == 'SHT_RELA' for r in section.iter_relocations()}
        ro = next((section for section in sections if section['name'] == '.rodata'))
        registrations = []
        wanted = {'UnityEngine.Gradient::Init', 'UnityEngine.Gradient::set_colorKeys', 'UnityEngine.Gradient::set_alphaKeys', 'UnityEngine.Gradient::SetKeys', 'UnityEngine.Gradient::get_mode', 'UnityEngine.Gradient::set_mode', 'UnityEngine.Gradient::get_colorSpace', 'UnityEngine.Gradient::set_colorSpace', 'UnityEngine.LineRenderer::SetColorGradient', 'UnityEngine.LineRenderer::GetColorGradientCopy', 'UnityEngine.LineRenderer::get_startColor_Injected'}
        for cell in range(0x1c030c8, 0x1c0a918, 8):
            offset = rel[cell] - ro['address']
            name = ro['data'][offset:ro['data'].index(0, offset)].decode()
            if name in wanted:
                target_cell = 0x1c0a918 + cell - 0x1c030c8
                registrations.append(dict(name=name, nameCellRva=hex(cell), nameRva=hex(rel[cell]), targetCellRva=hex(target_cell), targetRva=hex(rel[target_cell])))
        assert len(registrations) == len(wanted)
        functions = [0x9a1e4c, 0x9a2208, 0x9a2378, 0x9a23fc, 0x9a2454, 0xe889cc, 0xe88b18, 0x966140, 0x966090, 0x964c00, 0x962edc, 0xe88dc8, 0xe8907c]
        return dict(icallRegistrations=registrations, sourceImage=dict(path=str(source), sha256=source_sha), source=dict(prefabJoin=prefab['join'], rendererIdentity=renderer['identity'], carrier=assets['sourceFiles'][prefab['join']['fileKey']], gradient=gradient), packing=dict(sourceAllFieldsEqualOriginalSetterPack=True, rgbaKeyStride=16, colorTimesOffset='0x80', alphaTimesOffset='0x90', numColorKeysOffset='0xa0', numAlphaKeysOffset='0xa1', modeOffset='0xa2', colorSpaceOffset='0xa3', configOffset='0x78', packedBytesHex=packed.hex(), packedSha256=sha(packed), constructorBytesHex=ctor.hex()), firstColor=dict(values=first_floats, f32Bits=first_bits), evaluate=evaluate, events=events, code=[dict(rva=hex(a), length=bounds[a], sha256=sha(raw(a, bounds[a])), bytesHex=raw(a, bounds[a]).hex(), assembly=assembly(a, bounds[a])) for a in functions], limits=['Original native constructor, RGB/time setter, alpha/time setter, typed mode/colorspace setters, LineRenderer whole gradient setter/copygetter and mode0/1 packed color evaluator execute. Managed-array bridge endpoints are bypassed by supplying typed native color/alpha key arrays; source ctime/atime u16 values reconstruct their normalized time inputs and roundtrip unchanged.', 'Native config uniqueness allocation endpoint and managed-copy wrapper factory/class resolution are supplied. Actual scene deserialization gradient-to-config assignment is not executed, but typed field identity and copy ABI are positive.', 'No native renderer/camera/GPU target execution or tracked changes. Mode0 native interpolation uses f32 FMLA and output byte quantization; complete shader color-space/material behavior remains separate.'])
    gradient_record=run_gradient_fixtures()
    class Machine:
        def __init__(self):
            self.u = Uc(UC_ARCH_ARM64, UC_MODE_ARM)
            self.pages = set()
            self.stubs = {}
            self.u.hook_add(UC_HOOK_CODE, self.hook)
        def ensure(self, address, length):
            pages = [p for p in range(address & ~4095,
                     (address + length + 0xfff) & ~4095, 4096) if p not in self.pages]
            if not pages:
                return
            start = previous = pages[0]
            for page in pages[1:]:
                if page != previous + 0x1000:
                    self.u.mem_map(start, previous + 0x1000 - start)
                    start = page
                previous = page
            self.u.mem_map(start, previous + 0x1000 - start)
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

    def reciprocal_fixtures():
        m=Machine();m.write(0xd80504,raw(0xd80504,4))
        def estimate(bits):
            m.u.reg_write(UC_ARM64_REG_Q0,int.from_bytes(struct.pack('<4I',*[bits]*4),'little'))
            m.u.emu_start(0xd80504,0xd80508,count=1);assert m.u.reg_read(UC_ARM64_REG_PC)==0xd80508
            return m.u.reg_read(UC_ARM64_REG_Q3)&0xffffffff
        table=[estimate(0x3f800000+(i<<15))for i in range(256)];controls=[]
        for exponent in[80,100,107,120,127,140,160]:
            for fraction in[0,1,16384,32767,0x234567,0x7fffff]:
                bits=(exponent<<23)|fraction;value=estimate(bits)
                assert value==table[fraction>>15]-(exponent-0x7f)*0x800000
                controls.append(dict(inputBits=bits,estimateBits=value))
        return dict(instructionRva='0xd80504',instructionBytesHex=raw(0xd80504,4).hex(),table=table,controls=controls,contract='Original isolated FRECPE v3.4s,v0.4s with positive finite-normal inputs/outputs. Table scaling checked42 edge/interior/exponent controls; general exceptional FPCR/domain behavior not claimed.')
    def field_machine():
        machine=Machine()
        for section in sections:
            if section['name']in['.text','.rodata']:machine.write(section['address'],section['data'])
        machine.ensure(0x20000000,0x21000)
        return machine
    assert raw(0x19265b,len(b'm_ApplyActiveColorSpace\0'))==b'm_ApplyActiveColorSpace\0'
    assert raw(0x2b42b0,5)==b'bool\0'
    def field_fixture(value):
        m=field_machine();reader,obj,entry,buffer,type_arg=range(0x20000000,0x20005000,0x1000)
        stack=0x2001ff00;trace=[]
        m.write(obj+0x28a,b'\xa5')
        def registration(v):
            name=v.u.reg_read(UC_ARM64_REG_X1);field=v.u.reg_read(UC_ARM64_REG_X3)
            assert name==0x19265b and field==obj+0x28a
            assert v.u.reg_read(UC_ARM64_REG_W4)==0x800000
            trace.append(dict(kind='typed field registration',nameRva=hex(name),fieldAddress=hex(field),flagsW4='0x800000'))
        m.direct(0x111bc5c,registration)
        for r,n in[(UC_ARM64_REG_X19,reader),(UC_ARM64_REG_X20,obj),(UC_ARM64_REG_X21,type_arg),(UC_ARM64_REG_SP,stack)]:m.u.reg_write(r,n)
        m.u.emu_start(0x192cf9c,0x192cfb8,count=1000);assert m.u.reg_read(UC_ARM64_REG_PC)==0x192cfb8
        m.q(reader+0xc0,entry);m.q(entry+0x20,0);m.q(reader+0x40,buffer);m.q(reader+0x48,buffer+1);m.w(reader+0x58,0);m.q(reader+0x60,0);m.write(buffer,bytes([value]))
        def query(v):
            assert v.u.reg_read(UC_ARM64_REG_X1)==0x19265b and v.u.reg_read(UC_ARM64_REG_X2)==0x2b42b0
            trace.append(dict(kind='typed reader query',typeLiteral='bool',resultMode=1));v.u.reg_write(UC_ARM64_REG_W0,1)
        m.direct(0x111d048,query)
        m.u.reg_write(UC_ARM64_REG_X19,reader);m.u.reg_write(UC_ARM64_REG_X20,obj);m.u.reg_write(UC_ARM64_REG_SP,stack)
        m.u.emu_start(0x192d688,0x192d738,count=1000);assert m.u.reg_read(UC_ARM64_REG_PC)==0x192d738
        actual=m.u.mem_read(obj+0x28a,1)[0];assert actual==value
        return dict(sourceByte=value,initialFieldPoison='0xa5',fieldByteAfter=actual,trace=trace,contract='Bounded original LineRenderer registration and positive reader-mode1 load/store. Metadata query supplies mode1 and one-byte input extent; full asset loader not executed.')
    def job_fixture(apply,active_space):
        m=field_machine();job,obj,config,local,view,inverse,points,global_object=range(0x20000000,0x20008000,0x1000)
        stack,sentinel=0x2001ff00,0x20020000
        m.q(obj+0x290,config);m.q(obj+0x298,points);m.write(obj+0x288,bytes([1,0,int(apply)]));m.w(config+0x124,0)
        if apply:m.q(0x1cea0f0,global_object);m.w(global_object+0x208,active_space)
        first=[1,0,0,0,0,0,1,0,0,-1,0,0,0,0,0,1];second=[1,0,0,0,0,0,-1,0,0,1,0,0,0,0,0,1]
        local_values=identity.copy();local_values[12:15]=[101,102,103]
        m.floats(local,local_values);m.floats(view,first);m.floats(inverse,second)
        for r,n in[(UC_ARM64_REG_X0,job),(UC_ARM64_REG_X1,obj),(UC_ARM64_REG_X2,local),(UC_ARM64_REG_X3,view),(UC_ARM64_REG_X4,inverse),(UC_ARM64_REG_X5,2),(UC_ARM64_REG_X6,0),(UC_ARM64_REG_X7,1),(UC_ARM64_REG_SP,stack),(UC_ARM64_REG_X30,sentinel)]:m.u.reg_write(r,n)
        m.w(stack,2);m.u.emu_start(0x1929d90,sentinel,count=10000);assert m.u.reg_read(UC_ARM64_REG_PC)==sentinel
        first_raw=bytes(m.u.mem_read(job+0x10,64));second_raw=bytes(m.u.mem_read(job+0x50,64));color=bool(m.u.mem_read(job+0x99,1)[0])
        assert first_raw==struct.pack('<16f',*first)and second_raw==struct.pack('<16f',*second)
        assert color==(apply and active_space==1)
        return dict(applyActiveColorSpace=apply,activeSpaceControl=active_space if apply else 'not read',worldSpace=True,alignment=0,jobColorConversion99=color,firstMatrixBytes=first_raw.hex(),secondMatrixBytes=second_raw.hex(),localMatrixTranslationIgnored=[101,102,103],contract='Whole original1929D90 executes. Explicit matrices/local transform and global-space control; no live camera API or renderer instance admission.')

    def fixture(name, first, second, first_matrix=None, second_matrix=None):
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
            assert 0 < size < 0x186a0
            address = heap
            heap += (size + 0xfff) & ~4095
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
        m.floats(config + 0x8, [parameters['widthMultiplier']])
        gradient_bytes=bytes.fromhex(gradient_record['packing']['packedBytesHex'])
        assert sha(gradient_bytes)=='3f59b0ed3b6906bacabcefae66ec67c6582f274bd8dd1e6eccea476f5f2b1966'
        m.write(config+0x78,gradient_bytes)
        m.floats(config + 0x12c, [1.0, 1.0])
        m.w(config + 0x124, 0)
        m.w(config + 0x128, 0)
        first_matrix = first_matrix or identity
        second_matrix = second_matrix or identity
        m.floats(view, first_matrix)
        m.floats(obj, second_matrix)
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
        m.w(stack + 0x8, 0)
        trace = []
        snapshots = []
        def qfloats(register):
            return list(struct.unpack('<4f', m.u.reg_read(register).to_bytes(16,'little')))
        def capture(uc, address, size, user):
            if address in[0xe8b1d8,0x962edc]:
                bits=uc.reg_read(UC_ARM64_REG_S0);snapshots.append(dict(rva=hex(address),timeBits=hex(bits),time=struct.unpack('<f',struct.pack('<I',bits))[0]))
            if address==0xd800a8:
                snapshots.append(dict(rva=hex(address),normal=qfloats(UC_ARM64_REG_Q19)[:2]))
            if address==0xd8128c:
                snapshots.append(dict(rva=hex(address),normal=qfloats(UC_ARM64_REG_Q9)[:2],widthHalf=qfloats(UC_ARM64_REG_Q7)[:2],center=qfloats(UC_ARM64_REG_Q17)))
            if address==0xd7fd50:
                desc=uc.reg_read(UC_ARM64_REG_X0);pointbuffer=struct.unpack('<Q',uc.mem_read(desc,8))[0];snapshots.append(dict(rva=hex(address),cameraPoints=list(struct.unpack('<8f',uc.mem_read(pointbuffer,32)))))
            if 0xd7fcbc <= address < 0xd81b48:
                trace.append(address)
        m.u.hook_add(UC_HOOK_CODE, capture)
        m.u.emu_start(0xd80290, sentinel, count=0x186a0)
        assert m.u.reg_read(UC_ARM64_REG_PC) == sentinel
        vertices_raw = bytes(m.u.mem_read(out, 4 * 24))
        index_raw = bytes(m.u.mem_read(indices, 6 * 2))
        vertices = []
        for offset in range(0, len(vertices_raw), 24):
            v = vertices_raw[offset:offset + 0x18]
            floats = struct.unpack('<3fI2f', v)
            def readable(value):
                return value if math.isfinite(value) else str(value)
            vertices.append(dict(position=[readable(x) for x in floats[:3]],
                                 colorU32=floats[3], uv=[readable(x) for x in floats[4:]],
                                 wordsU32=list(struct.unpack('<6I', v)), bytesHex=v.hex()))
        index_values = list(struct.unpack('<6H', index_raw))
        assert index_values == [0, 1, 2, 1, 3, 2]
        return dict(name=name, points=[first, second], firstMatrix=first_matrix, secondMatrix=second_matrix, executedUniqueRvas=[hex(a)for a in sorted(set(trace))], snapshots=snapshots, vertices=vertices,
                    vertexBytesHex=vertices_raw.hex(), vertexBytesSha256=sha(vertices_raw),
                    indexBytesHex=index_raw.hex(), indices=index_values, events=events)

    def translation(x, y, z):
        m = identity.copy();m[12:15] = [x,y,z];return m
    rz90 = [0,1,0,0,-1,0,0,0,0,0,1,0,0,0,0,1]
    rz90_inverse = [0,-1,0,0,1,0,0,0,0,0,1,0,0,0,0,1]
    rx90 = [1,0,0,0,0,0,1,0,0,-1,0,0,0,0,0,1]
    rx90_inverse = [1,0,0,0,0,0,-1,0,0,1,0,0,0,0,0,1]
    oblique = [.6,.8,0,0,-.8,.6,0,0,0,0,1,0,0,0,0,1]
    oblique_inverse = [.6,-.8,0,0,.8,.6,0,0,0,0,1,0,0,0,0,1]
    cases = [fixture('identity', [0,0,0], [6,0,0]),
             fixture('cameraTranslation', [0,0,0], [6,0,0], translation(-3,-4,-5), translation(3,4,5)),
             fixture('cameraZ90', [0,0,0], [6,0,0], rz90, rz90_inverse),
             fixture('cameraX90', [0,0,0], [6,0,0], rx90, rx90_inverse),
             fixture('cameraZOblique', [1,2,3], [7,6,4], oblique, oblique_inverse),
             fixture('firstMatrixOnlyTranslation', [0,0,0], [6,0,0], translation(-3,-4,-5), identity),
             fixture('secondMatrixOnlyTranslation', [0,0,0], [6,0,0], identity, translation(3,4,5)),
             fixture('zeroLength', [0,0,0], [0,0,0]),
             fixture('nearLength1e-10', [0,0,0], [1e-10,0,0]),
             fixture('nearLength1e-16', [0,0,0], [1e-16,0,0]),
             fixture('cameraDepthDirection', [0,0,0], [0,0,6]),
             fixture('cameraRayCollinear', [1,2,3], [2,4,6])]
    code_ranges = [('icall BakeMesh', 0x9656f8, bounds[0x9656f8]),
                   ('native job setup', 0x1929d90, bounds[0x1929d90])]
    code_ranges.extend(('whole native geometry/dependency', a, n) for a, n in expected_bounds.items())
    result = dict(nativeImage=dict(path=str(source), sha256=source_sha,
                                 recoveryPath=str(recovery_path), recoverySha256=sha(recovery_path.read_bytes()),
                                 recovery=recovery), icallRegistrations=registrations,
                sourceAsset=dict(join=prefab['join'], rendererIdentity=renderer['identity'],
                                 carrier=assets['sourceFiles'][prefab['join']['fileKey']],
                                 widthMultiplier=parameters['widthMultiplier'], widthKeys=width_keys,
                                 packedKeyBytesHex=key_bytes.hex()),
                preparedInputs=dict(pointCount=2, numCornerVertices=0, numCapVertices=0,
                                    textureMode=0, viewMatrix=identity, objectMatrix=identity,
                                    matrixAdmission='Both native matrix arguments are supplied identity, not live camera/object matrices.',
                                    gradient='Exact source gradient pack from original ctor/setters/SetColorGradient/GetColorGradientCopy research; config assignment supplied from that authenticated164-bytepack.'),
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
                        'Source width keys/multiplier and source-gradient164-bytepack admitted; explicit camera matrix pair inputs remain prepared. No live camera API/construction parity claimed.',
                        'Retained LOD4 is source identity only, not an observed current runtime LOD. Atlas clocks, material keywords/shader state, alpha/blending and native presentation cadence remain separate.'])

    result['sourceGradient'] = gradient_record
    result['reciprocalEstimate'] = reciprocal_fixtures()
    assert renderer['data']['m_ApplyActiveColorSpace']is False
    result['applyActiveColorSpace']=dict(sourceValue=False,runtimeOffset='0x28a',fieldFixtures=[field_fixture(False),field_fixture(True)],jobFixtures=[job_fixture(False,0),job_fixture(False,1),job_fixture(True,0),job_fixture(True,1)],literal=dict(nameRva='0x19265b',nameBytesHex=raw(0x19265b,len(b'm_ApplyActiveColorSpace\0')).hex(),typeRva='0x2b42b0',typeBytesHex=raw(0x2b42b0,5).hex()),code=[dict(rva=hex(a),length=n,sha256=sha(raw(a,n)),bytesHex=raw(a,n).hex(),assembly=assembly(a,n),contract='Bounded interior Transfer fragment'if a!=0x1929d90 else'Whole FDE-bounded job')for a,n in[(0x192cf9c,0x1c),(0x192d688,0xb0),(0x1929d90,bounds[0x1929d90]),(0x965c50,0x2c),(0x965d60,0x2c)]])
    result['preparedInputs']['matrixAdmission'] = 'Each fixture declares supplied affine worldToCamera/cameraToWorld matrices; no live camera API selection/construction claim.'
    result['preparedInputs']['gradient'] = 'Source fields packed by original native ctor/setters and exact LineRenderer Set/GetColorGradientCopy A4 roundtrip.'
    result['preparedInputs']['incomingStackByte8'] = False
    result['preparedInputs']['sourceFlagJoin']='Authored m_ApplyActiveColorSpace=false→typed LineRenderer Transfer field28A→whole job99=false→BakeMesh callerSP+8 false. Query/global/camera instance admission remains explicit.'
    result['limits'].append('Projection-collinear control produces native NaN position words. Raw U32 outputs are preserved; rendering or a browser suppression policy is not claimed.')
    def clean(value):
        if isinstance(value,float)and not math.isfinite(value):return str(value)
        if isinstance(value,dict):return {k:clean(v)for k,v in value.items()}
        if isinstance(value,list):return [clean(v)for v in value]
        return value
    return clean(result)
