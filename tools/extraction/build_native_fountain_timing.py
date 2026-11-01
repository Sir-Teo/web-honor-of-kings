"""Original AreaEventTrigger initialization-prefix and whole SimpleUpdate clock.

Geometry/query enumeration and target dispatch are supplied providers. This
proves local countdown behavior, not the outer native manager's frame order.
"""
from pathlib import Path
import hashlib
import json
import struct
import sys
from unicorn import Uc, UC_ARCH_ARM64, UC_MODE_ARM, UC_HOOK_CODE
from unicorn.arm64_const import *

ROOT = Path(__file__).resolve().parents[2]
REF = Path('/Users/teodev/Developer/hok-reference')
sys.path.insert(0, str(REF / 'recovered/angela-s3-particle-transform'))
from core_code import data, dis, rel
sha = lambda b: hashlib.sha256(b).hexdigest()
bind = lambda p: dict(path=p, sha256=sha((ROOT / p).read_bytes()))
OWNER, STACK, RET, DEBUG, BASE, QUERY, TARGET = 0x200000, 0x30fff0, 0x100000, 0x100010, 0x100020, 0x100030, 0x100040
INIT, INIT_END, UPDATE = 0x3690370, 0x3690398, 0x3691c88
REGIONS = [(INIT, INIT_END - INIT), (UPDATE, 0x150)]
BINDINGS = {0x4acaea8: 0x2cb5d6c, 0x4a4e9c8: 0x232dbd8, 0x4b363f8: 0x3691234, 0x4b36488: rel[0x4b36488]}

