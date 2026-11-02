#!/usr/bin/env python3
"""Partial antiheal equipment producer proof; trigger/recipient remain unresolved."""
from pathlib import Path
import ast, hashlib, json, math, struct, sys
from unicorn.arm64_const import *

ROOT = Path(__file__).resolve().parents[2]
REF = Path('/Users/teodev/Developer/hok-reference')
sha = lambda b: hashlib.sha256(b).hexdigest()
seed = ROOT/'tools/extraction/build_native_critical_hit.py'
ns = {'__file__':str(seed)}
exec(compile(seed.read_text().split("if __name__=='__main__':")[0],str(seed),'exec'),ns)
VM, data, dis, rel, manifest = [ns[k] for k in ['VM','data','dis','rel','manifest']]
sys.path.insert(0,str(ROOT/'tools/extraction'))
from decode_age_actions import header
# Reuse the established source path hash and registered AGE value decoder only.
parser = ROOT/'tools/extraction/build_native_skill_damage_profile.py'
tree = ast.parse(parser.read_text())
for name in ['key','value']:
    node = next(n for n in tree.body if isinstance(n,ast.FunctionDef) and n.name == name)
    exec(compile(ast.Module(body=[node],type_ignores=[]),str(parser),'exec'),globals())

paths = [ROOT/'public/reference/native-equipment'/n for n in ['profile.json','boot-effects.json']]
equipment, boots = [json.loads(p.read_bytes()) for p in paths]
application_path = ROOT/'public/reference/native-equipment/stat-application.json'
application = json.loads(application_path.read_bytes())
assert application['application']['ordinaryAccumulator']['propertyLookup'] == 'ActorRoot+188+propertyId*48+108'
assert 0x108+35*48 == 0x798
mitigation_path = ROOT/'public/reference/native-combat/mitigation.json'
mitigation = json.loads(mitigation_path.read_bytes())
battle = (REF/'volume-0/2903ea52db98459f.bin').read_bytes()
assert sha(battle) == mitigation['table']['sha256']
assert mitigation['configurationInstallation']['selectedRowId'] == 1 and battle[152+0x4a] == 1
paths += [application_path,mitigation_path]
raw = (REF/'volume-0/d87f9dff4a929959.bin').read_bytes()
assert sha(raw) == boots['sourceTable']['sha256'] == '7c9d730f7404faa8c88a44f9f92863c576bf3883c4d5ed06485c1950091c3052'
rows = json.loads((REF/'recovered/boot-effect-rows.json').read_bytes())['ResSkillCombineCfgInfo']['rows']
selected = []
for ident in [911300,911301,911302,911303]:
    index,row = next((i,r) for i,r in enumerate(rows) if r['iCfgID'] == ident)
    offset = 152+index*1048
    assert struct.unpack_from('<I',raw,offset)[0] == ident
    funcs = [dict(index=i,type=f['nSkillFuncType'],parameters=[p['iParam'] for p in f['astSkillFuncParam_bytes']['elements']],growth=[p['iParam'] for p in f['astSkillFuncGroup_bytes']['elements']]) for i,f in enumerate(row['astSkillFuncInfo_bytes']['elements']) if f['nSkillFuncType'] >= 0]
    assert len(funcs) == 1 and not any(funcs[0]['growth'])
    expected = {911300:(33,[911301,1]+[0]*17),911302:(33,[911303,30]+[0]*17),911301:(64,[1,-3500,0,0,-3500]+[0]*14),911303:(64,[1,-3500,0,0,-3500]+[0]*14)}[ident]
    assert (funcs[0]['type'],funcs[0]['parameters']) == expected
    selected.append(dict(id=ident,sourceRow=index,byteOffset=offset,rowSha256=sha(raw[offset:offset+1048]),prefab=row['strIdPrefab']['text'],fields={k:v for k,v in row.items() if not isinstance(v,dict)},functions=funcs))
items = []
for ident in [11210,12211]:
    row = next(r for r in equipment['rows'] if r['id'] == ident)
    assert row['matchesDefaultCategoryListAdmission']
    effects = [e['value'] for e in row['effects']['nonzeroElements']]
    assert [(e['dwID'],e['wUniquePassiveGroup']) for e in effects] == [(911300,1130),(911302,11301)]
    items.append(dict(id=ident,name=row['name'],sourceRow=row['sourceRow'],byteOffset=row['sourceByteOffset'],effects=effects))

