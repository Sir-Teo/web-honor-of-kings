"""Execute original hero amount/state-row lookup with explicit prepared endpoints."""
import struct
from unicorn import Uc, UC_ARCH_ARM64, UC_MODE_ARM, UC_HOOK_CODE
from unicorn.arm64_const import *
from build_native_hou_yi_s2_slow import data


def fixture(row, kind, state=0, states=(), level=1, valid_victim=True,
            valid_level=True, valid_manager=True, team_statistics=(1, 1)):
    u = Uc(UC_ARCH_ARM64, UC_MODE_ARM)
    for a, n in [(0x26af000, 0x2000), (0x40cd000, 4096), (0x3007000, 4096),
                 (0x3d9d000, 4096), (0x2c76000, 4096), (0x4ac8000, 4096),
                 (0x4a4e000, 4096), (0x4a7d000, 4096),
                 (0x4bda000, 4096), (0x4b83000, 4096), (0x4aed000, 4096),
                 (0x4bb2000, 4096), (0x10000000, 0x20000),
                 (0x11000000, 4096), (0x8000000, 4096)]:
        u.mem_map(a, n)
    for a, n in [(0x26afea4, 0x278), (0x26b0224, 0xac), (0x40cd620, 0x48),
                 (0x3007258, 0x2c), (0x3d9d99c, 0xe4), (0x2c76c94, 0x38)]:
        u.mem_write(a, data(a, n))
    def q(a, v): u.mem_write(a, struct.pack('<Q', v))
    def w(a, v): u.mem_write(a, struct.pack('<I', v & 0xffffffff))
    q(0x4a7de48, 0x26b0224)
    for a, target in [(0x4bda208, 0x40cd620), (0x4aedc80, 0x3007258),
                      (0x4bb26d0, 0x3d9d99c), (0x4ac8958, 0x2c76c94)]: q(a, target)
    q(0x10000058, 0x10010000); w(0x10000074, len(states))
    for i, (key, xp, gold) in enumerate(states):
        p = 0x10011000 + i * 32
        q(0x10010000 + i * 32, p)
        w(p + 4, key); w(p + 8, xp); w(p + 12, gold)
    q(0x10001000, 0x10002000); w(0x10001008, 7)
    w(0x1000200c, 7 if valid_victim else 8); w(0x1000205c, 169)
    q(0x10002158, 0x10016000); w(0x10002160, 7)
    w(0x1001600c, 7); w(0x10016664, state)
    q(0x10002188, 0x10003000); q(0x10003078, 0x10004000)
    w(0x10003080, 7); w(0x1000400c, 7 if valid_level else 8)
    if row is not None: u.mem_write(0x10005000, row)
    q(0x4b83a58, 0x10006000); q(0x10006000, 0x10007000)
    q(0x10007550, 0x10008000); w(0x10007558, 7)
    w(0x1000800c, 7 if valid_manager else 8)
    q(0x10008028, 0x1000b000); w(0x10008030, 7); w(0x1000b00c, 7)
    q(0x1000b010, 0x1000a000); w(0x1000b018, 7); w(0x1000a00c, 7)
    q(0x1000a058, 0x1000c000); w(0x1000a074, 2)
    for i, value in enumerate(team_statistics):
        team = 0x1000d000 + i * 0x100
        member = 0x10014000 + i * 0x1000
        q(0x1000c000 + i * 24, team); w(team + 0x6c, i + 1)
        q(team + 0x10, 0x1000e000 + i * 24); w(team + 0x2c, 1)
        q(0x1000e000 + i * 24, member); w(member + 0x214, value)
    slots = {}; calls = []
    for i, (slot, name) in enumerate([
        (0x4a4e9c8, 'trace'), (0x4a4e9c0, 'trace-value'),
        (0x4a4ea10, 'trace-result'),
        (0x4bdadb0, 'level'), (0x4a7de58, 'level-row')]):
        endpoint = 0x11000000 + i * 4
        q(slot, endpoint); slots[endpoint] = name
        u.mem_write(endpoint, bytes.fromhex('c0035fd6'))
    def hook(uc, a, n, d):
        name = slots.get(a)
        if name == 'level': uc.reg_write(UC_ARM64_REG_W0, level)
        elif name == 'level-row':
            calls.append(dict(level=uc.reg_read(UC_ARM64_REG_W1), actorId=uc.reg_read(UC_ARM64_REG_W2)))
            uc.reg_write(UC_ARM64_REG_X0, 0 if row is None else 0x10005000)
    u.hook_add(UC_HOOK_CODE, hook)
    for reg, value in [(UC_ARM64_REG_SP, 0x8000f00), (UC_ARM64_REG_X0, 0x10000000),
                       (UC_ARM64_REG_X1, 0x10001000), (UC_ARM64_REG_W2, kind),
                       (UC_ARM64_REG_LR, 0x11000ff0)]: u.reg_write(reg, value)
    u.emu_start(0x26afea4, 0x11000ff0, count=2000)
    assert u.reg_read(UC_ARM64_REG_PC) == 0x11000ff0
    selected = next((r for r in states if r[0] == state), None)
    coefficient = selected[kind + 1] if selected and kind in (0, 1) else 10000
    base = extra = 0
    if row is not None and kind in (0, 1):
        base, extra = struct.unpack_from('<ii' if kind == 0 else '<HH', row, 0xc if kind == 0 else 0x20)
    extra_gate = valid_manager and ((sum(team_statistics) & 0xffffffff) == 1)
    expected = ((((base * coefficient) & 0xffffffff) // 10000) + (extra if extra_gate else 0)) & 0xffffffff if valid_victim else 0
    result = u.reg_read(UC_ARM64_REG_W0)
    assert result == expected, (result, expected)
    assert calls == ([dict(level=level if valid_level else 1, actorId=169)] if valid_victim else [])
    return dict(rowHex=row.hex() if row is not None else None, kind=kind, state=state,
                stateRows=[list(r) for r in states], coefficient=coefficient, level=level,
                validVictim=valid_victim, validLevel=valid_level, validManager=valid_manager,
                teamStatisticWords=list(team_statistics), extraRewardGate=extra_gate,
                result=result, levelRowCalls=calls, originalAmountAndStateLookup=True,
                originalStateReaderAndTeamAggregation=True,
                endpointsPrepared=True, payoutCommitted=False, targetCalls=0)
