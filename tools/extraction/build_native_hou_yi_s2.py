#!/usr/bin/env python3
"""Original Afterglow source graph, rows and conditional ordinary bonus-ATT amount."""
from pathlib import Path
import json,hashlib,struct,re
from elftools.elf.elffile import ELFFile
from capstone import Cs,CS_ARCH_ARM64,CS_MODE_ARM
from unicorn import Uc,UC_ARCH_ARM64,UC_MODE_ARM,UC_HOOK_CODE
from unicorn.arm64_const import *
ROOT=Path(__file__).resolve().parents[2];REF=Path('/Users/teodev/Developer/hok-reference');R=REF/'recovered';sha=lambda b:hashlib.sha256(b).hexdigest();load=lambda p:json.loads(p.read_text())
gpath=ROOT/'public/reference/native-combat/skill-damage-types.json';g=load(gpath);table=load(R/'boot-effect-rows.json')['ResSkillCombineCfgInfo'];raw=(REF/'volume-0/d87f9dff4a929959.bin').read_bytes();assert sha(raw)==g['table79']['sha256']==table['sourceSha256']
ids=[169200,169210,169220,169290,169291];rows=[]
for cid in ids:
 i,r=next((i,r)for i,r in enumerate(table['rows'])if r['iCfgID']==cid);off=152+i*1048;assert struct.unpack_from('<i',raw,off)[0]==cid
 rows.append({'id':cid,'rowIndex':i,'byteOffset':off,'sourceRowSha256':sha(raw[off:off+1048]),'rawRow':r})
for r in rows[:2]:
 f=r['rawRow']['astSkillFuncInfo_bytes']['elements'][0];assert f['nSkillFuncType']==1
 assert [p['iParam']for p in f['astSkillFuncParam_bytes']['elements']]==[0,240,0,0,0,0,0,0,5500]+[0]*10
 assert [p['iParam']for p in f['astSkillFuncGroup_bytes']['elements']]==[0,48]+[0]*17
 assert r['rawRow']['bGrowthType']==0 and r['rawRow']['iOverlayFadeRate']==0
skills=load(R/'tdr-decoded-candidates.json');skill=next(r for r in skills['ResSkillCfgInfo']['rows']if r['iCfgID']==16920);hero=next(r for r in skills['ResHeroCfgInfo']['rows']if r['dwCfgID']==169)
sourceTables={}
for tableName,rowId,idName in [('ResHeroCfgInfo',169,'dwCfgID'),('ResSkillCfgInfo',16920,'iCfgID')]:
 st=skills[tableName];tb=(REF/'volume-0'/(st['sourceKey']+'.bin')).read_bytes();assert sha(tb)==st['sourceSha256'];ri=next(i for i,r in enumerate(st['rows'])if r[idName]==rowId);off=152+ri*st['recordSize'];assert struct.unpack_from('<i',tb,off)[0]==rowId
 sourceTables[tableName]={'key':st['sourceKey'],'sha256':sha(tb),'recordSize':st['recordSize'],'rowIndex':ri,'rowByteOffset':off,'rowSha256':sha(tb[off:off+st['recordSize']])}
assert hero['astSkill_bytes']['elements'][2]['iSkillID']==16920 and hero['astSkill_bytes']['elements'][2]['bIsUsableZeroLevel']==0
keys=['4aad28cfd883b183','59820797ab9fa604','be54a710ac23ff12','3d0027bfcfedf8e7','bcced5a16e581a29','b6321fcea450fbb9','e702750c555fa566'];programs=[next(p for p in g['programs']if p['key']==k)for k in keys]
for p in programs:assert p['sourceSha256']==sha((REF/'volume-0'/(p['key']+'.bin')).read_bytes())
lib=R/'gamecore-live-executable/libGameCore-live-code.so';blob=lib.read_bytes();manifest=load(lib.parent/'manifest.json');assert sha(blob)==manifest['derivedSha256']
with lib.open('rb')as f:segments=[dict(s.header)for s in ELFFile(f).iter_segments()if s['p_type']=='PT_LOAD']
def data(a,n):
 s=next(s for s in segments if s['p_vaddr']<=a<a+n<=s['p_vaddr']+s['p_filesz']);o=s['p_offset']+a-s['p_vaddr'];return blob[o:o+n]
base=0x72faec6000;fresh={}
for name,a in [('param8-builder',0x412e6f0),('param8-property-consumer',0x2fe5038),('param8-property-getter',0x2c2e158),('param8-base-total-getters',0x2c2e19c)]:
 p=R/'hou-yi-s2'/(name+'.bin');b=p.read_bytes();j=load(p.with_suffix('.bin.json'));assert sha(b)==j['sha256']and int(j['address'],16)==base+a and b==data(a,len(b));fresh[name]={'receipt':j,'liveEqualsDerivedCode':True}