schema_path = REF/'android-runtime/age-damage-schemas/schemas.json'
schemas = {s['eventTypeHash']:s for s in json.loads(schema_path.read_bytes())['classes']}
programs = []
for row in selected:
    logical = row['prefab']; k = key('/RawAssets/Shared/'+logical+'.bytes')
    body = (REF/'volume-0'/(k+'.bin')).read_bytes(); h = header(body); tracks = []
    for t in h['tracks']:
        schema = schemas.get(t['typeHash']); events = []
        for e in t['events']:
            props = []
            for q in e['properties']:
                encoded = bytes.fromhex(q['rawHex'])
                p = dict(propertyIndex=q['propertyIndex'],byteOffset=q['byteOffset'],rawHex=q['rawHex'])
                if schema:
                    field = schema['properties'][q['propertyIndex']]
                    p.update(name=field['name'],nativeType=field['nativeValueTypeName'],value={'reference':q.get('referenceName')} if encoded[0] else value(field['nativeValueTypeName'],encoded[1:]))
                props.append(p)
            events.append(dict(index=e['index'],startMs=e['startRaw'],durationMs=e['durationRaw'],properties=props))
        tracks.append(dict(index=t['index'],typeHash=t['typeHash'],eventClass=schema['eventClass'] if schema else None,enabled=t['enabled'],conditions=t['conditions'],kind=t['kind'],flags=t['flags'],events=events))
    programs.append(dict(combineId=row['id'],logicalPath=logical,key=k,sha256=sha(body),bytes=len(body),durationMs=h['durationRaw'],tracks=tracks))

capture_path = REF/'recovered/current-tutorial/lian-po-amount-methods-1028-b/schemas.json'
captures = json.loads(capture_path.read_bytes()); assert captures['stableUsedBytes']
bindings = []
for family,ft,index,callback in [('SkillFuncHurtDelegator',33,7,0x4134980),('SkillFuncPropertyDelegator',64,29,0x4313ba8)]:
    cls = next(c for c in captures['classes'] if c['className'] == 'SGSkill::'+family)
    method = next(m for m in cls['methods'] if m['methodIndex'] == index)
    assert method['functionType'] == ft and int(method['callbackRva'],16) == callback
    receipts = []
    for name in [f'{family}-method-{index}',f'{family}-attribute-{index}']:
        cap = next(c for c in captures['captures'] if c['name'] == name)
        b = Path(cap['receipt']['output']).read_bytes(); assert sha(b) == cap['receipt']['sha256']
        receipts.append(dict(name=name,receipt=cap['receipt'],bytesHex=b.hex()))
    method_bytes = bytes.fromhex(receipts[0]['bytesHex']); attr_bytes = bytes.fromhex(receipts[1]['bytesHex'])
    assert struct.unpack_from('<Q',method_bytes,104)[0] == 0x72faec6000+callback
    assert struct.unpack_from('<II',attr_bytes,8) == (1,ft)
    bindings.append(dict(family=cls['className'],functionType=ft,methodIndex=index,callbackRva=hex(callback),captures=receipts))

links = {0x4be0300:0x4134920,0x4be0308:0x413498c,0x4a4a960:0x22cb084,0x4bee480:0x4313830,
         0x4ac4c78:0x2c2fb84,0x4ac4c88:0x2c2fd28,0x4ac4aa8:0x2c2d268,0x4ac4af8:0x2c2dcb8,0x4bdadb0:0x40d46cc}
assert all(rel[a] == b for a,b in links.items())
regions = [('Registered function33',0x4134920,0x6c),('Optional function33 special path',0x413498c,0x68),
           ('Generic event33 context registration',0x22cb084,0x198),('Function64 add/remove',0x4313830,0x384),
           ('Percent add/remove helpers',0x2c2fb84,0x47c),('Percent64 setter',0x2c2d268,0x220),
           ('Finalratio68 setter',0x2c2dcb8,0x220),('Encoded integer decoder',0x40d46cc,12)]

