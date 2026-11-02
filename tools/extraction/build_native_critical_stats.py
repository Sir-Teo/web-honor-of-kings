"""Ordinary critical rate/effect properties with source hero rows and equipment."""
from pathlib import Path
import hashlib, json, struct
from unicorn.arm64_const import *

ROOT = Path(__file__).resolve().parents[2]
REF = Path('/Users/teodev/Developer/hok-reference')
sha = lambda b: hashlib.sha256(b).hexdigest()
seed = ROOT / 'tools/extraction/build_native_stat_getter_branches.py'
ns = {'__file__': str(seed)}
exec(compile(seed.read_text().split('fixtures=[]')[0], str(seed), 'exec'), ns)
u, enc, ptr, word = [ns[k] for k in ['u', 'encode', 'pointer', 'word']]
P, W, M, A, ACTOR, RET = [ns[k] for k in ['PROP', 'WRAPPER', 'MAP', 'ARRAY', 'ACTOR', 'RETURN']]


def fixture(prop, base, extra, upper=0):
    for a in [P, W, M, A, ACTOR]: u.mem_write(a, bytes(4096))
    for o, v in {0x48: base, 0x54: extra, 0x60: 10000, 0x6c: upper}.items(): enc(P+o, v)
    word(P+0x84, prop); ptr(P+0xa0, W); word(P+0xa8, 7)
    word(W+0xc, 7); ptr(W+0x10, ACTOR)
    ptr(P+0xd0, M); ptr(M, A)  # empty conversion map
    for r, v in [(UC_ARM64_REG_SP, 0x30fff0), (UC_ARM64_REG_LR, RET),
                 (UC_ARM64_REG_X0, P), (UC_ARM64_REG_W1, 1), (UC_ARM64_REG_W2, 0)]: u.reg_write(r, v)
    u.emu_start(0x2c2e208, RET, count=20000)
    result = u.reg_read(UC_ARM64_REG_W0)
    if result >= 2**31: result -= 2**32
    return dict(input=dict(propertyId=prop, baseRaw=base, extra54=extra, upper6c=upper), result=result)


roster_path = ROOT / 'public/reference/native-roster/roster.json'
roster = json.loads(roster_path.read_bytes())
raw = (REF / 'volume-0/02cdbf7c50706834.bin').read_bytes()
assert sha(raw) == roster['sources']['hero']['sourceSha256']
cap_path = ROOT / 'public/reference/native-combat/map-property-cap-policy.json'
cap_proof = json.loads(cap_path.read_bytes())
caps = bytes.fromhex(cap_proof['capTable']['bytesHex'])
assert sha(caps) == cap_proof['capTable']['sha256']
selected = [struct.unpack_from('<BB2xii', caps, 152+i*12) for i in range(90)]
assert not any(policy == 0 and prop == 6 for policy, prop, _, _ in selected)
assert [(upper, lower) for policy, prop, upper, lower in selected if policy == 0 and prop == 12] == [(15000, 0)]
rows = []
for h in roster['heroes']:
    if h['id'] not in [142, 166, 169]: continue
    offset = h['source']['byteOffset']; row = raw[offset:offset+960]
    rate, effect = struct.unpack_from('<ii', row, 0x88)
    assert (rate, effect) == (0, 8500)
    rows.append(dict(heroId=h['id'], source=h['source'], rowSha256=sha(row), rateBaseRaw=rate, effectBaseRaw=effect))
fixtures = [fixture(6, 0, extra) for extra in [0, 800, 1200, 2000, 4800, 10000, 12000, 2147483647, -1]]
fixtures += [fixture(12, 8500, extra, 15000) for extra in [0, 1000, 6500, 6501, -8500, -8501]]
fixtures += [fixture(prop, 0, 0) for prop in [11, 23, 24, 45]]
regions = [('Hero critical scalar copy', 0x2a1c650, 0x18),
           ('Property6 and12 initialization', 0x2fd1034, 0x60),
           ('Property11 initialization', 0x2fd1094, 0x30),
           ('Property23 and24 initialization', 0x2fd12f0, 0x60),
           ('Property45 initialization', 0x2fd15e4, 0x30)]
proof = dict(schemaVersion=1, scope='Ordinary neutral Property6/12 source inputs and whole original getters; not probability or damage acceptance.',
             nativeImageSha256=ns['manifest']['derivedSha256'],
             sourceRows=rows, selectedPolicy=0, rateUpper=0, effectUpper=15000,
             dependencies=[dict(path=str(p.relative_to(ROOT)), sha256=sha(p.read_bytes())) for p in [roster_path, cap_path]],
             fixtures=fixtures,
             code=[dict(name=name, rva=hex(a), length=n, bytesHex=ns['read'](a,n).hex(), sha256=sha(ns['read'](a,n))) for name,a,n in regions],
             contract=['Hero raw88/8c -> static78/7c -> properties6/12 with function0, growth0, dynamic0.',
                       'Properties11/23/24/45 initialize with base0/growth0/function0/dynamic0; current neutral modifiers are a separate browser admission.',
                       'Equipment critical field contributes to extra54 through the separately retained ordinary equipment path.',
                       'Map20011 policy0 has no Property6 upper row; Property12 upper15000. Ordinary hero override86 is cleared by the previously executed whole hero copy.',
                       'Getter fixtures execute original outer and baseline code, encoded decoders, clamps and conversion-map miss; no result stubs.'],
             limits=['No parent, callback, override, transform or additional accumulators; ratio60=10000, neutral remaining fields.',
                     'Current live actor values and optional equipment passives remain separate.',
                     'No RNG, critical eligibility or final HP claim from these property fixtures.'])
out = ROOT / 'public/reference/native-combat/critical-stats.json'
out.write_text(json.dumps(proof, indent=2)+'\n')
profile = dict(proofUrl='/reference/native-combat/critical-stats.json', proofSha256=sha(out.read_bytes()),
               effectUpper=15000, rows={str(r['heroId']): {k:r[k] for k in ['rateBaseRaw','effectBaseRaw']} for r in rows})
(ROOT/'src/browser-critical-profile.ts').write_text('// Generated by tools/extraction/build_native_critical_stats.py.\nexport const BROWSER_CRITICAL_PROFILE = '+json.dumps(profile,indent=2)+' as const;\n')
print(json.dumps(dict(proof=str(out), fixtures=len(fixtures), values=[f['result'] for f in fixtures])))
