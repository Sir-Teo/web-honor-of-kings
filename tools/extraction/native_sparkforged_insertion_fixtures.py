"""Original mark insertion/initialization/expiry with explicit storage endpoints.

Offline only; importing performs no output writes or device operations.
"""
import struct

from native_sparkforged_mark_fixtures import VM, data, rel, MARK_REGIONS, _row, _sha
from unicorn.arm64_const import (
    UC_ARM64_REG_W0, UC_ARM64_REG_W1, UC_ARM64_REG_W2, UC_ARM64_REG_W3,
    UC_ARM64_REG_W4, UC_ARM64_REG_W6, UC_ARM64_REG_X0, UC_ARM64_REG_X1,
    UC_ARM64_REG_X3, UC_ARM64_REG_X5, UC_ARM64_REG_X7, UC_ARM64_REG_X8,
)

REGIONS = [('whole ordinary mark insertion', 0x2b1f114, 0x600),
           ('whole mark initialization', 0x2eba3cc, 0x3e8),
           ('whole mark clock', 0x2eba7ec, 0xa0),
           ('positive countdown helper', 0x2eba88c, 0x1c)] + MARK_REGIONS
SLOTS = {0x4ade658: 0x2eba3cc, 0x4ade6f8: 0x2ebb180, 0x4ade688: 0x2eba8a8,
         0x4ade638: 0x2eba29c, 0x4ade698: 0x2eba904, 0x4ade6e8: 0x2ebb0d4,
         0x4ade678: 0x2eba88c}


def fixture(row, operations, valid_source=True, admitted=True, reaction=False):
    v = VM()
    (unit, source, source_ref, root, recipient, controller, source_context, mark,
     cfg, mark_context, entries, global_holder, global_root, event_root) = range(0x200000, 0x20e000, 0x1000)
    for _, address, length in REGIONS:
        v.code(address, length)

    def handle(address, obj):
        v.q(address, obj); v.w(address + 8, 7)
        v.w(obj + 0xc, 7); v.w(obj + 8, 20)

    handle(source_ref, source)
    if not valid_source:
        v.w(source_ref + 8, 8)
    v.w(source + 0x34, 101); v.w(source + 0x5c, 2)
    v.q(unit + 0x10, root); handle(root + 0x10, recipient)
    v.q(recipient + 0x158, controller)
    v.u.mem_write(cfg, row); v.w(mark + 0xc, 7); v.w(mark + 8, 20)
    v.q(0x49b0008, global_holder); v.q(global_holder, global_root)
    v.q(global_root + 0x30, 0x20e000)
    v.q(0x4b83a58, 0x20f000); v.q(0x20f000, event_root)
    v.q(event_root + 0x3e8, 0x210000)
    lookups, insertions, allocations, requests, notifications, steps = [], [], [], [], [], []
    table = {}
    read64 = lambda address: struct.unpack('<Q', v.u.mem_read(address, 8))[0]

    def direct(address, name, function):
        v.ensure(address, 4); v.u.mem_write(address, bytes.fromhex('c0035fd6'))
        v.stubs[address] = (name, function)

    def lookup(machine):
        key = read64(machine.u.reg_read(UC_ARM64_REG_X1))
        lookups.append(hex(key))
        machine.w(machine.u.reg_read(UC_ARM64_REG_X3), 0 if key in table else -1)
        machine.reg(UC_ARM64_REG_W0, int(key in table))

    def insert(machine):
        address = machine.u.reg_read(UC_ARM64_REG_X1)
        key = read64(address)
        raw = bytes(machine.u.mem_read(address, 32))
        machine.u.mem_write(entries, raw); machine.q(unit + 0x28, entries)
        machine.w(unit + 0x44, 1)
        table[key] = raw.hex(); insertions.append(hex(key))

    def allocate(machine):
        address = machine.u.reg_read(UC_ARM64_REG_X8)
        machine.q(address, mark); machine.w(address + 8, 7); machine.q(address + 16, 0)
        allocations.append(hex(mark))

    def config(machine):
        address = machine.u.reg_read(UC_ARM64_REG_X8)
        machine.u.mem_write(address, bytes(32)); machine.q(address, cfg)

    def context(machine):
        address = machine.u.reg_read(UC_ARM64_REG_X8)
        machine.u.mem_write(address, bytes(24))
        machine.q(address, mark_context); machine.w(address + 8, 7)
        machine.w(mark_context + 0xc, 7); machine.w(mark_context + 8, 20)

    for slot, target in SLOTS.items():
        v.slot(slot, target)
    for slot in [0x4a4e9c8, 0x4a4e9c0, 0x4ad0598, 0x4ae89c8]:
        v.stub(slot, lambda machine: None)
    v.stub(0x4ab7640, lambda machine: machine.reg(UC_ARM64_REG_W0, int(admitted)))
    v.stub(0x4b2b030, lambda machine: machine.reg(UC_ARM64_REG_W0, int(reaction)))
    v.stub(0x4a778c8, lookup); v.stub(0x4a77878, insert)
    v.stub(0x4b6dfb0, allocate); v.stub(0x4bd6018, config)
    v.stub(0x4b6c718, context)
    v.stub(0x4b6c2e8, lambda machine: machine.u.mem_write(machine.u.reg_read(UC_ARM64_REG_X8), bytes(24)))
    v.stub(0x4a51278, lambda machine: machine.reg(UC_ARM64_REG_X0, 0x1234))
    v.stub(0x4ade5e8, lambda machine: machine.reg(UC_ARM64_REG_W0, 0))
    v.stub(0x4ade6c8, lambda machine: requests.append(dict(layerWord=machine.u.reg_read(UC_ARM64_REG_W3))))
    v.stub(0x4b5ea10, lambda machine: notifications.append(dict(recipientRef=hex(machine.u.reg_read(UC_ARM64_REG_X1)))))
    direct(0x25030a4, 'temporary handle cleanup inert', lambda machine: None)
    direct(0x2f9142c, 'empty notification payload', lambda machine: machine.u.mem_write(machine.u.reg_read(UC_ARM64_REG_X0), bytes(48)))
    for operation in operations:
        if operation == 'insert':
            for register, value in [(UC_ARM64_REG_X0, unit), (UC_ARM64_REG_X1, source_ref),
                                    (UC_ARM64_REG_W2, 911350), (UC_ARM64_REG_W3, 0), (UC_ARM64_REG_W4, 0),
                                    (UC_ARM64_REG_X5, source_context), (UC_ARM64_REG_W6, 0), (UC_ARM64_REG_X7, 0)]:
                v.reg(register, value)
            v.start(0x2b1f114)
        else:
            assert allocations and isinstance(operation, int) and operation >= 0
            v.reg(UC_ARM64_REG_X0, mark); v.reg(UC_ARM64_REG_W1, operation)
            v.start(0x2eba7ec)
        steps.append(dict(operation=operation, layer=v.read(mark + 0x78), elapsed=v.read(mark + 0x80),
                          maximum=v.read(mark + 0x84), immediate=bool(v.u.mem_read(mark + 0x60, 1)[0]),
                          allocations=len(allocations), triggers=len(requests)))
    return dict(validSource=valid_source, insertionAdmitted=admitted, reactionRejects=reaction,
                sourceActorId=101, groupByCamp=False, steps=steps, lookups=lookups,
                mapInsertions=insertions, spawnRequests=requests, notifications=notifications)


