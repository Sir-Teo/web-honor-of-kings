#!/usr/bin/env python3
"""Selected hero Property2 base/growth and whole current getter final68."""
from pathlib import Path
import hashlib,json,struct,sys
from unicorn import UC_HOOK_CODE
from unicorn.arm64_const import *
ROOT=Path(__file__).resolve().parents[2];REF=Path('/Users/teodev/Developer/hok-reference')
sha=lambda b:hashlib.sha256(b).hexdigest();s32=lambda n:(n+2**31)%2**32-2**31
seed=ROOT/'tools/extraction/build_native_critical_stats.py';ns={'__file__':str(seed)}
exec(compile(seed.read_text().split('roster_path =')[0],str(seed),'exec'),ns)
native=ns['ns'];manifest=native['manifest'];assert sha(Path(manifest['sourceElf']).read_bytes())==manifest['sourceSha256']
u,ensure,word,pointer,encode=[native[k]for k in ['u','ensure','word','pointer','encode']]
P,W,CB,VT,LEVEL,MAP,ARRAY,ACTOR,RET=[native[k]for k in ['PROP','WRAPPER','CALLBACK','VT','LEVEL','MAP','ARRAY','ACTOR','RETURN']]
sys.path.insert(0,str(REF/'recovered/angela-s3-particle-transform'));from core_code import dis,data,rel
roster_path=ROOT/'public/reference/native-roster/roster.json';roster=json.loads(roster_path.read_bytes());raw_path=REF/'volume-0/02cdbf7c50706834.bin';raw=raw_path.read_bytes();assert sha(raw)==roster['sources']['hero']['sourceSha256']
field_path=ROOT/'public/reference/native-roster/field-offset-validation.json';field_proof=json.loads(field_path.read_bytes());hero_fields=next(t for t in field_proof['types']if t['type']=='ResHeroCfgInfo');offsets=Path(hero_fields['captureReceipt']['output']).read_bytes();assert sha(offsets)==hero_fields['captureSha256']
fields=[]
for name,off in [('iBaseINT',0x6c),('iSpellGrowth',0x98)]:
    field=next(f for f in hero_fields['fields']if f['field']==name);assert field['tdrOffset']==off and field['registeredOffset']==off+8;fields.append(field)
cap_path=ROOT/'public/reference/native-combat/map-property-cap-policy.json';caps=json.loads(cap_path.read_bytes());cap_bytes=bytes.fromhex(caps['capTable']['bytesHex']);assert sha(cap_bytes)==caps['capTable']['sha256'];cap_rows=[struct.unpack_from('<BB2xii',cap_bytes,152+i*12)for i in range(90)];assert not any(prop==2 for policy,prop,upper,lower in cap_rows)
equipment_path=ROOT/'public/reference/native-equipment/profile.json';equipment=json.loads(equipment_path.read_bytes());application_path=ROOT/'public/reference/native-equipment/stat-application.json';application=json.loads(application_path.read_bytes());assert any(p['propertyId']==2 and p['nativeField']=='dwMagicAttack'and p['recordOffset']==120 for p in application['selector']['properties']);assert application['application']['ordinaryAccumulator']['readOffset']=='0x54'
raw_equipment=(REF/'volume-0'/(equipment['defaultTable']['sourceKey']+'.bin')).read_bytes();assert sha(raw_equipment)==equipment['defaultTable']['sha256']
items=[]
for ident in [1232,1231,1221]:
    item=next(r for r in equipment['rows']if r['id']==ident);assert item['matchesDefaultCategoryListAdmission'];value=struct.unpack_from('<i',raw_equipment,item['sourceByteOffset']+120)[0];assert value==item['raw']['dwMagicAttack'];items.append(dict(itemId=ident,name=item['name'],magicAttackExtra54=value,source=dict(row=item['sourceRow'],byteOffset=item['sourceByteOffset'])))
