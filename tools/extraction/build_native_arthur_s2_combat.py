from pathlib import Path
import struct,json
from elftools.elf.elffile import ELFFile
from unicorn import *
from unicorn.arm64_const import *
f=open('/Users/teodev/Developer/hok-reference/recovered/gamecore-live-executable/libGameCore-live-code.so','rb');e=ELFFile(f);segs=[dict(s.header)for s in e.iter_segments()if s['p_type']=='PT_LOAD'];rs={r['r_offset']:r['r_addend']for s in e.iter_sections()if s.name=='.rela.dyn'for r in s.iter_relocations()}
def data(a,n):
 s=next(s for s in segs if s['p_vaddr']<=a and a+n<=s['p_vaddr']+s['p_filesz']);f.seek(a-s['p_vaddr']+s['p_offset']);return f.read(n)
def cadence(kind,times):
 u=Uc(UC_ARCH_ARM64,UC_MODE_ARM)
 for a,n in [(0x2f48000,0x2000),(0x4a4e000,0x1000),(0x4ae5000,0x1000),(0x4ad0000,0x1000),(0x49b0000,0x1000),(0x200000,0x10000),(0x300000,0x10000),(0x100000,0x1000)]:u.mem_map(a,n)
 u.mem_write(0x2f48dac,data(0x2f48dac,0x248));Q=lambda a,v:u.mem_write(a,struct.pack('<Q',v));W=lambda a,v:u.mem_write(a,struct.pack('<I',v&0xffffffff));B=lambda a,v:u.mem_write(a,bytes([v]));R=lambda a:struct.unpack('<i',u.mem_read(a,4))[0]
 C=0x200000;T=0x201000;ACT=0x202000;CTX=0x203000;ACTION=0x204000;KEY=0x205000;RET=0x100000;WORK=0x100010;NOP=0x100020
 for a in[RET,WORK,NOP]:u.mem_write(a,bytes.fromhex('c0035fd6'))
 for slot,v in [(0x4a4e9c8,NOP),(0x4ae51b8,WORK),(0x4ad0058,NOP)]:Q(slot,v)
 Q(C+0x250,ACT);W(C+0x258,7);W(ACT+0xc,7);Q(C+0xc8,T);W(C+0xd0,1 if kind=='missile'else 0);B(C+0x337,1);W(C+0x324,100);Q(CTX,ACTION);Q(0x49b0c30,KEY);Q(KEY,KEY);Q(ACTION+0x1d0,KEY)
 calls=[]
 def hook(uc,a,n,user):
  if a==WORK:calls.append(R(C+0x314))
 u.hook_add(UC_HOOK_CODE,hook);result=[]
 for now in times:
  before=len(calls);u.reg_write(UC_ARM64_REG_SP,0x30fff0);u.reg_write(UC_ARM64_REG_X0,C);u.reg_write(UC_ARM64_REG_X1,CTX);u.reg_write(UC_ARM64_REG_W2,now);u.reg_write(UC_ARM64_REG_LR,RET);u.emu_start(0x2f48dac,RET,count=20000);result.append({'relativeMs':now,'workerInvoked':len(calls)>before,'accumulatorAfter':R(C+0x318),'previousAfter':R(C+0x310)})
 return{'kind':kind,'times':times,'results':result}