for name in ['param8-property-slot','param8-base-total-slots','param8-bonus-term-slot']:
 p=R/'hou-yi-s2'/(name+'.bin');b=p.read_bytes();j=load(p.with_suffix('.bin.json'));assert sha(b)==j['sha256']and b==p.with_name(name+'-end.bin').read_bytes();fresh[name]={'receipt':j,'bytesHex':b.hex(),'endRereadIdentical':True}
assert struct.unpack('<Q',bytes.fromhex(fresh['param8-property-slot']['bytesHex']))[0]-base==0x2c2e158
assert struct.unpack('<Q',bytes.fromhex(fresh['param8-bonus-term-slot']['bytesHex']))[0]-base==0x2fe5038
ss=struct.unpack('<3Q',bytes.fromhex(fresh['param8-base-total-slots']['bytesHex']));assert ss[0]-base==0x2c2e19c and ss[2]-base==0x2c2e208
cs=Cs(CS_ARCH_ARM64,CS_MODE_ARM);ranges=[]
for name,a,n in [('param8-payload-write',0x412e6e8,0x20),('bonus-stat-term',0x2fe5038,0x70),('total-minus-baseline-getter',0x2c2e158,0x44),('baseline-getter',0x2c2e19c,0x6c),('effective-total-getter',0x2c2e208,0xa0),('normal-amount-terms',0x2fea98c,0x88),('normal-amount-sum',0x2feacbc,0x28),('SetCollision-sector-case',0x2a77cc4,0x2e0)]:
 b=data(a,n);ranges.append({'name':name,'rva':hex(a),'length':n,'bytesHex':b.hex(),'sha256':sha(b),'instructions':[f'{i.address:x} {i.mnemonic} {i.op_str}'for i in cs.disasm(b,a)]})
# Tiny original-code host fixture: bound property getter and bonus term, with
# caller-supplied total/baseline read results. No target stat object is simulated.
u=Uc(UC_ARCH_ARM64,UC_MODE_ARM)
for a in [0x2c2e000,0x2fe5000,0x4ac4000]:u.mem_map(a,4096)
u.mem_write(0x2c2e158,data(0x2c2e158,0x44));u.mem_write(0x2fe5038,data(0x2fe5038,0x70));u.mem_map(0x40000000,0x10000);u.mem_map(0x50000000,0x10000)
def put(a,f,*v):u.mem_write(a,struct.pack(f,*v))
put(0x4ac4b28,'<Q',0x2c2e158);put(0x4ac4b38,'<Q',0x4000f004);put(0x4ac4b48,'<Q',0x4000f000)
actor=0x40001000;container=0x40002000;payload=0x40003000;prop=0x40004000
put(actor+0xc,'<I',7);put(actor+0x188,'<Q',container);put(container+0x150,'<Q',prop);put(payload+0x40,'<Q',actor);put(payload+0x48,'<I',7);put(payload+0x16c,'<i',5500)
prepared=[0,0]
def hook(cpu,a,n,d):
 if a in[0x4000f000,0x4000f004]:cpu.reg_write(UC_ARM64_REG_W0,prepared[0 if a==0x4000f000 else 1]&0xffffffff);cpu.reg_write(UC_ARM64_REG_PC,cpu.reg_read(UC_ARM64_REG_LR))
u.hook_add(UC_HOOK_CODE,hook);fixtures=[]
for total,baseline in [(0,0),(385,385),(500,385),(501,385),(384,385),(-1,0),(2147483647,-2147483648),(-2147483648,2147483647)]+[(i*117+385,385)for i in range(17)]:
 prepared[:]=[total,baseline]
 for r,v in [(UC_ARM64_REG_X0,0),(UC_ARM64_REG_X1,payload),(UC_ARM64_REG_LR,0x4000ff00),(UC_ARM64_REG_SP,0x5000f000),(UC_ARM64_REG_FPCR,0)]:u.reg_write(r,v)
 u.emu_start(0x2fe5038,0x4000ff00,count=10000);q=u.reg_read(UC_ARM64_REG_X0);q=q-(1<<64)if q>>63 else q
 bonus=(total-baseline)&0xffffffff;bonus=bonus-(1<<32)if bonus>>31 else bonus
 want=abs(bonus*5500)//10000*(-1 if bonus<0 else 1);assert q==want
 fixtures.append({'preparedEffectivePhysicalAttack':total,'preparedBaselinePhysicalAttack':baseline,'nativeBonusCount':bonus,'coefficient':5500,'nativeTerm':q})
deps={}
for name in ['angela-s1-amount','angela-growth-policy','hurt-hp-units','angela-s1-hit-filters','angela-s2-collision-policy']:
 path=ROOT/'public/reference/native-combat'/(name+'.json');deps[name]={'url':'/reference/native-combat/'+name+'.json','sha256':sha(path.read_bytes())}