def modifier_fixture():
    v = VM()
    for _,a,n in regions: v.code(a,n)
    for a,b in links.items(): v.slot(a,b)
    context,actor,values,prop = 0x200000,0x201000,0x202000,0x203000
    v.q(context,actor);v.w(context+8,7);v.w(actor+0xc,7)
    v.q(actor+0x188,values);v.w(actor+0x190,8);v.w(values+0xc,8);v.q(values+0x798,prop)
    v.u.mem_write(prop+0x94,b'\1') # Explicit additive property fixture, no callbacks/observers.
    v.q(0x49afff0,0x204000);v.q(0x204000,0x205000);v.q(0x205000,0x206000)
    v.q(0x206358,0x207000);v.q(0x207728,0x208000);v.u.mem_write(0x20804a,b'\1')
    v.stub(0x4a4ea60,lambda m:None);v.stub(0x4a4e9e8,lambda m:m.reg(UC_ARM64_REG_W0,0))
    params = [1,-3500,0,0,-3500]+[0]*14
    v.stub(0x4addec8,lambda m:m.reg(UC_ARM64_REG_W0,params[m.u.reg_read(UC_ARM64_REG_W1)]))
    def decoded(offset):
        n = struct.unpack('<I',v.u.mem_read(prop+offset,4))[0]
        n = ((n>>13)|(n<<19))&0xffffffff
        return n-2**32 if n&2**31 else n
    result = []
    for phase in [0,2]:
        v.w(context+0x110,phase);v.reg(UC_ARM64_REG_X0,context)
        accepted = v.start(0x4313ba8)
        result.append(dict(phase=phase,returnValue=accepted,percent64=decoded(0x64),ratio68=decoded(0x68)))
    assert [r['percent64'] for r in result] == [-3500,0] and all(r['ratio68'] == 0 for r in result)
    return dict(steps=result,sourceFlag4A=1,property94Additive=True,actual='Whole original64 and percent add/remove/setter/decoder functions.',externalEndpoints=['Parameter reader returns exact selected child row.','Debug/log hooks disabled.'],limits=['Prepared valid generation handles; no real item proc or target actor observed.','Property slot798 supplied explicitly; event33 target selection is not reconstructed.','No property observers or runtime replacement contributions.'])

fixtures = [modifier_fixture()]
negative_range = dis(0x2fe4f30,0x2c000)
assert not any(needle in line for line in negative_range for needle in ['mov w1, #0x21','mov w2, #0x21','mov w3, #0x21'])
out = dict(schemaVersion=1,status='partial-source-proof-trigger-unresolved',authority='Exact retained table/program bytes, registered callbacks and original ARM64 modifier fixtures; no target calls.',
    nativeImage=dict(sourceSha256=manifest['sourceSha256'],derivedSha256=manifest['derivedSha256']),
    dependencies=[dict(path=str(p.relative_to(ROOT)),sha256=sha(p.read_bytes())) for p in paths],
    table79=dict(sha256=sha(raw),recordSize=1048,rows=selected),items=items,programs=programs,
    registeredCallbacks=bindings,registeredCaptureManifestSha256=sha(capture_path.read_bytes()),ageSchemaSha256=sha(schema_path.read_bytes()),
    originalRelativeRelocations=[dict(slotRva=hex(a),targetRva=hex(b)) for a,b in links.items()],
    code=[dict(name=name,rva=hex(a),length=n,sha256=sha(data(a,n)),bytesHex=data(a,n).hex(),assembly=dis(a,n)) for name,a,n in regions],fixtures=fixtures,
    findings=['Both admitted items install roots911300/911302 in unique groups1130/11301. Function33 parameters reference children911301/911303 with opaque masks1/30.',
              'Root AGE programs run SkillFuncDuration33; child programs run SkillFuncDuration64. Child row duration2500 differs from authored3000; no wall-clock duration equivalence asserted.',
              'Child FilterTargetType controls its particle track only; its SkillFuncDuration64 track has no AGE condition.',
              'Registered33→4134980→4134920 registers context+168 under event33 through22CB084. Optional413498C exits for exact Param10=0.',
              'Registered64→4313BA8→4313830: with installed4A1 and Param0=1, adds/removes Param1=-3500 through Property35 slot798 (108+35*48) percent64. Param5=0 contributes no ratio68; Param6=0 skips controllerstate30. Param4=-3500 only affects context124 bookkeeping on this flag branch.',
              'Flag4A0 legacy branch also modifies slots2B8/2E8/8B8; it is not the selected installed flag branch. No Property16/32 write exists in this64 body.'],
    unresolved=['Exact BuffExtraEffectUnit callback/vtable/constructor remains unbound.','Mask1 versus30 trigger meaning and actual child recipient are unresolved; no damage/basic/skill proc policy is admitted.','Buff overlap/refresh/remove scheduling, final healing amount and live item effects remain separate.'],
    boundedSearch=dict(rangeStart='0x2fe4f30',length=0x2c000,query='mov w1/w2/w3,#0x21',matches=0,limit='Only direct immediate event33 arguments in this HurtComponent interval; indirect dispatch and other regions remain unsearched.'),
    limits=['Partial proof only; does not authorize enabling the item passive.','Named BuffExtraEffectUnit exists in retained class-name inventory, but its callback was not positively recovered.','No blanket35% reduction for regeneration, recovery, lifesteal or every healing channel.','No live target invocation, new native capture, runtime edit or mutation of historical proof.'])
path = ROOT/'public/reference/native-equipment/healing-reduction.json'
path.write_text(json.dumps(out,indent=2)+'\n')
print(json.dumps(dict(proof=str(path),items=len(items),rows=len(selected),programs=len(programs),fixtures=len(fixtures))))
