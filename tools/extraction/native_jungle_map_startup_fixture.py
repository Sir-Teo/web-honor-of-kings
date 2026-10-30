"""Offline whole MapStartUp with explicit nonreentrant callback/container providers.

This executes retained ARM64, never the native process. C8 calls record requests;
their bodies and the source vectors' historical construction remain external.
"""
import struct
from unicorn import Uc, UcError, UC_ARCH_ARM64, UC_MODE_ARM, UC_HOOK_CODE
from unicorn.arm64_const import *
from build_native_hou_yi_s2_slow import data

START, LENGTH = 0x3d68cd0, 0xb80
CHANCE, CHANCE_LENGTH = 0x36b8018, 0x60
VECTOR_OFFSETS = [0x120, 0x240, 0x300, 0x140, 0x160, 0x2a0, 0x1a0, 0x1c0]

def fixture(vectors, battle_started=True, rolls=()):
    if any(k not in VECTOR_OFFSETS for k in vectors) or vectors.get(0x1a0):
        raise ValueError('Unadmitted Map vector phase')
    ids = [row['id'] for rows in vectors.values() for row in rows]
    if len(ids) != len(set(ids)):
        raise ValueError('Prepared object identities must be unique across vectors')
    u = Uc(UC_ARCH_ARM64, UC_MODE_ARM)
    for a, n in [(0x3d68000, 0x2000), (0x36b8000, 4096), (0x4900000, 0x300000),
                 (0x10000000, 0x200000), (0x11000000, 0x2000), (0x8000000, 0x10000)]:
        u.mem_map(a, n)
    u.mem_write(START, data(START, LENGTH))
    u.mem_write(CHANCE, data(CHANCE, CHANCE_LENGTH))
    q = lambda a, v: u.mem_write(a, struct.pack('<Q', v))
    w = lambda a, v: u.mem_write(a, struct.pack('<I', v & 0xffffffff))
    r = lambda a: struct.unpack('<I', u.mem_read(a, 4))[0]
    rq = lambda a: struct.unpack('<Q', u.mem_read(a, 8))[0]
    obj, root, battle, config = 0x10000000, 0x10001000, 0x10002000, 0x10003000
    root_wrapper = 0x10004000
    # Both source globals denote the same prepared root wrapper.
    for a, v in [(0x49afff0, 0x4b83a58), (0x4b83a58, root_wrapper), (root_wrapper, root),
                 (root + 0x358, config), (root + 0x3b8, battle)]:
        q(a, v)
    u.mem_write(battle + 0x38a, bytes([int(battle_started)]))
    prior_reset_fields = [987, 654]
    w(config + 0x438, prior_reset_fields[0])
    w(config + 0x43c, prior_reset_fields[1])
    events, rng, calls = [], [], []
    roll_iter = iter(rolls)
    stubs, callback_ids = {}, {}

    def stub(name, slot=None):
        a = 0x11000000 + len(stubs) * 4
        stubs[a] = name
        u.mem_write(a, bytes.fromhex('c0035fd6'))
        if slot is not None:
            q(slot, a)
        return a

    noop = stub('delegate-noop')
    delegate_vt = 0x10006000
    q(delegate_vt, noop)
    q(delegate_vt + 0x28, noop)
    for slot, name in [(0x4a4e9c8, 'debug'), (0x4a25840, 'delegate-init'),
                       (0x4bb0728, 'observer-init'), (0x4a7c120, 'empty-vector-clear'),
                       (0x4ac8d20, 'deferred-remove-append'), (0x4ac8c90, 'deferred-remove'),
                       (0x4a4b918, 'object-observer'), (0x4ac8cd0, 'temporary-vector-clear'),
                       (0x4b6be30, 'temporary-storage-release'), (0x4bf16f8, 'assertion'),
                       (0x4bb06e8, 'post-group-setup'), (0x4b374b8, 'mode-predicate'),
                       (0x4a58680, 'handle-init'), (0x4b65750, 'final-observer'),
                       (0x4bfc430, 'rng')]:
        stub(name, slot)
    q(0x4b38540, CHANCE)
    temporary, temporary_count = 0x10007000, [0]
    object_by_id = {}
    next_object = 0x10010000
    next_vector = 0x10100000
    for offset in VECTOR_OFFSETS:
        rows = vectors.get(offset, [])
        ptr = next_vector
        next_vector += 0x1000
        q(obj + offset, ptr)
        w(obj + offset + 0x18, len(rows))
        w(obj + offset + 0x1c, len(rows))
        for index, row in enumerate(rows):
            entry = ptr + index * 24
            if row.get('null'):
                continue
            actor = next_object
            next_object += 0x1000
            vt = actor + 0x800
            q(actor, vt)
            w(actor + 8, 8)
            w(actor + 12, row.get('generation', 7))
            w(actor + 0x230, row.get('probability', 0))
            q(entry, actor)
            w(entry + 8, row.get('handleGeneration', 7))
            name = row['id']
            object_by_id[name] = actor
            callback = stub('C8')
            callback_ids[callback] = (offset, name)
            q(vt + 0xc8, callback)

    def hook(c, pc, _, __):
        if pc not in stubs:
            return
        name = stubs[pc]
        x0, x1 = c.reg_read(UC_ARM64_REG_X0), c.reg_read(UC_ARM64_REG_X1)
        calls.append(name)
        if name == 'C8':
            offset, identity = callback_ids[pc]
            events.append(dict(kind='startup-request', vectorOffset=hex(offset), identity=identity))
        elif name == 'rng':
            roll = next(roll_iter)
            rng.append(dict(rangeArgument=c.reg_read(UC_ARM64_REG_W0), suppliedInt32=roll,
                            comparedUnsigned16=roll & 0xffff))
            c.reg_write(UC_ARM64_REG_W0, roll & 0xffffffff)
        elif name == 'delegate-init':
            q(x0, delegate_vt)
        elif name == 'deferred-remove-append':
            index = temporary_count[0]
            u.mem_write(temporary + index * 24, bytes(u.mem_read(x1, 24)))
            temporary_count[0] += 1
            q(x0, temporary)
            w(x0 + 0x1c, temporary_count[0])
            w(x0 + 0x18, max(8, temporary_count[0]))
        elif name == 'deferred-remove':
            actor = rq(x1)
            identity = next(k for k, v in object_by_id.items() if v == actor)
            events.append(dict(kind='deferred-remove-request', vectorOffset='0x140', identity=identity))
        elif name in ['mode-predicate', 'handle-init']:
            c.reg_write(UC_ARM64_REG_X0, 0)
        elif name == 'assertion':
            raise AssertionError('Unexpected assertion path: source fixture requires valid 1a0 entries')

    u.hook_add(UC_HOOK_CODE, hook)
    u.reg_write(UC_ARM64_REG_SP, 0x800ff00)
    u.reg_write(UC_ARM64_REG_X0, obj)
    u.reg_write(UC_ARM64_REG_X30, 0x11001ff0)
    try:
        u.emu_start(START, 0x11001ff0, count=100000)
    except UcError as exc:
        raise RuntimeError(dict(pc=hex(u.reg_read(UC_ARM64_REG_PC)),
                                x0=hex(u.reg_read(UC_ARM64_REG_X0)),
                                x8=hex(u.reg_read(UC_ARM64_REG_X8)), calls=calls[-6:])) from exc
    assert u.reg_read(UC_ARM64_REG_PC) == 0x11001ff0
    assert next(roll_iter, None) is None
    return dict(vectors={hex(k): v for k, v in vectors.items()}, battleStarted=battle_started,
                suppliedRolls=list(rolls), requests=events, rng=rng, externalCalls=calls,
                mapStarted380=bool(u.mem_read(obj + 0x380, 1)[0]),
                priorResetFields=prior_reset_fields,
                resetFields=[r(config + 0x438), r(config + 0x43c)])

if __name__ == '__main__':
    import json
    print(json.dumps(fixture({0x140: [dict(id='a'), dict(id='b', probability=50)]}, rolls=[51]), indent=2))
