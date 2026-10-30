"""Original fresh-reset wrapper through the Map startup request boundary.

Executes full FrameSynchr reset and the original BattleLogic startup prefix.
External observers are nonreentrant recorders; actual Map body is not executed.
"""
import struct
from unicorn import Uc, UC_ARCH_ARM64, UC_MODE_ARM, UC_HOOK_CODE
from unicorn.arm64_const import *
from build_native_hou_yi_s2_slow import data


def fixture(logical=0, frames=0, map_valid=True, already_started=False):
    u = Uc(UC_ARCH_ARM64, UC_MODE_ARM)
    pages = [0x3e07000, 0x3543000, 0x3544000, 0x49af000, 0x49b0000,
             0x4bb9000, 0x4b27000, 0x4bf1000, 0x4bfc000, 0x4bde000,
             0x4aac000, 0x4baa000, 0x4c01000, 0x4dc2000, 0x4b30000,
             0x4a78000, 0x4a4e000, 0x4acc000, 0x4bb7000, 0x4a6f000,
             0x4bfd000, 0x4a69000, 0x4bb0000, 0x11000000, 0x8000000,
             *range(0x10000000, 0x10010000, 4096)]
    for page in pages:
        u.mem_map(page, 4096)
    q = lambda a, v: u.mem_write(a, struct.pack('<Q', v))
    w = lambda a, v: u.mem_write(a, struct.pack('<I', v))
    r = lambda a: struct.unpack('<I', u.mem_read(a, 4))[0]
    clock, battle, root, map_object = 0x10000000, 0x10001000, 0x10002000, 0x10003000
    for address, n in [(0x3e074b0, 0x40), (0x354379c, 0x154),
                       (0x35441c4, 0x6c), (0x3e07a04, 0x198)]:
        u.mem_write(address, data(address, n))
    for address, value in [(0x49afff0, 0x10004000), (0x10004000, 0x10005000),
                           (0x10005000, root), (root + 0x3a0, clock),
                           (root + 0x340, 0x10006000), (root + 0x4d8, 0x10007000),
                           (0x10007118, 0x10008000), (0x10008000, 0x10009000),
                           (battle + 0x88, map_object),
                           (0x49b0028, 0x1000a000), (0x1000a000, 0x1000b000),
                           (0x1000b000, 1), (0x1000b008, 1),
                           (0x4b30330, 0x1000c000), (0x4b27120, 0x354379c),
                           (0x4b27200, 0x35441c4), (0x4bb9d58, 0x3e07a04)]:
        q(address, value)
    w(clock + 0x58, 66)
    w(clock + 0x5c, frames)
    w(clock + 0x80, logical)
    w(clock + 0x84, 123)
    w(map_object + 12, 7)
    w(battle + 0x90, 7 if map_valid else 8)
    u.mem_write(battle + 0x38a, bytes([int(already_started)]))
    calls, map_requests = [], []
    slots = {}

    def stub(slot, name):
        address = 0x11000000 + len(slots) * 4
        slots[address] = name
        q(slot, address)
        u.mem_write(address, bytes.fromhex('c0035fd6'))

    for slot, name in [(0x4bf1698, 'assertion-logger'), (0x4bfc428, 'rng-reset'),
                       (0x4bdef60, 'timestamp'), (0x4aac780, 'clock-container-reset'),
                       (0x4baaef8, 'clock-queue-reset'), (0x4a4e9c8, 'debug'),
                       (0x4a78298, 'atomic-provider'), (0x1000d098, 'atomic-u32-store'),
                       (0x1000d088, 'atomic-pointer-store'), (0x4bb9e80, 'battle-observer-init'),
                       (0x4accab0, 'battle-state-init'), (0x4bb7a60, 'actor-manager-init'),
                       (0x4a6f660, 'subsystem-init'), (0x10009068, 'director-init'),
                       (0x4bfd090, 'global-init-A'), (0x4a69bc8, 'global-init-B'),
                       (0x4bb0868, 'Map-StartUp-request')]:
        stub(slot, name)
    q(0x1000e000, 0x1000d000)

    def hook(c, pc, _, __):
        if pc == 0x3e07a04:
            calls.append('actual-BattleLogic-prefix')
        if pc == 0x3e07abc or pc == 0x3e07b9c:
            c.emu_stop()
            return
        if pc not in slots:
            return
        name = slots[pc]
        calls.append(name)
        if name == 'Map-StartUp-request':
            map_requests.append(dict(logical80=r(clock + 0x80), completed5c=r(clock + 0x5c),
                                     running48=bool(u.mem_read(clock + 0x48, 1)[0]),
                                     mapPointer=c.reg_read(UC_ARM64_REG_X0)))
        c.reg_write(UC_ARM64_REG_X0, 123456 if name == 'timestamp' else 0x1000e000 if name == 'atomic-provider' else 0)

    u.hook_add(UC_HOOK_CODE, hook)
    for reg, value in [(UC_ARM64_REG_SP, 0x8000f00), (UC_ARM64_REG_X0, battle), (UC_ARM64_REG_X30, 0x11000ff0)]:
        u.reg_write(reg, value)
    u.emu_start(0x3e074b0, 0x11000ff0, count=10000)
    assert u.reg_read(UC_ARM64_REG_PC) in [0x3e07abc, 0x3e07b9c]
    return dict(priorLogicalMs=logical, priorCompletedFrames=frames, mapGenerationValid=map_valid,
                battleAlreadyStarted=already_started, afterLogicalMs=r(clock + 0x80),
                afterCompletedFrames=r(clock + 0x5c), afterAdjacent84=r(clock + 0x84),
                afterOriginMs=struct.unpack('<Q', u.mem_read(clock + 0x98, 8))[0],
                afterRunning=bool(u.mem_read(clock + 0x48, 1)[0]), calls=calls, mapRequests=map_requests)


if __name__ == '__main__':
    import json
    for values in [(0, 0), (123456, 12), (18048690, 273465), (99, 3, False), (99, 3, True, True)]:
        print(json.dumps(fixture(*values)))
