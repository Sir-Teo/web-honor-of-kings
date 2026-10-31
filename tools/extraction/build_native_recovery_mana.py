"""Source-bound function58 request path for both Recovery source variants.

Offline original callback/amount/energy-dispatch execution, with explicit
literal parameter values, property inputs and neutral debug/pre-setter hooks.
The final resource setter is a request recorder, never an inferred MP total.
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
from core_code import data, rel, dis
sha = lambda b: hashlib.sha256(b).hexdigest()

source_path = ROOT / 'public/reference/native-combat/recovery-source.json'
source_bytes = source_path.read_bytes()
source = json.loads(source_bytes)
rows = []
for cid in [900009, 90019]:
    c = next(c for c in source['combines'] if c['combineId'] == cid)
    f = next(f for f in c['functions'] if f['functionType'] == 58)
    assert not any(f['parameters'][2:] + f['groups'] + f['extraParameters'])
    rows.append(dict(combineId=cid, source=c['source'], function=f))
assert rows[0]['function']['parameters'][:2] == [1, 700]
assert rows[1]['function']['parameters'][:2] == [0, 32]

capture_path = REF / 'recovered/current-tutorial/lian-po-amount-methods-1028-b/schemas.json'
capture_bytes = capture_path.read_bytes()
capture = json.loads(capture_bytes)
assert capture['stableUsedBytes']
registered = next(m for c in capture['classes'] for m in c['methods'] if m['functionType'] == 58)
assert registered['callbackRva'] == '0x43119fc'
registration_captures = []
for name in ['SkillFuncPropertyDelegator-method-19', 'SkillFuncPropertyDelegator-attribute-19']:
    selected = []
    for label in [name, 'end-' + name]:
        c = next(c for c in capture['captures'] if c['name'] == label)
        raw = Path(c['receipt']['output']).read_bytes()
        assert len(raw) == c['receipt']['length'] and sha(raw) == c['receipt']['sha256']
        selected.append(raw)
        registration_captures.append(dict(name=label, receipt=c['receipt'], bytesHex=raw.hex()))
    assert selected[0] == selected[1]
    if 'method-' in name:
        assert struct.unpack_from('<Q', selected[0], 0x68)[0] - 0x72faec6000 == 0x43119fc
    else:
        assert struct.unpack_from('<I', selected[0], 0xc)[0] == 58

bindings = {
    0x4bee3e8: 0x431161c, 0x4bee3e0: 0x4311588,
    0x4bee318: 0x430eac4, 0x4bee310: 0x430e710,
    0x4aeb7f0: 0x2fcce44, 0x4aeb800: 0x2fccf9c,
    0x4aeb810: 0x2fccfcc, 0x4aeb840: 0x2fcd08c,
    0x4aeb860: 0x2fcd254, 0x4ae6ea8: 0x2f72e74,
    0x476b4c8 + 0x68: 0x2f752cc, 0x4ae7328: 0x2f752c4,
    0x476b4c8 + 0xa8: 0x2f7364c, 0x4ae6f58: 0x2f7363c,
    0x476b4c8 + 0xb0: 0x2f73678, 0x4ae6f68: 0x2f73658,
    0x4bdadb0: 0x40d46cc,
}
for a, v in bindings.items():
    assert rel[a] == v, (hex(a), hex(v))

regions = [
    (0x43119fc, 12), (0x431161c, 0x398), (0x4311588, 0x94),
    (0x430e710, 0x3b4), (0x430eac4, 0x1a4), (0x2ead004, 0x260),
    (0x2fcce44, 0x158), (0x2fccf9c, 0x94), (0x2fcd254, 0x30),
    (0x2f752c4, 0x14), (0x2f7363c, 0x48), (0x40d46cc, 12),
]

def fixture(current, maximum, mode, amount, phase=1, configured_kind=0):
    u = Uc(UC_ARCH_ARM64, UC_MODE_ARM)
    mapped = set()
    def ensure(a, n):
        for p in range(a & ~4095, (a + n + 4095) & ~4095, 4096):
            if p not in mapped:
                u.mem_map(p, 4096); mapped.add(p)
    def q(a, v):
        ensure(a, 8); u.mem_write(a, struct.pack('<Q', v))
    def w(a, v):
        ensure(a, 4); u.mem_write(a, struct.pack('<I', v & 0xffffffff))
    for a, n in regions:
        ensure(a, n); u.mem_write(a, data(a, n))
    for a, v in bindings.items(): q(a, v)
    for a, n in [(0x200000, 0x10000), (0x300000, 0x10000), (0x100000, 4096)]: ensure(a, n)
    RET, NOOP, PARAM, KIND, PROP, SET, PRE = [0x100000 + i*16 for i in range(7)]
    for a in [RET, NOOP, PARAM, KIND, PROP, SET, PRE]: u.mem_write(a, bytes.fromhex('c0035fd6'))
    for a in [0x4a4ea60, 0x4a4e9c8, 0x4a4e9c0, 0x4a4e9e8, 0x4aeb6c0, 0x4aeb6d0]: q(a, NOOP)
    q(0x4addec8, PARAM)
    q(0x4ae6ea8, KIND)
    q(0x4ac4b48, PROP)
    q(0x4aeb840, PRE)
    q(0x476b4c8 + 0x98, SET)
    CTX, ACTOR, WRAP, ENERGY, MAXPROP = [0x200000 + i*4096 for i in range(5)]
    q(CTX, ACTOR); w(CTX+8, 7)
    q(CTX+0x18, ACTOR); w(CTX+0x20, 7)
    w(CTX+0x110, phase)
    w(ACTOR+8, 10); w(ACTOR+0xc, 7)
    q(ACTOR+0x158, 0x205000); q(0x205028, 0x206000)
    q(0x49b03d8, 0x207000); q(0x207000, 0x207100)  # empty optional player-family handle
    q(ACTOR+0x188, WRAP); w(ACTOR+0x190, 8)
    w(WRAP+0xc, 8); q(WRAP+0x48, ENERGY); w(WRAP+0x50, 9)
    q(WRAP+0x6f0, MAXPROP)
    q(ENERGY, 0x476b4c8); w(ENERGY+0xc, 9); q(ENERGY+0x30, ACTOR)
    w(ENERGY+0x48, ((current >> 19) | (current << 13)))
    params = [mode, amount] + [0]*17
    requests, pre_hooks, param_reads = [], [], []
    def hook(c, a, n, _):
        if a == NOOP:
            c.reg_write(UC_ARM64_REG_W0, 0)
        elif a == PARAM:
            index = c.reg_read(UC_ARM64_REG_W1)
            param_reads.append(index)
            assert 0 <= index < 19
            c.reg_write(UC_ARM64_REG_W0, params[index] & 0xffffffff)
        elif a == KIND:
            c.reg_write(UC_ARM64_REG_W0, configured_kind)
        elif a == PROP:
            c.reg_write(UC_ARM64_REG_W0, maximum & 0xffffffff if c.reg_read(UC_ARM64_REG_X0) == MAXPROP else 0)
        elif a == SET:
            v = c.reg_read(UC_ARM64_REG_W1)
            requests.append(dict(desiredMana=v-2**32 if v >= 2**31 else v, notify=c.reg_read(UC_ARM64_REG_W2)))
        elif a == PRE:
            v = c.reg_read(UC_ARM64_REG_W1)
            pre_hooks.append(v-2**32 if v >= 2**31 else v)
    u.hook_add(UC_HOOK_CODE, hook)
    for r, v in [(UC_ARM64_REG_SP, 0x30fff0), (UC_ARM64_REG_LR, RET), (UC_ARM64_REG_X0, CTX)]: u.reg_write(r, v)
    try:
        u.emu_start(0x43119fc, RET, count=20000)
    except Exception:
        print('Function58 fixture failed', hex(u.reg_read(UC_ARM64_REG_PC)), [(hex(r),hex(u.reg_read(r))) for r in [UC_ARM64_REG_X8,UC_ARM64_REG_X9,UC_ARM64_REG_X19]]); raise
    assert len(requests) <= 1
    return dict(input=dict(currentMana=current, maximumMana=maximum, calculationType=mode, amount=amount,
                           phase=phase, resourceKind=0, resolvedConfigKind=configured_kind),
                request=requests[0] if requests else None, callbackAccepted=bool(u.reg_read(UC_ARM64_REG_W0)),
                preSetterMaximumDeltas=pre_hooks, parameterReads=param_reads)

cases = []
for maximum, current in [(600, 100), (640, 100), (601, 599), (1, 0), (0, 0), (10000, 200), (2147483647, 100)]:
    cases.extend([(current, maximum, 0, 32), (current, maximum, 1, 700)])
cases.extend([(100, 600, 0, 32, 0), (100, 600, 0, 32, 2), (100, 600, 1, 700, 2),
              (100, 600, 0, 32, 1, 1), (100, 600, 1, 700, 1, 1),
              (2147483647, 600, 0, 32), (100, 600, 1, -700), (100, 600, 0, 0)])
fixtures = [fixture(*x) for x in cases]
assert fixtures[0]['request']['desiredMana'] == 132
assert fixtures[1]['request']['desiredMana'] == 142

proof = dict(schemaVersion=1, authority='Source-bound function58 callback and offline original ARM64 request-path execution; no live actor changes.',
             sourceGraph=dict(path=str(source_path.relative_to(ROOT)), sha256=sha(source_bytes)), rows=rows,
             registration=dict(capturePath=str(capture_path), captureSha256=sha(capture_bytes), method=registered,
                               stableUsedBytes=capture['stableUsedBytes'], pairedCaptures=registration_captures),
             bindings={hex(a):hex(v) for a,v in bindings.items()},
             code=[dict(rva=hex(a), length=n, sha256=sha(data(a,n)), bytesHex=data(a,n).hex(), instructions=dis(a,n)) for a,n in regions],
             fixtures=fixtures,
             contract=dict(dispatch='Registered58→43119fc→4bee3e8=431161c. Param9 resolves resource config kind; default0 resolves Magic0 under configured table58 admission. Actual resource virtual68 must match.',
                           addition='4311588 validates actor/resource generation and matching kind, calls430eac4 with positive=true. Context phase110==2 skips addition.',
                           amount='Original430e710 reads param1 with growth enabled; selected rows have literal1=700/32 and all other amount/growth terms0. Context/source checks remain explicit.',
                           mode='Param0=0 adds amount to current. Param0=1 adds signed trunc(wrap32(maxEnergy*amount)/10000) to current. The final addition wraps32.',
                           providers='Current2fccf9c→resourceA8; max2fcd254→resourceB0. ConfiguredMagic uses2f7363c decoder ofEnergy48 and2f73658 getter ofProperty31 atValueProperty6f0.',
                           setter='2fcce44 calls pre-setter2fcd08c with desired−maximum, then2fccfcc→resource98 with desired and notify0, then rereads current. Full hooks/clamp/storage are separate.'),
             emulation=dict(engine='Unicorn ARM64 host only', entry='0x43119fc',
                            actual=['Entire selected handler, context copy/cleanup, resource matching, generic amount and positive dispatch',
                                    'Complete ValueProperty energy delta calculation, original current/max resource bridges, Magic kind/current getter and scalar decoder',
                                    'Original final setter bridge to actual valid resource virtual98'],
                            stubs=['Literal source parameter resolution with no growth/override; configured0 class lookup result',
                                   'Property31 supplied maximum; zero other property/coefficient terms',
                                   'Neutral debug/profiling and pre-setter hooks; final resource98 request recorder']),
             helper=dict(path='src/native-recovery-mana.ts', sha256=sha((ROOT/'src/native-recovery-mana.ts').read_bytes())),
             limits=['No timing, periodic frequency, initial tick, live Recovery90000/90003 selection or source death behavior is established here.',
                     'The final resource98 setter is a request recorder; no final MP total or universal cap/permission/publication claim.',
                     'Recovery900009 is 700/10000 of actual maximum energy per admitted callback;90019 is flat32. This is not700 points or7% of missing energy.',
                     'Generation-valid ordinary Magic resource and neutral external parameter/pre-setter inputs are prepared fixture admissions.'])
out = ROOT / 'public/reference/native-combat/recovery-mana.json'
out.write_text(json.dumps(proof, indent=2)+'\n')
print(json.dumps(dict(path=str(out.relative_to(ROOT)), sha256=sha(out.read_bytes()), fixtures=len(fixtures))))
