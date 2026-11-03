"""Offline original-ARM fixtures for Sparkforged's function28/mark path.

Importing this module performs no generator writes. ``run_fixtures`` reads
retained inputs and returns JSON-compatible evidence without writing files or
contacting a device. Mark insertion and action-spawn endpoints record requests.
"""
from pathlib import Path
import hashlib
import json
import struct

from unicorn import UC_HOOK_CODE
from unicorn.arm64_const import (
    UC_ARM64_REG_W0, UC_ARM64_REG_W2, UC_ARM64_REG_W3, UC_ARM64_REG_W4,
    UC_ARM64_REG_W6, UC_ARM64_REG_X0, UC_ARM64_REG_X1, UC_ARM64_REG_X2,
    UC_ARM64_REG_X5, UC_ARM64_REG_X7, UC_ARM64_REG_X20,
)

from build_native_critical_hit import VM, data, manifest, rel

ROOT = Path(__file__).resolve().parents[2]
REF = ROOT.parent / 'hok-reference'


def _sha(raw):
    return hashlib.sha256(raw).hexdigest()


def _row(key, wanted, stride, expected_sha):
    path = REF / 'volume-0' / (key + '.bin')
    raw = path.read_bytes()
    assert _sha(raw) == expected_sha
    actual_stride, count = struct.unpack_from('<II', raw, 20)
    assert actual_stride == stride
    matches = [index for index in range(count)
               if struct.unpack_from('<i', raw, 152 + index * stride)[0] == wanted]
    assert len(matches) == 1
    index = matches[0]
    offset = 152 + index * stride
    row = raw[offset:offset + stride]
    return raw, row, dict(tableKey=key, tableSha256=expected_sha, rowIndex=index,
                          byteOffset=offset, rowSha256=_sha(row), bytesHex=row.hex())


def _capture(directory, name, address, length, expected_sha):
    path = directory / (name + '.bin')
    raw = path.read_bytes()
    receipt = json.loads(path.with_suffix('.bin.json').read_bytes())
    assert receipt['pid'] == 4036 and receipt['serial'] == 'emulator-5590'
    assert receipt['package'] == 'com.levelinfinite.sgameGlobal.midaspay'
    assert receipt['address'] == hex(address) and receipt['length'] == length
    assert len(raw) == length and _sha(raw) == receipt['sha256'] == expected_sha
    return raw, dict(path=str(path), receipt=receipt, bytesHex=raw.hex())


