#!/usr/bin/env python3
"""Void Staff function60→Property34, original add/remove and total getter."""
from pathlib import Path
import ast, hashlib, json, struct
from unicorn.arm64_const import *

ROOT = Path(__file__).resolve().parents[2]
REF = Path('/Users/teodev/Developer/hok-reference')
sha = lambda b: hashlib.sha256(b).hexdigest()
seed = ROOT/'tools/extraction/build_native_critical_hit.py'
ns = {'__file__':str(seed)}
exec(compile(seed.read_text().split("if __name__=='__main__':")[0],str(seed),'exec'),ns)
VM,data,dis,rel,manifest = [ns[k] for k in ['VM','data','dis','rel','manifest']]
getter_seed = ROOT/'tools/extraction/build_native_stat_getter_branches.py'
getter = {}
getter_tree = ast.parse(getter_seed.read_text())
getter_assignments = [n for n in getter_tree.body if isinstance(n,ast.Assign) and any(isinstance(t,ast.Name) and t.id in ['regions','slots'] for t in n.targets)]
exec(compile(ast.Module(body=getter_assignments,type_ignores=[]),str(getter_seed),'exec'),getter)

paths = [ROOT/'public/reference'/p for p in ['native-equipment/profile.json','native-equipment/boot-effects.json',
         'native-combat/map-property-cap-policy.json','native-combat/mitigation.json']]
catalog,boots,caps,mitigation = [json.loads(p.read_bytes()) for p in paths]
raw = (REF/'volume-0/d87f9dff4a929959.bin').read_bytes()
assert sha(raw) == boots['sourceTable']['sha256']
table = json.loads((REF/'recovered/boot-effect-rows.json').read_bytes())['ResSkillCombineCfgInfo']['rows']
index,row = next((i,r) for i,r in enumerate(table) if r['iCfgID'] == 912310)
offset = 152+index*1048
assert struct.unpack_from('<I',raw,offset)[0] == 912310
functions = row['astSkillFuncInfo_bytes']['elements']
params = [p['iParam'] for p in functions[0]['astSkillFuncParam_bytes']['elements']]
assert functions[0]['nSkillFuncType'] == 60 and params == [0,4500]+[0]*17
assert not any(p['iParam'] for p in functions[0]['astSkillFuncGroup_bytes']['elements'])
assert all(f['nSkillFuncType'] == -1 for f in functions[1:])
fn60 = {r['iCfgID'] for r in table if any(f['nSkillFuncType'] == 60 for f in r['astSkillFuncInfo_bytes']['elements'])}
admitted = [r for r in catalog['rows'] if r['matchesDefaultCategoryListAdmission']]
matches = [(r,e['value']) for r in admitted for e in r['effects']['nonzeroElements'] if e['value']['dwID'] in fn60]
group = [(r,e['value']) for r in admitted for e in r['effects']['nonzeroElements'] if e['value']['wUniquePassiveGroup'] == 1231]
assert [(r['id'],e['dwID'],e['wUniquePassiveGroup']) for r,e in matches] == [(1231,912310,1231)]
assert [(r['id'],e['dwID']) for r,e in group] == [(1231,912310)]
item = matches[0][0]
capbytes = bytes.fromhex(caps['capTable']['bytesHex']);assert sha(capbytes) == caps['capTable']['sha256']
assert not any(policy == 0 and prop == 34 for policy,prop,_,_ in [struct.unpack_from('<BB2xii',capbytes,152+i*12) for i in range(90)])
assert any(e['value'] == 34 and e['name'] == 'RES_PROPERTY_MGCARMORHURT_RATE' for e in mitigation['metadataEnums'])

capture_path = REF/'recovered/current-tutorial/lian-po-amount-methods-1028-b/schemas.json'
capture = json.loads(capture_path.read_bytes());assert capture['stableUsedBytes']
cls = next(c for c in capture['classes'] if c['className'] == 'SGSkill::SkillFuncPropertyDelegator')
method = next(m for m in cls['methods'] if m['functionType'] == 60)
assert method['methodIndex'] == 24 and int(method['callbackRva'],16) == 0x4313700
receipts = []
for name in ['SkillFuncPropertyDelegator-method-24','SkillFuncPropertyDelegator-attribute-24']:
    c = next(c for c in capture['captures'] if c['name'] == name)
    b = Path(c['receipt']['output']).read_bytes();assert sha(b) == c['receipt']['sha256']
    receipts.append(dict(name=name,receipt=c['receipt'],bytesHex=b.hex()))