assert [r['magicAttackExtra54']for r in items]==[210,210,120]
rows=[];initializers=[]
for ident in [142,166,169]:
    hero=next(r for r in roster['heroes']if r['id']==ident);offset=hero['source']['byteOffset'];row=raw[offset:offset+960];base,growth=struct.unpack_from('<i',row,0x6c)[0],struct.unpack_from('<i',row,0x98)[0];assert(base,growth)==(0,0)
    rows.append(dict(heroId=ident,source=hero['source'],rowSha256=sha(row),baseRaw=base,growthRaw=growth))
    # Execute the exact original raw→static copies, then Property2 init window.
    raw_address,static,static_handle,value,vt=range(0x260000,0x265000,0x1000)
    for a in[raw_address,static,static_handle,value,vt]:ensure(a,4096);u.mem_write(a,bytes(4096))
    u.mem_write(raw_address,row);pointer(static_handle,static)
    for a,n in[(0x2a1c5c0,0x18),(0x2fd0dc4,0x2c)]:ensure(a,n);u.mem_write(a,data(a,n))
    u.reg_write(UC_ARM64_REG_X1,raw_address);u.reg_write(UC_ARM64_REG_X2,static_handle);u.emu_start(0x2a1c5c0,0x2a1c5d8,count=20)
    assert struct.unpack('<ii',u.mem_read(static+0x58,8))==(0,0)
    endpoint=RET+0x80;u.mem_write(endpoint,bytes.fromhex('c0035fd6'));pointer(value,vt);pointer(vt+0x108,endpoint);record=[]
    def hook(c,a,n,_):
        if a==endpoint:record.append(dict(propertyId=c.reg_read(UC_ARM64_REG_W2),base=c.reg_read(UC_ARM64_REG_W3),growth=c.reg_read(UC_ARM64_REG_W4),function=c.reg_read(UC_ARM64_REG_W5),argumentW6=c.reg_read(UC_ARM64_REG_W6),boundsLookupEnabled=c.reg_read(UC_ARM64_REG_W7),ninthBool=bool(c.mem_read(c.reg_read(UC_ARM64_REG_SP),1)[0])))
    handle=u.hook_add(UC_HOOK_CODE,hook)
    for r,n in[(UC_ARM64_REG_X19,value),(UC_ARM64_REG_X22,static),(UC_ARM64_REG_W20,0),(UC_ARM64_REG_SP,0x30fff0)]:u.reg_write(r,n)
    u.emu_start(0x2fd0dc4,0x2fd0df0,count=40);u.hook_del(handle)
    assert record==[dict(propertyId=2,base=0,growth=0,function=1,argumentW6=0,boundsLookupEnabled=1,ninthBool=False)]
    initializers.append(dict(heroId=ident,staticBase58=0,staticGrowth5c=0,initializer=record[0]))