def _dispatch_fixture(combine, jump, phase=0, valid_recipient=True):
    v = VM()
    ctx, actor, component, units, mark_unit, buff, cfg, empty = range(0x200000, 0x208000, 0x1000)
    for address, length in [(0x3716698, 0x5fc), (0x40ce240, 0xa0), (0x2eaccdc, 0x100)]:
        v.code(address, length)
    v.ensure(0x10fa9ab, len(jump))
    v.u.mem_write(0x10fa9ab, jump)

    def handle(address, obj, generation=7):
        v.q(address, obj); v.w(address + 8, generation)
        v.w(obj + 0xc, generation); v.w(obj + 8, 100)

    handle(ctx, actor); handle(ctx + 0x18, actor)
    if not valid_recipient:
        v.w(ctx + 8, 8)
    v.w(ctx + 0x110, phase)
    handle(ctx + 0x168, buff, 9); v.q(buff + 0xb0, cfg)
    v.u.mem_write(cfg, combine)
    parameters = struct.unpack_from('<19i', combine, 0xc0)
    for index, parameter in enumerate(parameters):
        v.w(ctx + 0x68 + index * 4, parameter)
    v.q(actor + 0x200, component); v.w(component + 0x44, 7)
    v.q(component + 0x28, units); handle(units + 0x90, mark_unit, 11)
    v.q(0x49b0460, empty); v.q(0x4a6b770, empty)
    v.stub(0x4a4ea60, lambda machine: None)  # Nonmutating debug/hotfix observer.
    v.slot(0x4bda330, 0x40ce240); v.slot(0x4addec8, 0x2eaccdc)
    requests, payloads, branches = [], [], []

    def insert(machine):
        source_handle = machine.u.reg_read(UC_ARM64_REG_X1)
        requests.append(dict(
            logicUnit=hex(machine.u.reg_read(UC_ARM64_REG_X0)),
            sourceActor=hex(struct.unpack('<Q', machine.u.mem_read(source_handle, 8))[0]),
            markId=machine.u.reg_read(UC_ARM64_REG_W2),
            row74=machine.u.reg_read(UC_ARM64_REG_W3),
            row75=machine.u.reg_read(UC_ARM64_REG_W4),
            useContextRef=hex(machine.u.reg_read(UC_ARM64_REG_X5)),
            groupByCamp=machine.u.reg_read(UC_ARM64_REG_W6),
            sourceBuffRef=hex(machine.u.reg_read(UC_ARM64_REG_X7)),
        ))
        machine.reg(UC_ARM64_REG_W0, 0)

    assert rel[0x4ab7650] == 0x2b1f114
    v.stub(0x4ab7650, insert)

    def inspect(uc, address, size, unused):
        if address == 0x40ce2d4:
            payload = uc.reg_read(UC_ARM64_REG_X20)
            payloads.append(dict(markId=v.read(payload), operation=v.read(payload + 4),
                                 groupByCamp=bool(uc.mem_read(payload + 8, 1)[0]),
                                 param3=v.read(payload + 12), param4=v.read(payload + 16)))
        if address in [0x3716914, 0x3716960, 0x37169a0, 0x37169dc]:
            branches.append(hex(address))

    v.u.hook_add(UC_HOOK_CODE, inspect)
    v.reg(UC_ARM64_REG_X0, ctx)
    returned = v.start(0x3716698)
    return dict(phase=phase, validRecipient=valid_recipient, parameters=list(parameters),
                returned=returned, payloads=payloads, branches=branches, insertionRequests=requests)


MARK_REGIONS = [
    ('whole auto AddLayer', 0x2ebb180, 0xf0),
    ('add implementation', 0x2eba8a8, 0x5c),
    ('whole SetLayer', 0x2eba29c, 0x128),
    ('whole TriggerExec', 0x2ebb0d4, 0xac),
    ('cost subtractor', 0x2eba904, 0x48),
]


def _mark_fixture(mark, initial=1, adds=5, immune=0, add_immune=0, cooldown=0):
    v = VM()
    owner, cfg, origin, context = range(0x200000, 0x204000, 0x1000)
    v.u.mem_write(cfg, mark); v.q(owner + 0xd8, cfg)
    for offset, value in [(0x78, initial), (0x7c, immune), (0x8c, add_immune), (0x88, cooldown)]:
        v.w(owner + offset, value)
    for _, address, length in MARK_REGIONS:
        v.code(address, length)
    for slot in [0x4a4e9c0, 0x4a4e9c8]:
        v.stub(slot, lambda machine: None)
    for slot, target in [(0x4ade688, 0x2eba8a8), (0x4ade638, 0x2eba29c),
                         (0x4ade698, 0x2eba904), (0x4ade6e8, 0x2ebb0d4)]:
        v.slot(slot, target)
    # SetLayer has already stored the requested layer before this presentation
    # predicate. This endpoint skips optional presentation work only.
    v.stub(0x4ade5e8, lambda machine: machine.reg(UC_ARM64_REG_W0, 0))
    requests = []

    def spawn(machine):
        requests.append(dict(owner=hex(machine.u.reg_read(UC_ARM64_REG_X0)),
                             origin=hex(machine.u.reg_read(UC_ARM64_REG_X1)),
                             context=hex(machine.u.reg_read(UC_ARM64_REG_X2)),
                             layerWord=machine.u.reg_read(UC_ARM64_REG_W3)))

    v.stub(0x4ade6c8, spawn)
    steps = []
    for _ in range(adds):
        before = len(requests)
        for register, value in [(UC_ARM64_REG_X0, owner), (UC_ARM64_REG_X1, origin),
                                (UC_ARM64_REG_X2, context)]:
            v.reg(register, value)
        v.start(0x2ebb180)
        steps.append(dict(layer=v.read(owner + 0x78), newRequests=len(requests) - before))
    return dict(initialLayers=initial, immune=immune, addImmune=add_immune,
                cooldown=cooldown, steps=steps, spawnRequests=requests)