def run_fixtures():
    _, row, source = _row('92dd064680cbbc7a', 911350, 272,
                         'f470a6779de149ed335d6be2e3f243e3b57bfc15a6a5154308695ba9672e8a66')
    cases = [fixture(row, ['insert'] * 6),
             fixture(row, ['insert', 2999, 1, 'insert', 'insert', 'insert']),
             fixture(row, ['insert', 2999, 'insert', 2999, 1]),
             fixture(row, ['insert'], valid_source=False),
             fixture(row, ['insert'], admitted=False),
             fixture(row, ['insert'], reaction=True)]
    assert [(s['layer'], s['triggers']) for s in cases[0]['steps']] == [(1, 0), (2, 0), (1, 1), (2, 1), (1, 2), (2, 2)]
    assert [s['layer'] for s in cases[1]['steps']] == [1, 1, 0, 1, 2, 1]
    assert [s['elapsed'] for s in cases[2]['steps']] == [0, 2999, 0, 2999, 3000]
    assert all(c['steps'][0]['allocations'] == 0 and not c['mapInsertions'] for c in cases[3:])
    assert all(len(c['mapInsertions']) == 1 for c in cases[:3])
    return dict(sourceMark=source, fixtures=cases,
                code=[dict(name=name, rva=hex(address), length=length, bytesHex=data(address, length).hex(),
                           sha256=_sha(data(address, length))) for name, address, length in REGIONS],
                relocations=[dict(slotRva=hex(slot), targetRva=hex(target)) for slot, target in SLOTS.items()],
                fixtureContract=dict(targetCalls=0,
                    actual=['Whole2B1F114 ordinary source-ID map route and normal cleanup.',
                            'Whole2EBA3CC initialization uses the exact selected row; actual SetLayer1, ageImmediate and lifetime assignment.',
                            'Whole2EBB180 AddLayer, TriggerExec/cost and whole2EBA7EC expiry clock with actual countdown helper.'],
                    endpoints=['Map lookup/insertion use a synthetic one-entry dictionary; original key formation and branch selection execute.',
                               'Factory returns prepared valid mark/context handles; base initialization and execution-context copy inert. No native allocator or mark-context class construction.',
                               'Table lookup returns the authenticated original row; action StringId resolver returns an inert token.',
                               'Insertion admission and reaction gates return explicit controls; source/candidate generation handles prepared.',
                               'Spawn/notification receivers record only; optional presentation returnsfalse, debug and temporary cleanup inert.']),
                limits=['SourceID101 and mark911350 form key0xDE7F600000065 in actor-owned ordinary map+28; group-by-camp route is not executed.',
                        'First insertion initializes layer1 and does not auto-trigger. This does not count actual attacks or prove when an insertion is requested.',
                        'Expiry sets layers0 and retains the synthetic map entry; later insertion reuses it and resets elapsed.',
                        'P2 action creation, global manager order, reentrant observers, native allocator/pooling and mark-map search algorithm remain excluded.'])