assert struct.unpack_from('<Q',bytes.fromhex(receipts[0]['bytesHex']),104)[0] == 0x72faec6000+0x4313700
assert struct.unpack_from('<II',bytes.fromhex(receipts[1]['bytesHex']),8) == (1,60)
links = {0x4bee460:0x43136a0,0x4bee328:0x430ed80,0x4bee310:0x430e710,
         0x4ac4c48:0x2c2f8d0,0x4ac4c58:0x2c2f9b4,0x4ac4a78:0x2c2cc44,0x4ac4b48:0x2c2e208,
         0x4aeb6c0:0x2fcc514,0x4aeb6d0:0x2fcc55c,0x4aebcd8:0x2fd1b3c,
         0x4ac4b28:0x2c2e158,0x4ac4b38:0x2c2e19c}
assert all(rel[a] == b for a,b in links.items())
regions = [('Registered function60',0x43136a0,0x6c),('Whole generic property handler',0x430ed80,0x520),
           ('Whole modifier amount helper',0x430e710,0x670),('Flat58 add/remove',0x2c2f8d0,0x1c8),
           ('Encoded flat58 setter',0x2c2cc44,0x220),('Property34 zero initializer',0x2fd0f4c,0x30),
           ('Source optional HP getter wrappers',0x2fcc514,0xb0),('Source HP maximum property getter',0x2fd1b3c,0x18),
           ('Source baseline and effective property getters',0x2c2e158,0xb0)]

def fixture(initial=0,source_stats=False):
    v = VM()
    for _,a,n in regions:v.code(a,n)
    for _,a,n in getter['regions']:v.code(a,n)
    for a,b in {**getter['slots'],**links}.items():v.slot(a,b)
    context,actor,values,prop,zero_prop,owner,map_header,map_array = range(0x200000,0x208000,0x1000)
    def encoded(address,value):
        value &= 0xffffffff;v.w(address,((value>>19)|(value<<13))&0xffffffff)
    def decoded(address):
        value = v.read(address)&0xffffffff;value = ((value>>13)|(value<<19))&0xffffffff
        return value-2**32 if value&2**31 else value
    v.q(context,actor);v.w(context+8,7);v.w(actor+0xc,7)
    v.q(actor+0x188,values);v.w(actor+0x190,8);v.w(values+0xc,8)
    if source_stats:v.q(context+0x18,actor);v.w(context+0x20,7)
    for ident in range(1,65):
        for delta in [0x108,0x120]:v.q(values+ident*48+delta,zero_prop)
    for delta in [0x108,0x120]:v.q(values+34*48+delta,prop)
    for p in [prop,zero_prop]:
        encoded(p+0x60,10000);v.w(p+0x84,34)
        v.q(p+0xa0,owner);v.w(p+0xa8,9);v.q(p+0xd0,map_header)
    encoded(prop+0x58,initial)
    v.w(owner+0xc,9);v.q(owner+0x10,actor);v.q(map_header,map_array)
    v.stub(0x4a4ea60,lambda m:None);v.stub(0x4a4e9c0,lambda m:None)
    v.stub(0x4a4e9e8,lambda m:m.reg(UC_ARM64_REG_W0,0))
    v.stub(0x4addec8,lambda m:m.reg(UC_ARM64_REG_W0,params[m.u.reg_read(UC_ARM64_REG_W1)]))
    result = []
    for phase in [0,2]:
        v.w(context+0x110,phase);v.reg(UC_ARM64_REG_X0,context)
        accepted = v.start(0x4313700)
        v.reg(UC_ARM64_REG_X0,prop);v.reg(UC_ARM64_REG_W1,1);v.reg(UC_ARM64_REG_W2,0)
        total = v.start(0x2c2e208)
        result.append(dict(phase=phase,handlerReturn=accepted,flat58=decoded(prop+0x58),getterTotal=total,savedContext114=v.read(context+0x114)))
    assert [r['flat58'] for r in result] == [initial+4500,initial]
    assert [r['getterTotal'] for r in result] == [max(0,initial+4500),max(0,initial)]
    return dict(initialFlat58=initial,validSourceStatHandle=source_stats,steps=result)

