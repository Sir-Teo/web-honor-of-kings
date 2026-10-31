"""Recover configured Magic regeneration from retained code; host execution only.

The complete BaseEnergy update executes with its real predicate, timers and
integer amount producer. Property getters and the final setter are explicit
input/recorder stubs. Separate function3 fixtures execute the original getter.
No process is attached, invoked, or modified.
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
image = REF / 'recovered/gamecore-live-executable/libGameCore-live-code.so'
manifest = json.loads(image.with_name('manifest.json').read_bytes())
assert sha(image.read_bytes()) == manifest['derivedSha256']

# Resolve actual vtable thunks through their ELF relocation cells. Adjacent
# bodies are deliberately not substituted for the entry named by a slot.
bindings = {
    0x476b4c8 + 0x110: 0x2f73920, 0x4ae7038: 0x2f738e8,
    0x4ae70e8: 0x2f73c84, 0x4ae70f8: 0x2f73d04,
    0x476b4c8 + 0x78: 0x2f732ac, 0x4ae6ed8: 0x2f7329c,
    0x476b4c8 + 0x80: 0x2f732c8, 0x4ae6ee8: 0x2f732b8,
    0x476b4c8 + 0x88: 0x2f73360, 0x4ae6f18: 0x2f7332c,
    0x476b4c8 + 0x90: 0x2f733a8, 0x4ae6f28: 0x2f7336c,
    0x4ae7108: 0x2f73d84, 0x4ae6ef8: 0x2f732d4,
    0x4ae6f08: 0x2f73300, 0x4ae7118: 0x2f73dc0,
    0x476b4c8 + 0xa8: 0x2f7364c, 0x4ae6f58: 0x2f7363c,
    0x476b4c8 + 0xb8: 0x2f736a4, 0x4ae6f78: 0x2f73684,
    0x476b4c8 + 0xc0: 0x2f736d0, 0x4ae6f88: 0x2f736b0,
}
for slot, target in bindings.items():
    assert rel[slot] == target, (hex(slot), hex(target))

regions = [(0x2f73920, 12), (0x2f738e8, 56), (0x2f73c84, 0x100),
           (0x2f73290, 0x124), (0x2f73360, 0x54), (0x2f73d84, 0xb8),
           (0x2f7363c, 0x10), (0x2f7364c, 12), (0x2f73684, 0x58),
           (0x40d46cc, 12)]

def fixture(remaining, delta, state, forbidden, current, amount, interval=1000):
    u = Uc(UC_ARCH_ARM64, UC_MODE_ARM)
    mapped = set()
    def ensure(a, n):
        for p in range(a & ~4095, (a + n + 4095) & ~4095, 4096):
            if p not in mapped:
                u.mem_map(p, 4096)
                mapped.add(p)
    def q(a, v):
        ensure(a, 8)
        u.mem_write(a, struct.pack('<Q', v))
    def w(a, v):
        ensure(a, 4)
        u.mem_write(a, struct.pack('<I', v & 0xffffffff))
    for a, n in regions:
        ensure(a, n)
        u.mem_write(a, data(a, n))
    for a, v in bindings.items():
        q(a, v)
    for a in [0x600000, 0x601000, 0x602000, 0x603000, 0x620000, 0x630000]:
        ensure(a, 4096)
    for a in [0x620000, 0x620010, 0x620020]:
        u.mem_write(a, bytes.fromhex('c0035fd6'))
    q(0x4a4e9c8, 0x620000)  # profiling only
    q(0x4ac4b48, 0x620010)  # supplied Property32/40 getter
    q(0x4bdadb0, 0x40d46cc)  # original encoded integer decoder
    q(0x476b4c8 + 0x98, 0x620020)  # setter request recorder
    q(0x600000, 0x476b4c8)
    q(0x600010, 0x601000)  # source energy row
    q(0x600030, 0x602000)  # actor
    q(0x602158, 0x603000)  # controller state
    q(0x602188, 0x602800)  # property wrapper
    q(0x602800 + 0x720, 0x601800)  # Property32
    q(0x602800 + 0x8a0, 0x601900)  # Property40, no natural drain
    w(0x603050, state)
    w(0x603260, forbidden)
    w(0x600048, ((current >> 19) | (current << 13)))
    w(0x600060, remaining)
    w(0x600068, interval)
    w(0x601074, 1000)
    requests = []
    def hook(c, a, n, _):
        if a == 0x620010:
            p = c.reg_read(UC_ARM64_REG_X0)
            assert p in [0x601800, 0x601900]
            c.reg_write(UC_ARM64_REG_W0, (amount if p == 0x601800 else 0) & 0xffffffff)
        elif a == 0x620020:
            desired = c.reg_read(UC_ARM64_REG_W1)
            if desired >= 0x80000000:
                desired -= 0x100000000
            requests.append(dict(desiredMana=desired, notify=c.reg_read(UC_ARM64_REG_W2)))
    u.hook_add(UC_HOOK_CODE, hook)
    for r, v in [(UC_ARM64_REG_X0, 0x600000), (UC_ARM64_REG_W1, delta & 0xffffffff),
                 (UC_ARM64_REG_SP, 0x630f00), (UC_ARM64_REG_LR, 0x620030)]:
        u.reg_write(r, v)
    u.emu_start(0x2f73920, 0x620030, count=3000)
    assert len(requests) <= 1
    return dict(input=dict(remainingMs=remaining, actorDeltaMs=delta, intervalMs=interval,
                           controlState=state, forbidRecoveryCount=forbidden,
                           currentMana=current, property32=amount),
                result=dict(remainingMs=struct.unpack('<i', u.mem_read(0x600060, 4))[0],
                            request=requests[0] if requests else None))

fixtures = [fixture(*x) for x in [
    (0, 66, 4, 0, 100, 16), (1000, 66, 4, 0, 100, 16),
    (66, 66, 4, 0, 100, 16), (1, 66, 4, 0, 100, 16),
    (-65, 66, 4, 0, 100, 16), (0, 5000, 4, 0, 100, 16),
    (1, 5000, 4, 0, 100, 16), (-3999, 66, 4, 0, 100, 16),
    (66, 66, 1, 0, 100, 16), (66, 66, 4, 1, 100, 16),
    (-65, 66, 1, 0, 100, 16), (-65, 66, 4, 2, 100, 16),
    (0, 66, 4, -1, 100, 16), (0, 66, 24, 0, 100, 31),
    (0, 66, 4, 0, 100, 0), (0, 66, 4, 0, 100, 4),
    (0, 66, 4, 0, 100, -9), (0, 0, 4, 0, 100, 16),
    (0, 66, 4, 0, 2147483647, 16),
]]

# Complete original outer getter with the function3 provider, neutral modifiers,
# valid soul level and an empty conversion map. No getter-result stubs.
ns = {'__file__': str(ROOT / 'tools/extraction/build_native_stat_getter_branches.py')}
s = Path(ns['__file__']).read_text()
exec(compile(s[:s.index('fixtures=[]')], ns['__file__'], 'exec'), ns)
u, ensure, read = ns['u'], ns['ensure'], ns['read']
for a, n in [(0x2fcf628, 0x5c), (0x2fcf42c, 0x128), (0x2fcf554, 0x78), (0x2fcc174, 0x58)]:
    ensure(a, n)
    u.mem_write(a, read(a, n))
for a, v in {0x4aebb38: 0x2fcf628, 0x4aebb20: 0x2fcf42c,
             0x4aebb28: 0x2fcf554, 0x4aeb680: 0x2fcc174}.items():
    assert rel[a] == v
    ensure(a, 8)
    ns['pointer'](a, v)

def stat_fixture(base, growth, level):
    P, W, CB, VT, L, M, A, ACTOR = [ns[k] for k in ['PROP', 'WRAPPER', 'CALLBACK', 'VT', 'LEVEL', 'MAP', 'ARRAY', 'ACTOR']]
    for a in [P, W, CB, VT, L, M, A, ACTOR]:
        u.mem_write(a, bytes(4096))
    ptr, word, enc = ns['pointer'], ns['word'], ns['encode']
    for o, v in {0x48: base, 0x4c: growth, 0x60: 10000}.items():
        enc(P + o, v)
    word(P + 0x84, 32)
    ptr(P + 0xa0, W); word(P + 0xa8, 7)
    ptr(P + 0xb8, CB); ptr(P + 0xd0, M)
    word(W + 0xc, 7); ptr(W + 0x10, ACTOR)
    ptr(W + 0x78, L); word(W + 0x80, 5)
    word(ACTOR + 0x5c, 1); ptr(ACTOR + 0xc8, ACTOR + 0x800)
    word(L + 0xc, 5); enc(L + 0x28, level)
    ptr(CB, VT); ptr(VT + 0x10, 0x3b07d08); ptr(CB + 0x20, 0x2fcf678)
    u.mem_write(CB + 0x68, b'\1'); ptr(M, A)
    for r, v in [(UC_ARM64_REG_SP, 0x30fff0), (UC_ARM64_REG_LR, ns['RETURN']),
                 (UC_ARM64_REG_X0, P), (UC_ARM64_REG_W1, 1), (UC_ARM64_REG_W2, 0)]:
        u.reg_write(r, v)
    try:
        u.emu_start(0x2c2e208, ns['RETURN'], count=20000)
    except Exception:
        print('Stat fixture failed at', hex(u.reg_read(UC_ARM64_REG_PC)), base, growth, level)
        raise
    return dict(baseRaw=base, growthRaw=growth, soulLevel=level, property32=u.reg_read(UC_ARM64_REG_W0))

roster = json.loads((ROOT / 'public/reference/native-roster/roster.json').read_bytes())
raw = (REF / 'volume-0/02cdbf7c50706834.bin').read_bytes()
energy = (REF / 'volume-0/60094e31f262c6a3.bin').read_bytes()
assert sha(raw) == roster['sources']['hero']['sourceSha256']
assert sha(energy) == '211f039098882a6fa6b3224ffd1c12cfb8d3a06ebd686de42768f0f63fdc1b45'
rows = []
for hid in [142, 166, 169]:
    h = next(h for h in roster['heroes'] if h['id'] == hid)
    row = raw[h['source']['byteOffset']:h['source']['byteOffset'] + 960]
    typ = struct.unpack_from('<I', row, 0x1f4)[0]
    base, growth = struct.unpack_from('<ii', row, 0x20c)
    rows.append(dict(heroId=hid, energyType=typ, baseRaw=base, growthRaw=growth,
                     source=h['source'], rowSha256=sha(row),
                     fixtures=[stat_fixture(base, growth, l) for l in [1, 2, 4, 15]]))
assert rows[0]['fixtures'][0]['property32'] == 16
assert rows[2]['fixtures'][-1]['property32'] == 30
interval = struct.unpack_from('<i', energy, 152 + 0x74)[0]
assert interval == 1000

extra_regions = [(0x2fcbebc, 0x9c), (0x2a1c520, 0x64), (0x2fd0ec4, 0x2c),
                 (0x2f7308c, 0x48), (0x2f7319c, 0x10), (0x2c2f7c4, 0xdc),
                 (0x4117a90, 0x21c), (0x2fcf628, 0x5c), (0x2fcf42c, 0x128),
                 (0x2fcf554, 0x78), (0x2fcc174, 0x58)]
proof = dict(schemaVersion=1, authority='Retained native instructions, source table rows and offline original ARM64 executions',
             nativeImageSha256=manifest['derivedSha256'], helperSha256=sha((ROOT / 'src/native-mana-regeneration.ts').read_bytes()),
             bindings={hex(a): hex(v) for a, v in bindings.items()},
             code=[dict(rva=hex(a), length=n, sha256=sha(data(a,n)), bytesHex=data(a,n).hex(), instructions=dis(a,n)) for a,n in regions+extra_regions],
             fixtures=fixtures, rows=rows, intervalMs=interval,
             configuredMagicFactoryProof='/reference/native-equipment/energy-factory.json',
             contract=dict(clock='ValueProperty90 forwards unchanged Actor delta to generation-valid energy48 virtual110 after HP virtual100',
                           recovery='Decrement60 only while positive; predicate permits60<=0,state!=1,forbid260<=0. Add68 once, then request currentMana+trunc(Property32/5) when Property32 nonzero.',
                           amount='Hero20c/210 -> static3c/40 -> Property32/function3. Base and growth truncate separately by10000; soul-level owner, neutral modifiers.',
                           function3='Retained selector jump00111a23 maps3 to2c2f85c+5a8 pool. Binder4117a90 third object uses49c7678=2fcf678 ->4aebb38=2fcf628; total2fcf42c/base2fcf554.',
                           startup='BaseEnergy reset2f73020 clears60/64/68. Init2f731a4 copies configuredrow74=1000 to68; the fresh recovery clock is0.',
                           death='This update does not reset the recovery clock in state1; positive countdown still decreases and nonpositive values hold until eligible.'),
             limits=['Offline fixture inputs are explicit; no active native Magic instance or live timing/HP/MP comparison is claimed.',
                     'Pulse proof stubs Property32/40 getters, profiles and final setter as a request recorder; full setter permission/publication hooks are not covered.',
                     'Separate complete getter fixtures admit function3, valid soul-level handle, neutral modifiers, no parent/override, empty conversion map.',
                     'Native energy gain/drain inhibition, special resource classes, equipment/buff modifiers and fountain effects need their own consumers.',
                     'Game death/respawn retains the selected resource clock as an explicit browser lifecycle policy; native transition callbacks remain unbound.'])
out = ROOT / 'public/reference/native-combat/mana-regeneration.json'
out.write_text(json.dumps(proof, indent=2) + '\n')
profile = dict(proofUrl='/reference/native-combat/mana-regeneration.json', proofSha256=sha(out.read_bytes()),
               intervalMs=interval, initialRemainingMs=0, rows={str(r['heroId']): {k:r[k] for k in ['energyType','baseRaw','growthRaw']} for r in rows})
(ROOT / 'src/browser-mana-regeneration-profile.ts').write_text('// Generated by tools/extraction/build_native_mana_regeneration.py.\nexport const BROWSER_MANA_REGENERATION_PROFILE = ' + json.dumps(profile, indent=2) + ' as const;\n')
print(json.dumps(dict(proof=str(out), pulseFixtures=len(fixtures), rows=rows, sha256=sha(out.read_bytes()))))