def run_fixtures(capture_dir: Path) -> dict:
    """Return authenticated dispatch, source rows, mark cases and code windows."""
    capture_dir = Path(capture_dir)
    jump_sha = '2f2e66ff0732cbc1cd95335bda61e753ffde29432d7a82478a8076f739b0dcf4'
    jump, begin = _capture(capture_dir, 'addmark-mode-jump', 0x727eeb39ab, 4, jump_sha)
    end_jump, end = _capture(capture_dir, 'addmark-mode-jump-end', 0x727eeb39ab, 4, jump_sha)
    assert jump == end_jump == bytes.fromhex('00231332')
    handler, current_handler = _capture(
        capture_dir, 'addmark-whole-handler', 0x72814cf698, 0x5fc,
        '593038103862200891f0fdafc671b67b64121893f482f4715b8379584e58ebe6')
    assert handler == data(0x3716698, 0x5fc)

    _, combine, combine_source = _row(
        'd87f9dff4a929959', 911354, 1048,
        '7c9d730f7404faa8c88a44f9f92863c576bf3883c4d5ed06485c1950091c3052')
    assert struct.unpack_from('<h', combine, 0xb8)[0] == 28
    parameters = list(struct.unpack_from('<19i', combine, 0xc0))
    growth = list(struct.unpack_from('<19i', combine, 0x10c))
    extra = list(struct.unpack_from('<4i', combine, 0x158))
    assert parameters == [911350] + [0] * 18 and not any(growth + extra)
    combine_source.update(combineId=911354, functionType=28, parameters=parameters,
                          growth=growth, extra=extra, row74=combine[0x74], row75=combine[0x75])
    table, mark, mark_source = _row(
        '92dd064680cbbc7a', 911350, 272,
        'f470a6779de149ed335d6be2e3f243e3b57bfc15a6a5154308695ba9672e8a66')
    sid = struct.unpack_from('<Q', mark, 0x18)[0]
    string_offset = ((sid >> 40) & 0xffffff) * 4
    assert 152 + 176 * 272 <= string_offset < len(table) - 8
    action = table[string_offset + 8:table.index(0, string_offset + 8)].decode()
    assert action == 'Prefab_Gear/Attack/1135P2'
    mark_source.update(markId=911350, action=action, rawStringIdHex=hex(sid),
                       dictionaryByteOffset=string_offset, fields=dict(
        layerEffect=mark[0x20], autoTrigger=mark[0x21],
        maxLayer=struct.unpack_from('<i', mark, 0x24)[0],
        onlyTriggerLayer=struct.unpack_from('<i', mark, 0x28)[0],
        costLayer=struct.unpack_from('<i', mark, 0x2c)[0],
        triggerLayer=struct.unpack_from('<i', mark, 0x30)[0],
        immuneTime=struct.unpack_from('<i', mark, 0x34)[0],
        lastMaxTime=struct.unpack_from('<i', mark, 0x38)[0],
        cooldown=struct.unpack_from('<i', mark, 0x3c)[0],
        addImmune=struct.unpack_from('<i', mark, 0x40)[0], ageImmediate=mark[0x108]))

    dispatch = [_dispatch_fixture(combine, jump)]
    ordinary = dispatch[0]
    assert ordinary['branches'] == ['0x3716914']
    assert ordinary['payloads'] == [dict(markId=911350, operation=0, groupByCamp=False, param3=0, param4=0)]
    assert ordinary['insertionRequests'] == [dict(
        logicUnit='0x204000', sourceActor='0x201000', markId=911350,
        row74=combine[0x74], row75=combine[0x75], useContextRef='0x200030',
        groupByCamp=0, sourceBuffRef='0x200168')]
    dispatch += [_dispatch_fixture(combine, jump, phase=phase) for phase in [1, 2]]
    dispatch += [_dispatch_fixture(combine, jump, valid_recipient=False)]
    assert all(not case['insertionRequests'] and not case['payloads'] for case in dispatch[1:])

    marks = [_mark_fixture(mark), _mark_fixture(mark, initial=0, adds=3),
             _mark_fixture(mark, initial=2, adds=1, immune=1),
             _mark_fixture(mark, initial=2, adds=1, add_immune=1),
             _mark_fixture(mark, initial=2, adds=1, cooldown=1)]
    assert marks[0]['steps'] == [dict(layer=2, newRequests=0), dict(layer=1, newRequests=1),
                                 dict(layer=2, newRequests=0), dict(layer=1, newRequests=1),
                                 dict(layer=2, newRequests=0)]
    assert marks[1]['steps'] == [dict(layer=1, newRequests=0), dict(layer=2, newRequests=0), dict(layer=1, newRequests=1)]
    assert marks[2]['steps'] == [dict(layer=3, newRequests=0)]
    assert all(case['steps'] == [dict(layer=2, newRequests=0)] for case in marks[3:])
    assert all(request['layerWord'] == 0 for case in marks for request in case['spawnRequests'])

    regions = [('whole ADDMARK28 handler', 0x3716698, 0x5fc),
               ('whole five-parameter payload', 0x40ce240, 0xa0),
               ('ordinary non-growth parameter reader', 0x2eaccdc, 0x100)] + MARK_REGIONS
    code = [dict(name=name, rva=hex(address), length=length,
                 sha256=_sha(data(address, length)), bytesHex=data(address, length).hex())
            for name, address, length in regions]
    slots = [0x4b3bec8, 0x4bda330, 0x4addec8, 0x4ab7650,
             0x4ade688, 0x4ade638, 0x4ade698, 0x4ade6e8, 0x4ade6c8]
    return dict(
        authority='Original function28/payload/parameter and mark workers, offline ARM64 with retained source rows and authenticated initialized dispatch bytes.',
        nativeImage=manifest, selectedSource=dict(combine=combine_source, mark=mark_source),
        captureInputs=[begin, end, current_handler],
        jump=dict(rva='0x10fa9ab', bytesHex=jump.hex(), targets=[hex(0x3716914 + value * 4) for value in jump]),
        dispatchFixtures=dispatch, markFixtures=marks, code=code,
        relocations=[dict(slotRva=hex(slot), targetRva=hex(rel[slot])) for slot in slots],
        fixtureContract=dict(
            actual=['Whole3716698 including normal cleanup, actual40CE240 and2EACCDC w2=0; raw911354 parameters are copied into prepared SSF state.',
                    'Whole2EBB180,2EBA8A8,2EBA29C,2EBB0D4 and2EBA904 execute against complete source mark911350 bytes.'],
            endpoints=['4AB7650 insertion records requests only; no native mark-map lookup, creation or allocation executes.',
                       '4ADE6C8 spawn records requests only; no P2 Action construction or HitTrigger executes.',
                       'Valid ordinary self/source actor, logic-unit6 and Buff handles are prepared; proxy remapping and dynamic overrides excluded.',
                       'Debug observers are nonmutating; optional SetLayer presentation predicate returnsfalse after the actual layer store.'],
            targetCalls=0),
        limits=['Fresh before/end bytes authenticate the selected PID/revision; repeated equality is not an atomic capture.',
                'Existing mark layer1 is independently source-proved initialization, supplied here without mark-map construction; zero-layer case is an existing cleared mark.',
                'These are accepted AddLayer requests, not proof of attack counting, gameplay cadence, marker interleaving or same-pass manager insertion.',
                'No device access, native app launch, target function invocation or output writes.'])