proof={'schemaVersion':1,'authority':'Original12.1.1.6 tables/action programs + retained source-equal GameCore code + bounded passive slot guards and host original arithmetic. No cast/active actor state observed.','skillId':16920,'sourceGraph':{'url':'/reference/native-combat/skill-damage-types.json','sha256':sha(gpath.read_bytes())},'table79':g['table79'],'sourceTables':sourceTables,'dependencies':deps,'skillRow':skill,'hero169SkillSlot2':hero['astSkill_bytes']['elements'][2],'rows':rows,'programs':programs,'edges':[e for e in g['edges']if e['from']in['program:'+k for k in keys]+['combine:'+str(i)for i in ids]],'nativeCode':ranges,'freshDispatchEvidence':fresh,'codeImage':{'path':str(lib),'sha256':sha(blob),'nonAtomicRetainedRuntimeCode':True},'damage':{'combineIds':[169200,169210],'configuredDamageType':1,'flat':240,'flatGrowth':48,'bonusPhysicalCoefficient':5500,'basis':10000,'formula':'240+48*(resolvedOrdinarySlotLevel-1)+trunc64(signed32(effectiveProperty1-baselineProperty1)*5500/10000)','consumer':'Param8→hurt16c at412e704; term2fe5038 reads valid actor40/gen48→ActorRoot188/property1 alias150→slot4ac4b28→2c2e158. Getter invokes total4ac4b48→2c2e208 withselector1 and baseline4ac4b38→2c2e19c, SUBW; term then signed64 coefficient product/trunc10000. Normal amount sum adds this returned term via4aecad0.','ordinaryLevel':'Source hero169 slot2 bIsUsableZeroLevel0 and common original constructor/providergrowth policy give slot10 unchanged under wrappedflag0; no native maximum learned rank claimed.','conditions':['Unchanged original source rows/context; effective overlay multiplier1; no dynamic parameter/level replacement.','Valid attacker property1 object and actual same effective/baseline getter results, not assumed totalATT as bonus.','Ordinary unsplit/nooptional keyed additions/outer multiplier1, target/output/armor/crit/shield hooks separate.','One amount per admitted source combine; do not invent total hit count.']},'authoredTimeline':{'rootDeclaredMs':1500,'childSpawnAtRootMs':250,'childDeclaredMs':1000,'hitChildWindowMs':[500,700],'nominalRootHitWindowMs':[750,950],'interpretation':'Sum of authored child-start offset and child event times, not a fixed observed cast latency. Native scheduler firstupdate/action-speed/cancellation context remains required.','movementForbidWindowsRootMs':[[0,250],[250,350],[350,600]]},'configuredGeometry':{'shapeEventType':2,'requestedRuntimeKind':3,'outer':{'actorId':2,'radiusRaw':3000,'heightRaw':10000,'degree':360,'rotation':0},'inner':{'actorId':3,'radiusRaw':1500,'heightRaw':10000,'degree':360,'rotation':0},'positionReference':'_TargetPos','intersectionNotYetAdmitted':True,'sourceCase':'SetCollision eventtype2 switch2a77cc4 requests runtimekind3. SectorRadiuscc→shape84, SectorInnerRadiusd0→88, Heightd4→94, Degreed8→8c, Rotationdc→90 with source growth/ratio conditions retained.'},'configuredHitPolicy':{'triggerIntervalMs':300,'perTargetAcceptedLimit':1,'candidateBudget':32,'filterOrgan':True,'triggerBullet':True,'outerDamage':169200,'innerAdditionalDamage':169210,'outerAux':169291,'innerAux':169290,'preImpactAux':169220,'sameAmountDistinctCombines':True,'acceptedHitNotGuaranteed':True},'controls':{'outerCombine':169291,'innerCombine':169290,'rowDurationMs':2000,'ageProgramDeclaredMs':5000,'functionType':7,'rawAmount':1250,'rawGrowth':250,'rawMode':1,'rawParam10':11002,'effectiveSlowPercentNotAdmitted':True,'reason':'Generic DEC-MOVESPD amount/group/controller branch and overlapping inner/outer arbitration require independent consumer proof. Row duration and AGE event duration are distinct.'},'hostBonusTermFixtures':fixtures,'hostFixturePolicy':'Original term/getter instructions; only effective/baseline property reads supplied as explicit host scalars. Not an actual actor-stat capture.','limits':['Full target selection/aim range clamp/SpawnBullet context dispatch and _TargetPos propagation are not an observed cast.','Configured full360 sectors do not admit guessed circle-only native collision; effective shape update/numericratio, target shape, height/center/cell queries remain separate.','Two distinct configured damage paths can overlap; successful dispatch, per-event history and actual target state remain gates.','Slow percentages/arbitration and pre-impact function75 reveal behavior remain raw until native consumers are joined.','Code is original12.1.1.6; passive process startup includes7diff. Selected original table identity/unchanged-source execution is explicit, not an activecast claim.','No Game/target/UI edits; audio work ceased under core-gameplay scope.']}
out=ROOT/'public/reference/native-combat/hou-yi-s2.json';out.write_text(json.dumps(proof,indent=2)+'\n');digest=sha(out.read_bytes());module=ROOT/'src/native-hou-yi-s2.ts'
if module.exists():module.write_text(re.sub(r"sha256:'[0-9a-f]{64}'","sha256:'"+digest+"'",module.read_text(),count=1))
print(out,digest)
