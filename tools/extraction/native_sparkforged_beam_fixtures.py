"""Offline MoveBeamDuration descriptor, constructor and request fixtures.

Import does not read artifacts, emulate code or write generated output.
"""
from pathlib import Path
import hashlib
import json
import struct
import sys

def run_fixtures() -> dict:
    ROOT = Path(__file__).resolve().parents[2]
    REF = ROOT.parent / 'hok-reference'
    sys.path.insert(0, str(ROOT / 'tools/extraction'))
    from build_native_critical_hit import VM, data, dis, rel, manifest
    from unicorn.arm64_const import UC_ARM64_REG_W0, UC_ARM64_REG_W1, UC_ARM64_REG_W2, UC_ARM64_REG_X0, UC_ARM64_REG_X1, UC_ARM64_REG_X2, UC_ARM64_REG_X3, UC_ARM64_REG_X8
    sha = lambda b: hashlib.sha256(b).hexdigest()

    def direct(v, a, fn):
        v.ensure(a, 4)
        v.u.mem_write(a, bytes.fromhex('c0035fd6'))
        v.stubs[a] = (hex(a), fn)

    def constructor():
        v = VM()
        obj = 0x200000
        v.u.mem_write(obj, b'\xa5' * 280)
        v.code(0x288fbb8, 304)
        direct(v, 0x1f6be8c, lambda m: None)
        v.q(0x49b0068, 0x201000)
        v.q(0x201000, 0x202000)
        v.u.mem_write(0x202000, bytes(16))
        v.ensure(0x102db10, 16)
        v.u.mem_write(0x102db10, data(0x102db10, 16))
        v.reg(UC_ARM64_REG_X0, obj)
        v.start(0x288fbb8)
        return dict(bytesHex=bytes(v.u.mem_read(obj, 280)).hex(), literal102db10=data(0x102db10, 16).hex(), literalInput='Retained executable ELF constant, not separately captured initialized runtime data.', opaqueStringIdDefault='supplied neutral16 bytes', directFlags={hex(o): v.u.mem_read(obj + o, 1)[0] for o in range(0x104, 0x112)})

    def phase(eventid, registration_gate=None):
        v = VM()
        event, template, frame_ref, frame, source_ref, target_ref, source, target, global_ref, global_obj, ctx_ref = range(0x200000, 0x20b000, 0x1000)
        v.code(0x2afce18, 2776)
        v.code(0x2afd914, 88)

        def handle(at, obj):
            v.q(at, obj)
            v.w(at + 0x8, 7)
            v.w(obj + 0xc, 7)
            v.w(obj + 0x8, 100)
        handle(source_ref, source)
        handle(target_ref, target)
        v.q(event + 0x10, template)
        v.q(frame_ref, frame)
        v.w(event + 0x38, eventid)
        v.w(event + 0xc, 17)
        v.q(0x49b0068, global_ref)
        v.q(global_ref, global_obj)
        v.u.mem_write(global_obj, bytes(16))
        v.q(0x49b0038, 0x20b000)
        v.q(0x20b000, 0x20c000)
        v.u.mem_write(0x20c000, struct.pack('<3iBB', 0, 0, 0, 0, 1))
        v.q(0x49b0378, 0x20d000)
        v.q(0x20d000, 0x20e000)
        v.q(0x20e000, 0x20f000)
        v.q(0x49b0070, 0x210000)
        v.q(0x210000, 0x12345678)
        v.q(ctx_ref, 0)
        raw = bytes.fromhex(constructor()['bytesHex'])
        v.u.mem_write(template, raw)
        v.w(template + 0xb0, 0)
        v.w(template + 0xb4, 1)
        for o in [88, 100]:
            v.u.mem_write(template + o, struct.pack('<3i', 0, 1500, 0))
        v.u.mem_write(template + 0x107, b'\x01')
        resource = bytes.fromhex('11111111222222223333333344444444')
        v.u.mem_write(template + 0x80, resource)
        calls = []
        if registration_gate is not None:
            v.code(0x2afcd20, 104)
            v.stub(0x4ab59a0, lambda m: m.reg(UC_ARM64_REG_X0, 0x211000))
            v.stub(0x4b6bc40, lambda m: m.reg(UC_ARM64_REG_W0, int(registration_gate)))

            def allocate_id(m):
                pointer = m.u.reg_read(UC_ARM64_REG_X1)
                assert pointer == event + 0x38
                assert m.u.reg_read(UC_ARM64_REG_X3) == event
                m.w(pointer, 123)
                calls.append(dict(kind='presentation registration', idOutputAddress=hex(pointer), assignedId=123, pool=hex(m.u.reg_read(UC_ARM64_REG_X2))))
            v.stub(0x4baaf90, allocate_id)
            v.reg(UC_ARM64_REG_X0, event)
            v.start(0x2afcd20)

        def actor(m):
            index = m.u.reg_read(UC_ARM64_REG_W1)
            assert index in [0, 1]
            m.reg(UC_ARM64_REG_X0, [source_ref, target_ref][index])
        v.stub(0x4ad03f0, actor)
        v.stub(0x4ab5270, lambda m: calls.append(dict(kind='base Enter')))
        v.stub(0x4ab5280, lambda m: calls.append(dict(kind='base Leave')))
        v.stub(0x4acff78, lambda m: m.reg(UC_ARM64_REG_X0, ctx_ref))

        def request(m):
            mode = m.u.reg_read(UC_ARM64_REG_W2)
            p = m.u.reg_read(UC_ARM64_REG_X3)
            r = dict(kind='presentation request', eventId=m.u.reg_read(UC_ARM64_REG_W1), mode=mode, argBytesHex=bytes(m.u.mem_read(p, 48 if mode == 2 else 4)).hex())
            if mode == 2:
                resource_ptr = struct.unpack('<Q', m.u.mem_read(p + 0x10, 8))[0]
                params = struct.unpack('<Q', m.u.mem_read(p + 0x28, 8))[0]
                r.update(resourceTokenHex=bytes(m.u.mem_read(resource_ptr, 16)).hex(), sourceHandle=hex(struct.unpack('<Q', m.u.mem_read(p + 0x18, 8))[0]), targetHandle=hex(struct.unpack('<Q', m.u.mem_read(p + 0x20, 8))[0]), paramsHex=bytes(m.u.mem_read(params, 240)).hex())
                assert r['resourceTokenHex'] == resource.hex() and r['sourceHandle'] == hex(source_ref) and (r['targetHandle'] == hex(target_ref))
                parameters = bytes(m.u.mem_read(params, 240))
                r['property6Tuple'] = list(struct.unpack_from('<3i', parameters, 100))
                r['property7Tuple'] = list(struct.unpack_from('<3i', parameters, 112))
                r['property14'] = bool(parameters[233])
                assert r['property6Tuple'] == r['property7Tuple'] == [0, 1500, 0] and r['property14']
            calls.append(r)
        v.stub(0x4baafc0, request)
        v.reg(UC_ARM64_REG_X0, event)
        v.reg(UC_ARM64_REG_X1, frame_ref)
        v.start(0x2afce18)
        v.reg(UC_ARM64_REG_X0, event)
        v.reg(UC_ARM64_REG_X1, frame_ref)
        v.start(0x2afd914)
        actual_id = v.read(event + 0x38)
        assert actual_id == (123 if registration_gate else eventid)
        assert len([c for c in calls if c['kind'] == 'presentation request']) == (2 if actual_id else 0)
        return dict(eventIdInput=eventid, registrationGate=registration_gate, eventIdAfter=actual_id, calls=calls, limits='Resource StringId token supplied opaque16bytes; original resource text hashing/allocation not executed. Parent context lookup returns missing, excluding extra feedback/report branch.')
    def pool_fixture(new, gate=True, initial_id=0):
        v = VM()
        event, out, manager, pool = (0x200000, 0x201000, 0x202000, 0x203000)
        calls = []
        for a, n in [(0x39f5400, 196), (0x39b4d0c, 208), (0x3a74950, 28), (0x1f6beec, 48), (0x2afd978, 148), (0x2a33814, 164), (0x451b508, 100), (0x2afcd88, 12), (0x2afcd20, 104), (0x2a33acc, 12), (0x2a33aa0, 44), (0x2a33a94, 12), (0x2a33a90, 4), (0x2afcd94, 60)]:
            v.code(a, n)
        for s, t in [(0x4b6e8c8, 0x39f5400), (0x4b6bdd8, 0x39b4d0c), (0x49e6180, 0x3a74960), (0x4b78ee0, 0x3a74950), (0x4a04ec0, 0x2afd978), (0x4bfc538, 0x451b508), (0x4bfc548, 0x451b514), (0x470cd50 + 0x40, 0x2afcd88), (0x4ab59b8, 0x2afcd20), (0x470cd50 + 0x28, 0x2a33acc), (0x4aaca68, 0x2a33aa0), (0x470cd50 + 0xa8, 0x2a33a94), (0x4aaca58, 0x2a33a90), (0x470cd50 + 0x48, 0x2afcdc4), (0x4ab59c8, 0x2afcd94)]:
            v.slot(s, t)
        v.q(0x49e6188, 0)
        v.q(event, 0x470cd50)
        v.w(event + 0x38, initial_id)
        v.q(0x49b0378, 0x204000)
        v.q(0x204000, 0x205000)
        v.q(0x205000, 0x206000)

        def direct(a, fn):
            v.ensure(a, 4)
            v.u.mem_write(a, bytes.fromhex('c0035fd6'))
            v.stubs[a] = (hex(a), fn)
        direct(0x1f6be8c, lambda m: None)

        def memset(m):
            dst = m.u.reg_read(UC_ARM64_REG_X0)
            n = m.u.reg_read(UC_ARM64_REG_X2)
            assert dst == event and n == 64
            m.u.mem_write(dst, bytes(n))
            calls.append('NEW memset')
        direct(0x4546930, memset)
        v.stub(0x4b6bc30, lambda m: m.reg(UC_ARM64_REG_X0, manager))
        v.stub(0x4ab59a0, lambda m: m.reg(UC_ARM64_REG_X0, pool))

        def acquire(m):
            p = m.u.reg_read(UC_ARM64_REG_X3)
            m.q(p, event)
            m.w(p + 0x8, 17)
            m.u.mem_write(p + 0xc, bytes([new]))
            calls.append('pool acquire')
        v.stub(0x4b6bea0, acquire)
        v.stub(0x4b6bc40, lambda m: m.reg(UC_ARM64_REG_W0, int(gate)))

        def register(m):
            assert m.u.reg_read(UC_ARM64_REG_X1) == event + 0x38 and m.u.reg_read(UC_ARM64_REG_X3) == event
            assert m.read(event + 0xc) == 17
            m.w(event + 0x38, 123)
            calls.append('virtual40 registration')
        v.stub(0x4baafa0, lambda m: calls.append('virtual48 owner link'))
        v.stub(0x4baaf90, register)
        v.stub(0x4bfc508, lambda m: calls.append('base null reset'))

        def assign(m):
            m.q(m.u.reg_read(UC_ARM64_REG_X0), m.u.reg_read(UC_ARM64_REG_X1))
        v.stub(0x4a58680, assign)
        v.reg(UC_ARM64_REG_X0, 0)
        v.reg(UC_ARM64_REG_X8, out)
        v.start(0x39f5400)
        ident = v.read(event + 0x38)
        assert ident == (123 if new and gate else 0 if new else initial_id)
        assert calls.count('virtual40 registration') == int(new and gate)
        return dict(newAllocation=new, registrationGate=gate, initialId=initial_id, idAfter=ident, factoryOutputActor=hex(struct.unpack('<Q', v.u.mem_read(out, 8))[0]), calls=calls)
    descriptors = []
    for name, address, expected in [('AGETemplate::MoveBeamDuration', 0x7373db9790, (280, 42, 0x7403951340)), ('AGE::MoveBeamDuration', 0x7373ca69d0, (64, 1, 0x73838651a0))]:
        path = REF / 'android-runtime' / f'movement-native-class-name-page-{hex(address & ~65535)}.bin'
        b = path.read_bytes()
        receipt = json.loads(Path(str(path) + '.json').read_bytes())
        assert sha(b) == receipt['sha256']
        o = address & 65535
        size = struct.unpack_from('<Q', b, o + 0x28)[0]
        count = struct.unpack_from('<I', b, o + 0xcc)[0]
        members = struct.unpack_from('<Q', b, o + 0xb0)[0] & 0xffffffffffffff
        assert (size, count, members) == expected
        descriptors.append(dict(name=name, address=hex(address), size=size, memberCount=count, members=hex(members), bytesHex=b[o:o + 0x180].hex(), pagePath=str(path), pageSha256=sha(b), receipt=receipt))
    programPath = ROOT / 'public/reference/native-equipment/sparkforged-program.json'
    program = json.loads(programPath.read_bytes())
    child = next((p for p in program['programs'] if p['key'] == '7790c8cdc504625d'))
    original = REF / 'volume-0/7790c8cdc504625d.bin'
    assert sha(original.read_bytes()) == child['sha256']
    selected = next((t for t in child['tracks'] if t['eventClass'] == 'AGE::MoveBeamDuration'))
    assert data(0x102db10, 16) == bytes.fromhex('ffffffffffffffffffffffff05000000')
    assert [(p['index'], p['rawHex']) for p in selected['events'][0]['properties']] == [(0, '0000000000'), (1, '0001000000'), (4, '00490000007072656661625f736b696c6c5f656666656374732f746f6e67796f6e675f656666656374732f746f6e67796f6e675f687572742f7a6875616e676265695f7368616e6469616e5f3031'), (6, '0000000000dc05000000000000'), (7, '0000000000dc05000000000000'), (14, '0001')]
    result = dict(descriptors=descriptors, selectedSource=dict(logicalPath=child['logicalPath'], key=child['key'], sha256=child['sha256'], originalPath=str(original), track=selected), propertyIndexOffsets={0: 0xb0, 1: 0xb4, 4: 0x80, 6: 0x58, 7: 0x64, 14: 0x107}, nativeImage=manifest, constructor=constructor(), requestControls=[phase(0), phase(123), phase(0, False), phase(0, True)], code=[dict(name=n, rva=hex(a), length=l, sha256=sha(data(a, l)), bytesHex=data(a, l).hex(), assembly=dis(a, l)) for n, a, l in [('registration id producer', 0x2afcd20, 104), ('registration thunk', 0x2afcd88, 12), ('template factory', 0x288fb74, 48), ('whole template constructor', 0x288fbb8, 304), ('event factory', 0x39f5400, 196), ('event placement callback', 0x3a74950, 28), ('event constructor', 0x2afd978, 148), ('whole Enter', 0x2afce18, 2776), ('whole Leave', 0x2afd914, 88), ('Process delegates base', 0x2afd8fc, 24)]], relocations=[dict(slot=hex(s), target=hex(rel[s])) for s in [0x4ab59b8, 0x4b6bc40, 0x4baaf90, 0x4a9aa70, 0x49fed80, 0x4b6e8c8, 0x49e6180, 0x4b78ee0, 0x4a04ec0, 0x4ab59f8, 0x4ab5a08, 0x4ab5a18, 0x4baafc0]], limits=['Reflection member arrays absent in retained receipt coverage; native field names/types remain unbound although original property-index→native-offset accesses are recorded.', 'Synthetic structs/native endpoints record requests. No beam service, render, resource load, correction or audio implementation/visual parity claimed.'])
    result['ranges'] = [dict(name=c['name'], rva=c['rva'], length=c['length'], sha256=c['sha256']) for c in result['code']]
    result['registration'] = dict(vtable='0x470cd50', virtualOffset='0x40', thunkRva='0x2afcd88', wholeProducerRva='0x2afcd20', gateSlot='0x4b6bc40', registrationEndpointSlot='0x4baaf90', registrationEndpointRva=hex(rel[0x4baaf90]), idDestination='event+0x38', qualification='Whole producer executes with pool/gate and ID-allocation endpoints supplied. Actual virtual40 caller and native service acceptance remain unjoined; prepared123 alone is not evidence of ordinary registration.')
    result['selectedIndexOffsetJoins'] = [dict(index=i, offset=hex(o), evidenceMode='Original reference-reader branch index and literal-field pointer arithmetic; member names unavailable', typedNameAuthenticated=False) for i, o in result['propertyIndexOffsets'].items()]
    result['endpoints'] = dict(presentationQueue=dict(slotRva='0x4baafc0', targetRva=hex(rel[0x4baafc0]), contract='Record request only: Enter mode2 and Leave mode1 with same event38 ID. No beam-service execution/render admission.'), actionActorGetter='Prepared0/1 handles; native scene role supply qualified separately.', resource='Opaque16-byte StringId token stands for selected source resource text; StringId construction not executed.', basePhases='Base Enter/Leave record only.', optionalFeedback='Parent Action context lookup absent; source-feedback branch skipped.')
    result['limits'].extend(['Descriptor42/1 member pointer arrays are not retained in receipt coverage; exact property names/types require those bytes or an independently authenticated static registration mapping.', 'Template literal102DB10 uses exact retained ELF bytes only; initialized current runtime quad was not read.', 'Presentation registration true/false and assigned123 are explicit endpoint controls. Whole producer-to-Enter/Leave is conditional on its caller/service admission.'])
    result['poolCallerFixtures'] = [pool_fixture(True), pool_fixture(True, False), pool_fixture(False, True, 123)]
    caller_ranges = [('whole generic pool',0x39b4d0c,0xd0),('generic NEW virtual40 caller',0x451b508,12),('whole pool reset dispatcher',0x451b514,0x58),('placement dispatch',0x1f6beec,0x30),('base event constructor',0x2a33814,0xa4),('base event reset',0x2a33aa0,0x2c),('Beam post-reset owner link',0x2afcd94,0x3c)]
    result['code'].extend([dict(name=name,rva=hex(a),length=n,sha256=sha(data(a,n)),bytesHex=data(a,n).hex(),assembly=dis(a,n))for name,a,n in caller_ranges])
    result['ranges'] = [dict(name=c['name'],rva=c['rva'],length=c['length'],sha256=c['sha256'])for c in result['code']]
    result['registration']['qualification'] = 'Original selected factory39F5400→whole genericpool39B4D0C NEW branch invokes4BFC538→451B508→concrete virtual40. This precedes NULL-owner reset and factory return, hence precedes runtime track setup/Enter. Reuse skips virtual40 and preserves previously registered38. Pool NEW/reuse decision, global presentation gate and service ID assignment are explicit endpoint inputs.'
    result['registration']['callerRva'] = '0x39b4d80'
    result['registration']['callerSlotRva'] = '0x4bfc538'
    result['registration']['callerThunkRva'] = '0x451b508'
    result['relocations'].extend([dict(slot=hex(a),target=hex(rel[a]))for a in[0x4b6bdd8,0x4bfc538,0x4bfc548,0x4aaca68,0x4aaca58,0x4ab59c8]])
    result['limits'] = [x for x in result['limits']if 'Actual virtual40 caller'not in x and 'caller/service admission'not in x]
    result['limits'].append('Whole selected factory, generic NEW/reuse dispatch, actual Beam constructor, concrete registration producer and NULL-owner reset dispatch execute. Pool allocation decision, constructor hook/base reference reset, presentation gate/ID service and owner-link endpoints remain supplied; no rendered beam admission.')
    return result