class Clock:
    def __init__(self, interval=250, cap=0, count=0, query_count=0, deactivate=False):
        self.u = Uc(UC_ARCH_ARM64, UC_MODE_ARM)
        self.query_count = query_count
        self.events = []
        for address, size in [(0x3690000, 0x3000), (0x4aca000, 0x1000), (0x4a4e000, 0x1000), (0x4b36000, 0x1000), (RET, 0x1000), (OWNER, 0x10000), (0x300000, 0x10000)]:
            self.u.mem_map(address, size)
        for address, size in REGIONS:
            self.u.mem_write(address, data(address, size))
        for address in [RET, DEBUG, BASE, QUERY, TARGET]:
            self.u.mem_write(address, bytes.fromhex('c0035fd6'))
        for slot, stub in [(0x4acaea8, BASE), (0x4a4e9c8, DEBUG), (0x4b363f8, QUERY), (0x4b36488, TARGET)]:
            self.q(slot, stub)
        self.w(OWNER + 0x5c, interval)
        self.w(OWNER + 0x58, cap)
        self.w(OWNER + 0x650, count)
        self.w(OWNER + 0x654, 0x12345678)
        self.u.mem_write(OWNER + 0x746, bytes([int(deactivate)]))
        def hook(c, address, size, extra):
            if address == BASE:
                self.events.append(dict(operation='base-init', ownerValid=c.reg_read(UC_ARM64_REG_X0) == OWNER))
            elif address == QUERY:
                self.events.append(dict(operation='query', remainingMs=self.i(OWNER + 0x654), countBefore=self.i(OWNER + 0x650)))
                c.reg_write(UC_ARM64_REG_W0, self.query_count)
            elif address == TARGET:
                self.events.append(dict(operation='target-worker', index=(c.reg_read(UC_ARM64_REG_X1) - OWNER - 0x1f0) // 0x18))
        self.u.hook_add(UC_HOOK_CODE, hook)
        self.run(INIT, INIT_END)
        self.initialization = dict(intervalMs=interval, remainingMs=self.i(OWNER + 0x654), stoppedAtRva=hex(self.u.reg_read(UC_ARM64_REG_PC)), events=self.events[:])
        assert self.initialization['remainingMs'] == interval and self.initialization['events'] == [dict(operation='base-init', ownerValid=True)]
        self.events.clear()
    def q(self, address, value):
        self.u.mem_write(address, struct.pack('<Q', value))
    def w(self, address, value):
        self.u.mem_write(address, struct.pack('<I', value & 0xffffffff))
    def i(self, address):
        return struct.unpack('<i', self.u.mem_read(address, 4))[0]
    def run(self, start, end, delta=0):
        for reg, value in [(UC_ARM64_REG_SP, STACK), (UC_ARM64_REG_LR, RET), (UC_ARM64_REG_X0, OWNER), (UC_ARM64_REG_W1, delta)]:
            self.u.reg_write(reg, value)
        self.u.emu_start(start, end, count=10000)
    def step(self, delta):
        self.events.clear()
        before = self.i(OWNER + 0x654)
        self.run(UPDATE, RET, delta)
        return dict(deltaMs=delta, beforeRemainingMs=before, remainingMs=self.i(OWNER + 0x654), updateCount=self.i(OWNER + 0x650), deactivated=bool(self.u.mem_read(OWNER + 0x750, 1)[0]), events=self.events[:])

def fixture(name, deltas, remaining=None, **inputs):
    clock = Clock(**inputs)
    if remaining is not None:
        clock.w(OWNER + 0x654, remaining)
    trace = [clock.step(delta) for delta in deltas]
    return dict(name=name, inputs={**dict(interval=250, cap=0, count=0, query_count=0, deactivate=False), **inputs}, preparedRemainingOverride=remaining,
        initialization=clock.initialization, trace=trace)

if __name__ == '__main__':
    identity = json.loads((REF / 'recovered/gamecore-live-executable/manifest.json').read_bytes())
    assert sha(data.__globals__['b']) == identity['derivedSha256']
    assert all(rel[a] == target for a, target in BINDINGS.items())
    source_path = 'public/reference/native-combat/fountain-source.json'
    source = json.loads((ROOT / source_path).read_bytes())
    areas = [a['component']['data'] for scene in source['scenes'] for a in scene['areas']]
    assert len(areas) == 4
    assert all(a['UpdateInterval'] == 250 and a['TriggerTimes'] == 0 and a['bSimpleUpdate'] == 1 for a in areas)
    fixtures = [fixture('zero-before-first-due', [0]), fixture('one-millisecond', [1]), fixture('paired66-cadence', [66] * 8),
        fixture('equality-and-zero', [249, 0, 1, 0, 250]), fixture('exact-interval', [250]), fixture('overshoot-discard', [1000, 0, 249, 1]),
        fixture('partial-then-large', [66, 1000, 66]), fixture('prepared-zero-countdown', [0], remaining=0),
        fixture('already-capped', [1000], cap=1, count=1), fixture('becomes-capped', [250, 66], cap=1, deactivate=True),
        fixture('two-target-workers', [250], query_count=2)]
    at = lambda name: next(f for f in fixtures if f['name'] == name)
    queries = lambda f: [i + 1 for i, step in enumerate(f['trace']) if any(e['operation'] == 'query' for e in step['events'])]
    assert queries(at('paired66-cadence')) == [4, 8]
    assert [s['remainingMs'] for s in at('overshoot-discard')['trace']] == [250, 250, 1, 250]
    assert queries(at('overshoot-discard')) == [1, 4]
    assert at('prepared-zero-countdown')['trace'][0]['updateCount'] == 1
    assert at('already-capped')['trace'][0]['remainingMs'] == 250 and not at('already-capped')['trace'][0]['events']
    assert at('becomes-capped')['trace'][0]['deactivated'] and not at('becomes-capped')['trace'][1]['events']
    assert [e['index'] for e in at('two-target-workers')['trace'][0]['events'] if e['operation'] == 'target-worker'] == [0, 1]
    proof = dict(schemaVersion=1, sourceBinarySha256=identity['derivedSha256'], generator=bind('tools/extraction/build_native_fountain_timing.py'),
        dependencies=[bind(source_path)], initializationPrefixes=[Clock(interval=n).initialization for n in [0, 250, 500]], fixtures=fixtures,
        bindings={hex(a): hex(target) for a, target in BINDINGS.items()},
        code=[dict(rva=hex(a), length=n, bytesHex=data(a, n).hex(), sha256=sha(data(a, n)), instructions=dis(a, n)) for a, n in REGIONS],
        findings=['Initialization prefix copies configured UpdateInterval5c to countdown654 after a supplied nonmutating baseInit. The fixture stops at3690398; it does not run full Init.',
            'Whole original SimpleUpdate subtracts integer delta; positive remaining returns. Equality or negative remaining resets to250 before exactly one query. Overshoot is discarded, not carried or replayed.',
            'With initialized250 and repeated66 deltas, queries occur at visits4/8: local264/528ms. Zero delta before due does not query, but a separately prepared zero countdown does query even with zero delta.',
            'Every due visit increments update count650 even when query returnszero. A positive TriggerTimes cap is checked before countdown subtraction and can copy deactivation746 to750 when reached.',
            'A supplied positive two-target query requests each target worker once in vector order; successful heal dispatch and target eligibility are not emulated.'],
        limits=['Host Unicorn original-code execution, not active native AreaEventTrigger or wall-clock observations.',
            'Debug/baseInit/query/target-worker endpoints are supplied nonmutating providers. Query geometry, filters, buffers and actual update-buff execution are separate.',
            'Selected fixtures clear optional744/748/751 paths and use actual configured250ms/uncapped simple-update source inputs unless explicitly labeled counterexamples.',
            'Outer native manager order, delays/activation/cooldown installation, action clocks and full Init callbacks remain outside this local clock proof.'])
    path = ROOT / 'public/reference/native-combat/fountain-timing.json'
    path.write_text(json.dumps(proof, indent=2) + '\n')
    print(sha(path.read_bytes()), len(fixtures))