def trunc(a,b):return (-1 if(a<0)!=(b<0)else 1)*(abs(a)//abs(b))
def fixture(extra,final=3000,level=1,base=0,growth=0,flat=0,ratio=10000,percent=0,post=0,upper=0):
    for a in[P,W,CB,VT,LEVEL,MAP,ARRAY,ACTOR]:u.mem_write(a,bytes(4096))
    values={0x48:base,0x4c:growth,0x54:extra,0x58:flat,0x60:ratio,0x64:percent,0x68:final,0x5c:post,0x6c:upper}
    for off,n in values.items():encode(P+off,n)
    word(P+0x84,2);pointer(P+0xa0,W);word(P+0xa8,7);pointer(P+0xb8,CB);pointer(P+0xd0,MAP)
    word(W+0xc,7);pointer(W+0x10,ACTOR);pointer(W+0x78,LEVEL);word(W+0x80,5);word(ACTOR+0x5c,1);word(LEVEL+0xc,5);encode(LEVEL+0x28,level)
    pointer(CB,VT);pointer(VT+0x10,0x3b07d08);pointer(CB+0x20,0x2fcf6dc);u.mem_write(CB+0x68,b'\1');pointer(MAP,ARRAY)
    for r,n in[(UC_ARM64_REG_X0,P),(UC_ARM64_REG_W1,1),(UC_ARM64_REG_W2,0),(UC_ARM64_REG_SP,0x30fff0),(UC_ARM64_REG_LR,RET)]:u.reg_write(r,n)
    u.emu_start(0x2c2e208,RET,count=20000);assert u.reg_read(UC_ARM64_REG_PC)==RET
    result=s32(u.reg_read(UC_ARM64_REG_W0));growth_term=trunc(s32(growth*(level-1)),10000);extra_term=trunc(s32(extra*ratio),10000)
    subtotal=s32(s32(s32(base+growth_term)+flat)+extra_term)
    inner=s32(trunc(subtotal*s32(10000+percent),10000)+post)
    if upper>=1:inner=min(upper,inner)
    expected=s32(trunc(inner*s32(10000+final),10000));expected=max(0,expected)
    if upper>=1:expected=min(upper,expected)
    assert result==expected,(values,result,expected)
    return dict(input=dict(propertyId=2,extra54=extra,finalRatio68=final,level=level,base48=base,growth4c=growth,flat58=flat,extraRatio60=ratio,percent64=percent,postFlat5c=post,upper6c=upper),growthTerm=growth_term,extraTerm=extra_term,subtotalBeforePercent64=subtotal,innerBeforeFinal68=inner,result=result)
if __name__=='__main__':
    fixtures=[fixture(extra,final,level)for extra in [0,210,211,330,420]for final in [0,3000]for level in [1,15]]
    fixtures += [fixture(5,ratio=3333),fixture(210,flat=100,percent=1000),fixture(0,base=1000000000),fixture(0,base=2147483647),fixture(214749),fixture(2147483647),fixture(-1),fixture(0,base=-1),fixture(210,final=-10000),fixture(210,final=2147483647),fixture(420,final=6000),fixture(0,base=100,growth=33333,level=4),fixture(420,upper=500),fixture(-100,final=-20000),fixture(600,final=-3000,upper=500),fixture(0,base=1000000000,final=2147483647)]
    assert [fixture(x)['result']for x in[210,211,330,420]]==[273,274,429,546]
    savant_path=ROOT/'public/reference/native-equipment/savant-ratio.json';assert savant_path.exists()
    deps=[roster_path,field_path,cap_path,equipment_path,application_path,savant_path,ROOT/'public/reference/native-combat/angela-stat-getter-branches.json']
    regions=[('Hero raw magical attack/growth copy',0x2a1c5c0,0x18),('Hero Property2 initializer source window',0x2fd0dc4,0x2c),('Source function1 callback total arithmetic',0x2fcf014,0x168),('Baseline final68 ordering',0x2c2e440,0x1fc)]
    proof=dict(schemaVersion=1,authority='Raw selected hero rows, registered relative field offsets, original copy/initializer windows and whole active-function1 dynamicCfg0 current Property2 getter. No target calls.',nativeImage=dict(sourceSha256=manifest['sourceSha256'],derivedSha256=manifest['derivedSha256']),dependencies=[dict(path=str(p.relative_to(ROOT)),sha256=sha(p.read_bytes()))for p in deps],heroFields=dict(fields=fields,offsetReceipt=hero_fields['captureReceipt']),source=dict(propertyId=2,base48=0,growth4c=0,upper6c=0,rows=rows),sourceHeroRows=rows,initializerFixtures=initializers,equipment=dict(field='dwMagicAttack',recordOffset=120,ordinaryAccumulator='extra54',items=items),selectedMap=20011,selectedPolicy=0,propertyId=2,baseRaw=0,growthRaw=0,upperRaw=0,property2CapRows=[],fixtures=fixtures,code=[dict(name=name,rva=hex(a),length=n,sha256=sha(data(a,n)),bytesHex=data(a,n).hex(),assembly=dis(a,n))for name,a,n in regions],getterCode=[dict(name=name,rva=hex(a),length=n,sha256=sha(data(a,n)))for name,a,n in native['regions']],
        contract=dict(source='Hero142/166/169 raw6C iBaseINT and98 iSpellGrowth are0/0, copied to static58/5C; original2FD0DC4 initializer passesProperty2,function1,base/growth. Supplied ordinary dynamicCfg0 callback reads current soullevel; selected growth0 makes these hero baselines level-independent.',
            formula='Source callback growthTerm=trunc(wrap32(growth4C*(level−1))/10000), extraTerm=trunc(wrap32(extra54*ratio60)/10000). Sum base/growth/flat58/extra with signed32 ADD, subtract reduction50, multiply by wrap32(10000+percent64) using signed64 SMULL, trunc10000, addpostFlat5C, apply positiveupper/nonzerolower bounds (no nonnegative clamp yet). Baseline then multiplies innerTotal by wrap32(10000+final68) using signed64 SMULL, trunc10000 and signed32 result, then applies Property2 nonnegative policy and bounds again.',
            selected='With selected base/growth0, ratio60=10000 and neutral remaining fields: finalAP=max(0,wrap32(trunc(trunc(wrap32(extra54*10000)/10000)*13000/10000))). Ordinary admitted equipment values avoid intermediate overflow;210→273,211→274,420→546. Earlier low32 multiply and staged truncation are still native behavior.',
            bounds='The retained cap table contains no Property2 row under any policy; selected map20011/policy0 upper0 disables the positive upper-cap branch. Property2 nonnegative clamp applies only AFTER final68; the function1 innerbounds helper has no implicit zero floor. Negativeinput−100/final68−20000 returnspositive100. Diagnostic supplied upper500 proves the ordinary getter applies it before and after final68; it is not a selected source cap.',
            distinction='fn62 changes finalRatio68, notpercent64/ratio60. Its3000 is a30% final multiplier for the admitted source. No UI35% assumption. Item extra54 belongs to the separate ordinary equipment path.',
            runtime='These source rows permit cache updates on equipment writes and actual62 Enter/Leave for the admitted three heroes. Current AP snapshots, other modifiers, nonzero dynamic configs and owner/observer/cap replacements remain caller admissions.'),
        fixtureContract=dict(actual=['Original raw-to-static copies and initializer instruction window','Whole getter2C2E208 through active function1 callback/dynamicCfg0/growth arithmetic/final68/clamp','Original encoded reads and final empty transformation map path; no getter result stubs'],endpoints=['Initializer virtual108 records exact original arguments; full property allocation is independently sourced.','Relocated prepared owner/currentlevel/provider and ordinary neutral callback/override/transform/conversion inputs.','Diagnostic base/growth/negative/overflow/upper values are not claims about selected hero row values.']),
        limits=['Historical field-offset registration does not establish live retained table equality; selected source bytes are independently hashed.','No new native capture or full equipment/AGE activation; function62 is independently proved.','No parent/converter/context override or other optional Property2 providers are admitted.','No Game/runtime edits or universal final damage claim.'])
    out=ROOT/'public/reference/native-combat/magical-attack-stats.json';out.write_text(json.dumps(proof,indent=2)+'\n');print(json.dumps(dict(proof=str(out),sha256=sha(out.read_bytes()),getterFixtures=len(fixtures),initializerFixtures=len(initializers))))