def sphere(p,r,q,s,dim):
 u=Uc(UC_ARCH_ARM64,UC_MODE_ARM)
 for a,n in[(0x3888000,0x2000),(0x4b50000,0x1000),(0x200000,0x10000),(0x300000,0x10000),(0x100000,0x1000)]:u.mem_map(a,n)
 a,n=(0x3888e90,0xd4)if dim==2 else(0x3888da0,0xe4);u.mem_write(a,data(a,n));Q=lambda a,v:u.mem_write(a,struct.pack('<Q',v));W=lambda a,v:u.mem_write(a,struct.pack('<i',v));A=0x200000;B=0x201000;H=0x202000;RET=0x100000;NOP=0x100010;CENTER=0x100020
 for t in[RET,NOP,CENTER]:u.mem_write(t,bytes.fromhex('c0035fd6'))
 Q(0x4b505f8,NOP);Q(0x4b50a58,CENTER);Q(H,B)
 for shape,pos,rad in[(A,p,r),(B,q,s)]:W(shape+0x88,rad);u.mem_write(shape+0x100,struct.pack('<3iBB',*pos,0,1))
 def hook(uc,a,n,user):
  if a==CENTER:uc.reg_write(UC_ARM64_REG_X0,uc.reg_read(UC_ARM64_REG_X0)+0x100)
 u.hook_add(UC_HOOK_CODE,hook);u.reg_write(UC_ARM64_REG_SP,0x30fff0);u.reg_write(UC_ARM64_REG_X0,A);u.reg_write(UC_ARM64_REG_X1,H);u.reg_write(UC_ARM64_REG_LR,RET);u.emu_start(a,RET,count=2000);return bool(u.reg_read(UC_ARM64_REG_W0))


import hashlib
from capstone import Cs,CS_ARCH_ARM64,CS_MODE_LITTLE_ENDIAN
root=Path(__file__).resolve().parents[2];out=root/'public/reference/native-combat';ref=Path('/Users/teodev/Developer/hok-reference');sha=lambda b:hashlib.sha256(b).hexdigest();load=lambda p:json.loads(p.read_text());g=load(out/'skill-damage-types.json');programs=[p for p in g['programs']if p['key']in['d6c50950a43e303e','c4cf981a365cbfcf','263627f8d4de5a1d','22056719d050c9bb']];spin=next(p for p in programs if p['key']=='263627f8d4de5a1d');hit=spin['tracks'][2];props={p['name']:p['value']for p in hit['events'][0]['properties']};assert props['triggerInterval']==100 and props['TriggerActorInterval']==900 and props['CollideMaxCount']==32 and props['TargetSkillCombine_1']==166200
for p in programs:assert sha((ref/'volume-0'/(p['key']+'.bin')).read_bytes())==p['sourceSha256']
cb=load(ref/'recovered/boot-effect-rows.json')['ResSkillCombineCfgInfo'];raw=(ref/'volume-0/d87f9dff4a929959.bin').read_bytes();assert sha(raw)==cb['sourceSha256'];rows=[]
for cid in[166250,166200,166130]:
 i=next(i for i,r in enumerate(cb['rows'])if r['iCfgID']==cid);r=cb['rows'][i];o=152+i*1048;rows.append({'id':cid,'rowIndex':i,'sourceByteOffset':o,'rowSha256':sha(raw[o:o+1048]),'row':r})