fixtures = [fixture(value,valid) for value in [0,500,-500] for valid in [False,True]]
proof = dict(schemaVersion=1,authority='Retained typed native callback/configuration and complete original ARM64 modifier handler, amount, add/remove, setter and total getter fixtures; no target calls.',
    nativeImage=dict(sourceSha256=manifest['sourceSha256'],derivedSha256=manifest['derivedSha256']),
    dependencies=[dict(path=str(p.relative_to(ROOT)),sha256=sha(p.read_bytes())) for p in paths],
    item=dict(id=1231,name=item['name'],sourceRow=item['sourceRow'],sourceByteOffset=item['sourceByteOffset'],effectCombineId=912310,uniqueGroup=1231),
    sourceRow=dict(nativeTableId=79,sha256=sha(raw),sourceRow=index,byteOffset=offset,rowSha256=sha(raw[offset:offset+1048]),prefab=row['strIdPrefab']['text'],duration=row['iDuration'],functionType=60,parameters=params,growth=[0]*19),
    registration=dict(family=cls['className'],methodIndex=24,functionType=60,callbackRva='0x4313700',captures=receipts),
    originalRelativeRelocations=[dict(slotRva=hex(a),targetRva=hex(b)) for a,b in links.items()],fixtures=fixtures,
    getterRelativeRelocations=[dict(slotRva=hex(a),targetRva=hex(b)) for a,b in getter['slots'].items()],
    code=[dict(name=name,rva=hex(a),length=n,sha256=sha(data(a,n)),bytesHex=data(a,n).hex(),assembly=dis(a,n)) for name,a,n in regions],
    getterCode=[dict(name=name,rva=hex(a),length=n,sha256=sha(data(a,n))) for name,a,n in getter['regions']],
    contract=['Function60→4313700→4BEE460=43136A0→4BEE328=430ED80 suppliesProperty34,add=true. RowParam0=0 selects flat58, Param1=4500 adds4500 on enter and removes saved context114 on phase2.',
              'Actor188+34*48+108 selects Property34 object. Whole original total getter returns4500 from neutral base/growth/function/dynamic and4500flat58; this is a percent-penetration basis-point value, not a percent64 multiplier.',
              'Property34 initializer2FD0F4C supplieszero base/growth/function/dynamic. Map20011 policy0 has no Property34 cap row; no upper clamp is invented.',
              'Typed admitted catalog scan finds only VoidStaff1231 with function60 and only1231 in unique group1231. Existing generic nonzero-group sorting/activation proof enables one effect; duplicate VoidStaff effects do not add multiple4500 contributions.'],
    fixtureContract=dict(actual='Original function60, full generic handler and amount helper, actual encoded flat58 add/remove/setter, whole total getter and its decoder/clamp/conversion-map miss.',
        externalEndpoints=['Row parameter getter returns exact authenticated zero-growth values.','Debug/log hooks disabled.'],
        actors='Prepared valid generation handles, no property hooks/observers, no parent/transform/conversion contributions. Source-stat handle is separately tested absent and present with neutral actual getters.'),
    limits=['Historical callbacks and source tables authenticate their captured revisions; current live actor/equipment state is not observed.',
            'Generic group precedence is inherited from boot-effects.json; no purchase, passive callback timing or actual live inventory transition is asserted.',
            'Actual armor-stage application and final damage/HP remain in separate mitigation proofs. No unqualified total damage multiplier claim.',
            'No Game edits, new native capture or target invocation.'])
path = ROOT/'public/reference/native-equipment/percent-pierce.json'
path.write_text(json.dumps(proof,indent=2)+'\n')
profile = dict(proofUrl='/reference/native-equipment/percent-pierce.json',proofSha256=sha(path.read_bytes()),propertyId=34,baseRaw=0,upperRaw=0,itemId=1231,combineId=912310,uniqueGroup=1231,amountRaw=4500)
(ROOT/'src/browser-percent-pierce-profile.ts').write_text('// Generated by tools/extraction/build_native_equipment_percent_pierce.py.\nexport const BROWSER_PERCENT_PIERCE_PROFILE = '+json.dumps(profile,indent=2)+' as const;\n')
print(json.dumps(dict(proof=str(path),fixtures=len(fixtures))))
