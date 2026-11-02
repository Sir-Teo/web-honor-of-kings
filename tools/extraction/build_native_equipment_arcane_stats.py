#!/usr/bin/env python3
"""Property8 zero baseline and actual flat58 ordinary total getter."""
from pathlib import Path
import ast, hashlib, json, struct
from unicorn.arm64_const import *

ROOT = Path(__file__).resolve().parents[2]
sha = lambda b: hashlib.sha256(b).hexdigest()
seed = ROOT/'tools/extraction/build_native_critical_hit.py'
env = {'__file__':str(seed)}
exec(compile(seed.read_text().split("if __name__=='__main__':")[0],str(seed),'exec'),env)
VM,data,dis,rel,manifest = [env[k] for k in ['VM','data','dis','rel','manifest']]
getter_seed = ROOT/'tools/extraction/build_native_stat_getter_branches.py'
tree = ast.parse(getter_seed.read_text());getter = {}
assignments = [n for n in tree.body if isinstance(n,ast.Assign) and any(isinstance(t,ast.Name) and t.id in ['regions','slots'] for t in n.targets)]
exec(compile(ast.Module(body=assignments,type_ignores=[]),str(getter_seed),'exec'),getter)
assert rel[0x4ac4b48] == 0x2c2e208
paths = [ROOT/'public/reference'/p for p in ['native-combat/map-property-cap-policy.json',
         'native-combat/mitigation.json','native-equipment/flat-pierce.json']]
caps,mitigation,flat = [json.loads(p.read_bytes()) for p in paths]
raw = bytes.fromhex(caps['capTable']['bytesHex']);assert sha(raw) == caps['capTable']['sha256']
assert not any(policy == 0 and prop == 8 for policy,prop,_,_ in [struct.unpack_from('<BB2xii',raw,152+i*12) for i in range(90)])
identity = next(e for e in mitigation['metadataEnums'] if e['value'] == 8)
assert identity['name'] == 'RES_FUNCEFT_MGCARMORHURT'
initial = dis(0x2fd11b4,0x30)
assert '2fd11c0: mov w2, #8' in initial
assert all(line in initial for line in ['2fd11c4: mov w3, wzr','2fd11c8: mov w4, wzr','2fd11d0: mov w5, wzr','2fd11d4: mov w6, wzr'])

def fixture(amount):
    v = VM()
    for _,a,n in getter['regions']:v.code(a,n)
    for a,b in getter['slots'].items():v.slot(a,b)
    prop,owner,actor,map_header,map_array = range(0x200000,0x205000,0x1000)
    def encode(n):return (((n&0xffffffff)>>19)|((n&0xffffffff)<<13))&0xffffffff
    v.w(prop+0x58,encode(amount));v.w(prop+0x60,encode(10000));v.w(prop+0x84,8)
    v.q(prop+0xa0,owner);v.w(prop+0xa8,7);v.w(owner+0xc,7);v.q(owner+0x10,actor)
    v.q(prop+0xd0,map_header);v.q(map_header,map_array)
    v.reg(UC_ARM64_REG_X0,prop);v.reg(UC_ARM64_REG_W1,1);v.reg(UC_ARM64_REG_W2,0)
    result = v.start(0x2c2e208)
    assert v.u.reg_read(UC_ARM64_REG_PC) == 0x100000 and result == amount
    return dict(input=dict(propertyId=8,baseRaw=0,extra54=0,flat58=amount,ratio60=10000,upper6c=0),getterTotal=result)

fixtures = [fixture(amount) for amount in [0,60,73,120]]
proof = dict(schemaVersion=1,authority='Original source zero initializer and whole ordinary Property8 ARM64 total getter on explicit encoded flat58 inputs; no target calls.',
    nativeImage=dict(sourceSha256=manifest['sourceSha256'],derivedSha256=manifest['derivedSha256']),
    dependencies=[dict(path=str(p.relative_to(ROOT)),sha256=sha(p.read_bytes())) for p in paths],
    property=dict(id=8,metadataIdentity=identity,baseRaw=0,growthRaw=0,functionRaw=0,dynamicRaw=0,selectedMap=20011,selectedPolicy=0,upperRaw=0),
    fixtures=fixtures,
    code=[dict(name='Property8 zero initializer',rva='0x2fd11b4',length=0x30,sha256=sha(data(0x2fd11b4,0x30)),bytesHex=data(0x2fd11b4,0x30).hex(),assembly=initial)],
    getterCode=[dict(name=name,rva=hex(a),length=n,sha256=sha(data(a,n))) for name,a,n in getter['regions']],
    originalRelativeRelocations=[dict(slotRva=hex(a),targetRva=hex(b)) for a,b in {0x4ac4b48:0x2c2e208,**getter['slots']}.items()],
    contract=['Property8 initializer is2FD11B4..11E0, with explicit propertyId8 andzero function/base/growth/dynamic arguments. Nearby2FD10F4 initializesProperty22 and is not this initializer.',
              'Selected map20011 policy0 has no Property8 cap row. upperRaw0 denotes no configured upper cap in this ordinary getter admission.',
              'Actual flat58 inputs0/60/73/120 produce exact total0/60/73/120 through whole2C2E208, baseline arithmetic, decoder, clamp and conversion-map miss. No result stubs or extra54 substitution.',
              'Flat-pierce.json independently binds item function25 grants to Property8 flat58. These getter fixtures close ordinary total input aggregation; final armor/damage application remains separate.'],
    limits=['Explicit ordinary neutral owner, ratio10000, no parent contribution, dynamic callback, property override, transform, observer, conversion match or other accumulator.',
            'No BuffContext158 flag value is inferred from this proof or AGE program absence. Cleared158 is an independent browser baseline admission.',
            'Historical bytes/configuration authenticate their retained source revision; no current native actor total, equipment lifecycle or damage observation is claimed.',
            'No new native capture, target invocation or Game edits.'])
path = ROOT/'public/reference/native-equipment/arcane-stats.json'
path.write_text(json.dumps(proof,indent=2)+'\n')
print(json.dumps(dict(proof=str(path),fixtures=len(fixtures),values=[f['getterTotal'] for f in fixtures])))