hurt=next(x for x in rows if x['id']==166200)['row'];record=hurt['astSkillFuncInfo_bytes']['elements'][0];params=[x['iParam']for x in record['astSkillFuncParam_bytes']['elements']];growth=[x['iParam']for x in record['astSkillFuncGroup_bytes']['elements']];assert record['nSkillFuncType']==0 and params[:4]==[0,145,8000,0] and growth[:4]==[0,18,0,0] and hurt['iOverlayFadeRate']==0
hero=next(x for x in load(root/'public/reference/native-roster/roster.json')['heroes']if x['id']==166);hr=(ref/'volume-0/02cdbf7c50706834.bin').read_bytes();o=hero['source']['byteOffset']+0xc8+40;assert struct.unpack_from('<i',hr,o)[0]==16620 and hr[o+11]==0
aux=(ref/'volume-0/2d0b780ddf900601.bin').read_bytes();matches=[(i,152+i*84)for i in range(struct.unpack_from('<I',aux,24)[0])if struct.unpack_from('<i',aux,152+i*84)[0]==166200];assert len(matches)==1;ai,ao=matches[0];assert aux[ao+0x15]==0 and struct.unpack_from('<ii',aux,ao+0x38)==(0,0)
cadences=[cadence('arthurSpin',times)for times in[list(range(0,5001,100)),list(range(33,5000,33))+[5000],[66,100,166,500,1000,5000],[0,1000,1001,1002,1003]]]
spheres=[{'center':{'x':0,'y':0,'z':0},'target':dict(zip('xyz',q)),'targetRadius':500,'intersects':sphere((0,0,0),3500,q,500,3)}for q in[(3999,0,0),(4000,0,0),(4001,0,0),(0,4000,0),(0,4001,0),(3000,3000,0),(2400,0,3200),(-4000,0,0)]]
cs=Cs(CS_ARCH_ARM64,CS_MODE_LITTLE_ENDIAN);code=[]
for label,a,n in [('HitDuration defaults',0x3512b24,0x1dc),('Shared cadence worker',0x2f48dac,0x248),('Normal Duration query and pertarget interval binding',0x2f54b8c,0xa4),('Strict target repeat gate',0x2f4cdec,0x74),('Per target count gate',0x2f4ce60,0x140),('Category native predicate',0x2f4c2c0,0x9ac),('HitDimension dispatch',0x2f4ab24,0x174),('NativeSphere pair3D',0x3888da0,0xe4),('Hurt ordinary amount branch',0x2feab68,0x150),('Physical andmagic snapshot',0x2c7abf4,0x98),('Original zero duration setter branch',0x2d27844,0x28),('First bytype record copy',0x2aabd78,0x290)]:
 b=data(a,n);code.append({'label':label,'rva':hex(a),'length':n,'sha256':sha(b),'instructions':[{'rva':hex(i.address),'mnemonic':i.mnemonic,'operands':i.op_str}for i in cs.disasm(b,a)]})
# Preserve accepted query timing separately; no native candidate/damage inference.
accepted=[]
for c in cadences:
 last=None;count=0;events=[]
 for r in c['results']:
  admit=r['workerInvoked']and(count<32)and(last is None or r['relativeMs']-last>900)
  if admit:last=r['relativeMs'];count+=1;events.append(last)
 accepted.append({'times':c['times'],'oneContinuouslyEligibleTargetAcceptedDispatchClock':events,'qualification':'Conditional CPU composition: targetselectedandgeometry/filterpass ateachworker; separate native source predicate isstrict>900, notone acceptedhitperworker.'})
