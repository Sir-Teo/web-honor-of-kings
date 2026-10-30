"""Original whole StartUp plus the ctor-selected D8 state-notification body.

Offline only. Typed recording adapters delimit external observers/containers;
none of them substitutes a timer or requests actor creation.
"""
import struct
from unicorn import Uc, UC_ARCH_ARM64, UC_MODE_ARM, UC_HOOK_CODE
from unicorn.arm64_const import *
from build_native_hou_yi_s2_slow import data


def fixture(delay, display=2000, active=False, trigger=False, minimum=0, maximum=0, difficulty=1):
    u = Uc(UC_ARCH_ARM64, UC_MODE_ARM)
    for page in [0x36a5000, 0x36b7000, 0x36b8000, 0x49af000, 0x4a4e000,
                 0x4a58000, 0x4b30000, 0x4b37000, 0x4b38000, 0x4b65000,
                 0x4b6b000, 0x4bb0000, 0x4bc1000, 0x48be000,
                 *range(0x10000000, 0x1000b000, 4096), 0x11000000, 0x8000000]:
        u.mem_map(page, 4096)
    q = lambda a, v: u.mem_write(a, struct.pack('<Q', v))
    w = lambda a, v: u.mem_write(a, struct.pack('<i', v))
    byte = lambda a, v: u.mem_write(a, bytes([v]))
    r = lambda a: struct.unpack('<i', u.mem_read(a, 4))[0]
    for address, n in [(0x36b77d0, 0x134), (0x36b7904, 12), (0x36b8a74, 12),
                       (0x36b8498, 0x690), (0x36b80e0, 0x90), (0x36a53d0, 8),
                       (0x36b7fb0, 0x68), (0x36b7b5c, 0x64)]:
        u.mem_write(address, data(address, n))
    group = 0x10000000
    q(group, 0x48bedd8)
    q(0x48bedd8 + 0xc8, 0x36b7904)
    q(0x48bedd8 + 0xd8, 0x36b8a74)
    q(0x4b38470, 0x36b77d0)
    q(0x4b38590, 0x36b8498)
    q(0x4b38560, 0x36b80e0)
    q(0x4b370f8, 0x36a53d0)
    q(0x4b38530, 0x36b7fb0)
    q(0x4b384c0, 0x36b7b5c)
    # Actual named-root chain, prepared fixed context/map/observer objects.
    for address, value in [(0x49afff0, 0x10001000), (0x10001000, 0x10002000),
                           (0x10002000, 0x10003000), (0x100033b8, 0x10004000),
                           (0x10004088, 0x10005000), (0x100033e8, 0x10006000),
                           (0x10003400, 0x10007000)]:
        q(address, value)
    w(0x1000705c, difficulty)
    w(group + 8, 100)
    w(group + 12, 7)
    w(group + 0x30, 61)
    byte(group + 0x34, int(active))
    byte(group + 0x2a0, int(trigger))
    w(group + 0x1dc, delay)
    w(group + 0x1c4, display)
    w(group + 0x1e4, 70000)
    w(group + 0x234, minimum)
    w(group + 0x238, maximum)
    calls, notifications = [], []
    slots = {}

    def stub(slot, name):
        address = 0x11000000 + 4 * len(slots)
        slots[address] = name
        q(slot, address)
        u.mem_write(address, bytes.fromhex('c0035fd6'))

    for slot, name in [(0x4a4e9c0, 'debug'), (0x4b382f8, 'base-member-reset'),
                       (0x4b384d0, 'countdown-gate'), (0x4b382e8, 'member-selection'),
                       (0x4bb07b8, 'map-registration'), (0x4bc1c40, 'presentation-active'),
                       (0x4bc1d78, 'presentation-invalid-time'), (0x4a58680, 'handle-init'),
                       (0x4b30658, 'empty-vector-copy'), (0x4b656d0, 'state-notification')]:
        stub(slot, name)

    def hook(c, address, _, __):
        if address == 0x36b8498:
            calls.append('actual-D8-body')
            assert c.reg_read(UC_ARM64_REG_W1) == 0
        if address not in slots:
            return
        name = slots[address]
        calls.append(name)
        x0, x1, x2 = [c.reg_read(reg) for reg in [UC_ARM64_REG_X0, UC_ARM64_REG_X1, UC_ARM64_REG_X2]]
        if name == 'handle-init':
            # Adapter only initializes the destination; the original producer
            # then fills its actual pointer/generation/refcount packet.
            c.mem_write(x0, bytes(24))
        elif name == 'empty-vector-copy':
            assert bytes(c.mem_read(x1, 32)) == bytes(32)
            c.mem_write(x0, bytes(32))
        elif name == 'countdown-gate':
            byte(group + 0x258, c.reg_read(UC_ARM64_REG_W1) & 1)
        elif name == 'state-notification':
            payload = bytes(c.mem_read(x2, 112))
            notifications.append({'rawHex': payload.hex(), 'countdownEnabled': payload[24],
                                  'flagEqualsTwo': payload[25], 'groupId': struct.unpack_from('<i', payload, 32)[0],
                                  'delayPlusDisplayMs': struct.unpack_from('<i', payload, 36)[0],
                                  'selectedMemberCount': struct.unpack_from('<i', payload, 40)[0]})
        c.reg_write(UC_ARM64_REG_X0, 0)

    u.hook_add(UC_HOOK_CODE, hook)
    for reg, value in [(UC_ARM64_REG_SP, 0x8000f00), (UC_ARM64_REG_X30, 0x11000ff0),
                       (UC_ARM64_REG_X0, group)]:
        u.reg_write(reg, value)
    u.emu_start(0x36b7904, 0x11000ff0, count=10000)
    assert u.reg_read(UC_ARM64_REG_PC) == 0x11000ff0
    return {'delayMs': delay, 'displayDelayMs': display, 'activeBefore': active, 'trigger': trigger,
            'minimum': minimum, 'maximum': maximum, 'difficulty': difficulty,
            'activeAfter': bool(u.mem_read(group + 0x34, 1)[0]),
            'countdownAfter': r(group + 0x240), 'finiteCountAfter': r(group + 0x244),
            'spawnCountAfter': r(group + 0x254), 'countdownEnabledAfter': bool(u.mem_read(group + 0x258, 1)[0]),
            'calls': calls, 'notifications': notifications}


if __name__ == '__main__':
    import json
    for delay in [0, 1, 28067]:
        print(json.dumps(fixture(delay)))