proof={'schemaVersion':1,'scope':'Originalordinary16620 packet, S2E5 componentquery/repeat clocks and conditional Sphere3D geometry. Notwholecast/globalframe or finalHP parity.','dependencies':{str(p.relative_to(root)):sha(p.read_bytes())for p in[out/'skill-damage-types.json',out/'angela-s1-amount.json',out/'angela-growth-policy.json',out/'angela-s1-hit-filters.json',out/'angela-s2-collision-policy.json',out/'angela-s1-repeat-completion.json',out/'shape-installation-policy.json']},'programs':programs,'code':code,'table79':{'sourceKey':'d87f9dff4a929959','sha256':sha(raw),'residentEqualityDependency':'/reference/native-equipment/boot-effects.json','rows':rows},'formula':{'combineId':166200,'functionType':0,'damageType':'physical','flat':145,'flatGrowth':18,'physicalAttackCoefficient':8000,'magicAttackCoefficient':0,'basis':10000,'expression':'wrap32(145+wrap32(18*(resolvedNativeGrowthLevel−1))+truncSigned64(physicalAttackSnapshot*8000/10000))','scope':'Ordinary unmodified single-overlay baseline beforearmor/crit/other output/shield/target hooks. No *.5 multiplier.','growthMapping':{'heroTableKey':'02cdbf7c50706834','sourceSha256':sha(hr),'hero166RowOffset':hero['source']['byteOffset'],'slot':2,'nestedElementOffset':o,'bIsUsableZeroLevel':0,'qualification':'Sharedoriginalbaseprovider/Slot36=0 andconstructora4=0/no linkedreplacement/wrappedlevel; resolvedgrowth equals originating learnedSlot10. Maxlearnedrank/state policy separate.'},'repeatFactors':{'selectedFadeRate':0,'auxiliaryTableKey':'2d0b780ddf900601','sourceSha256':sha(aux),'rowIndex':ai,'byteOffset':ao,'mode15':0,'words38_3c':[0,0],'factor154':10000,'factor158':10000,'qualification':'Selectedunchangedconsumer branch only; laterhurtmodifiers separate.'}},'clock':{'effectProgramKey':'263627f8d4de5a1d','declaredEffectActionMs':5000,'row166250Duration':0,'preservesAuthoredLength':'SetDuration ignoreszero, so5000 underno durationadjustment.','hitTrack':2,'queryIntervalMs':100,'perTargetIntervalMs':900,'perTargetAcceptedLimit':32,'candidateBudget':32,'totalAcceptedLimit':-1,'first':'Firsteligible updatequeriesimmediately withoutinitialaccumulatorovershoot. Actualfirstsourceeffectdelta/clock suppliedbycaller.','later':'Accumulateeligible now−prev, workerat>=100; subtract100once, no catchupworkerloop.','repeat':'Existingtarget entry rejects when signed32 now−lastAccepted<=900; targetcount>=32 rejects separately.','endpoint':'OrdinaryeffectAction crossing5000 updatesclamped5000thenstops. Eventwindowinclusive5000. Equalityremainsactive; force/death/veto/interleaving qualified.','notFixedTicks':'No fixedfive-hit, fixed1second orfirsthitatcast0claim. Accepted querytimesdependoncallerframeclock/selection/history.'},'geometry':{'spawnTrack':0,'collisionTrack':1,'targetActorId':2,'parentId':0,'objectSpaceId':0,'configuredShapeEnumOmittedDefault':1,'requestedRuntimeKind':2,'radiusRaw':3500,'localCenterRaw':[0,0,0],'dimension':'bApplyIntersects2D omittedconstructorfalse; ordinarySphere2pairdirect3D3888da0, notpool2Dprojection.','admission':'AlreadyinstalledupdatedSphere2/Sphere2, effectiveunchanged3500, nonnegativeactualtargetradius, commoninitializedframe/dirtyprojectionflags0clear. Triggercenter suppliedasactualupdatedsourcegeometry; parentfollowcurrentlyseparate.'},'filters':{'enemyExcluded':False,'friendExcluded':True,'selfExcluded':True,'deadExcluded':True,'normalOrganExcluded':True,'ordinaryHeroExcluded':False,'ordinaryMonsterSubtype1Excluded':False,'qualification':'Theseareordinarycategory/defaultbranches. Special6/7/CALL/monsterstate, invisibility/targetstate, candidateformation/ordering/budget remainseparate. No all-monster/all-enemyfullselectorhelper.'},'emulation':{'engine':'UnicornARM64hostonly','targetInvocations':0,'cadenceSequences':len(cadences),'sphere3DFixtures':len(spheres),'cadenceStubs':['workerrecordsqueryonly; no acceptedhit/damageinference','logger/actionpublication no-op'],'sphereStubs':['Alreadyupdatedgeometry; centergetterreturnsactualprovidedcommonframepacket']},'cadenceFixtures':cadences,'sphereFixtures':spheres,'conditionalAcceptedClockFixtures':accepted,'limits':['No Game/target/UI edits.','S2 root30ms/child1000ms andselfeffect5000ms aredistinct clocks; startup/lifecycle handledseparately.','166130secondaryTRIGGERMARK andstatus/animation/followparent ownedbyseparateproof.','No fullHPdamage/candidatebudgetorinstalledtargetshape claim.']}
proof['nativeImage']=load(ref/'recovered/gamecore-live-executable/manifest.json');assert sha(Path(f.name).read_bytes())==proof['nativeImage']['derivedSha256']
p=out/'arthur-s2-combat.json';p.write_text(json.dumps(proof,indent=2)+'\n');print(sha(p.read_bytes()))
