"""U1 original targetedrequest/range and selectedordinaryrule1; no aimrank claim."""
import json,struct,sys
from pathlib import Path
from elftools.elf.elffile import ELFFile
from unicorn import *
from unicorn.arm64_const import *
from build_native_hou_yi_s2_slow import ROOT,REF,data,sha,segments
O=ROOT/'public/reference/native-combat';roster=json.loads((ROOT/'public/reference/native-roster/roster.json').read_bytes());skill=next(s for s in roster['skills']if s['id']==16630);table=(REF/'volume-0/d98d347e2b0c0ac5.bin').read_bytes();assert sha(table)==skill['source']['sha256'];row=table[skill['source']['byteOffset']:][:1088];assert struct.unpack_from('<i',row)[0]==16630
layout=next(t for t in json.loads((ROOT/'public/reference/native-roster/field-offset-validation.json').read_bytes())['types']if t['type']=='ResSkillCfgInfo');names=['bSkillType','bWheelType','bRangeAppointType','iFixedDistance','iGuideDistance','iMaxAttackDistance','iGreaterAttackDistance','iMaxSearchDistance','iMaxSearchDistanceGrowthValue','iMaxChaseDistance','iAddSearchDistance','iShortVersionMaxAttackDistance','bMaxSearchDistanceSelfAdaption','bSkillUseRule','bSkillTargetRule','bSkillTargetRuleSelfAdaption','dwSkillTargetRuleParam','dwSkillTargetBuffFilter','dwSkillTargetBuff','dwSkillTargetFilter','dwSkillTargetFilterShieldMonsterSubType','dwSkillTargetFilterShieldOrganSubType','dwSkillTargetFilterCallSubType'];fields={}
for n in names:
 f=next(f for f in layout['fields']if f['field']==n);off=f['tdrOffset'];assert f['registeredOffset']==off+8;size=1 if n.startswith('b')else 4;fields[n]=dict(offset=off,value=row[off]if size==1 else struct.unpack_from('<i',row,off)[0],rawHex=row[off:off+size].hex())
assert [fields[n]['value']for n in['bRangeAppointType','bSkillUseRule','bSkillTargetRule','dwSkillTargetFilter']]==[1,1,1,278]
with(REF/'recovered/libGameCore-valid.so').open('rb')as f:
 elf=ELFFile(f);wanted={0x4ae9ad8,0x4a4caf0,0x4a4ca78,0x4a4caf8,0x4b43070,0x4b4fe40,0x4b50060,0x4b35ca8};rel={a:c for a,b,c in struct.iter_unpack('<QQq',elf.get_section_by_name('.rela.dyn').data())if a in wanted}
captures=[]
def capture(folder,name,rva,size,sourceRva,sourceSize):
 p=REF/'recovered/arthur-solo'/folder;s=json.loads((p/'summary.json').read_bytes());assert s['stableUsedBytes']and s['usedMappingsEqual'];b=(p/(name+'.bin')).read_bytes();assert len(b)==size and b==(p/(name+'-end.bin')).read_bytes();receipts={r['name']:r for r in s['receipts']};assert sha(b)==receipts[name]['sha256'];sourceName='source-'+hex(sourceRva);cb=(p/(sourceName+'.bin')).read_bytes();assert cb==data(sourceRva,sourceSize)and cb==(p/(sourceName+'-end.bin')).read_bytes()
 maps=[]
 for mn in['maps-start.txt','maps-end.txt']:
  lines=(p/mn).read_text().splitlines();a=int(s['bias'],16)+rva;line=next(l for l in lines if int(l.split('-')[0],16)<=a<a+size<=int(l.split()[0].split('-')[1],16));assert line.split()[1].startswith('r')and line.endswith('/libGameCore.so');maps.append(line)
 assert maps[0]==maps[1];segment=next(t for t in segments if t['p_vaddr']<=rva<rva+size<=t['p_vaddr']+t['p_memsz']);captures.append(dict(folder=str(p),summarySha256=sha((p/'summary.json').read_bytes()),pid=s['pid'],bias=s['bias'],root=s['root'],host=s['host'],hostGeneration=s['hostGeneration'],currentAction=s['currentAction'],currentActionGeneration=s['currentActionGeneration'],stableUsedBytes=True,usedMappingsEqual=True,fullMapsEqual=s['mapsEqual'],rva=hex(rva),bytesHex=b.hex(),sha256=sha(b),receipts=[receipts[n]for n in[name,name+'-end',sourceName,sourceName+'-end']],usedMap=maps[0],sourceBytesEqual=True,declaredPtLoad={k:segment[k]for k in['p_vaddr','p_offset','p_filesz','p_memsz','p_flags']}));return b
switch=capture('cast-target-rule-table-1029-cj','cast-target-rule-table10f9ca0',0x10f9ca0,106,0x2fa8800,0x24);monster=capture('target-monster-subtype-table-1029-ck','target-monster-subtype-table10f8c4d',0x10f8c4d,5,0x22f1414,0x28)
assert struct.unpack_from('<H',switch,2)[0]==0 and monster==bytes.fromhex('005c616867')
def eligibility(actorType=0,monsterType=1,sourceCamp=1,targetCamp=2,ready=True,valid=True):
 u=Uc(UC_ARCH_ARM64,UC_MODE_ARM)
 ranges=[(0x2fa81e4,0x224),(0x2fa859c,0xd90),(0x22f13a8,0x244),(0x22f0e30,0x54),(0x22f15ec,0xe0),(0x379f6a4,0x44),(0x3879418,8),(0x38760ec,0x58)]
 pages={p for a,n in ranges for p in range(a&~4095,(a+n+4095)&~4095,4096)}|{0x10f8000,0x10f9000,0x4a4c000,0x4ae9000,0x4b43000,0x4b4f000,0x4b50000,0x4b83000,0x4b2a000,0x100000}
 pages|={a&~4095 for a in rel}
 for p in pages:u.mem_map(p,4096)
 u.mem_map(0x200000,0x20000);u.mem_map(0x300000,0x10000)
 for a,n in ranges:u.mem_write(a,data(a,n))
 Q=lambda a,x:u.mem_write(a,struct.pack('<Q',x));W=lambda a,x:u.mem_write(a,struct.pack('<I',x&0xffffffff));BY=lambda a,x:u.mem_write(a,bytes([x]));slot=0x200000;cfg=0x201000;raw=0x202000;src=0x203000;target=0x204000;handle=0x205000;sc=0x206000;tc=0x207000;static=0x208000
 Q(slot+0xe0,cfg);W(slot+0xe8,7);Q(slot+0xb0,src);W(slot+0xb8,8);W(cfg+0xc,7);W(cfg+8,4);Q(cfg+0x88,raw);u.mem_write(raw,row);W(src+0xc,8);W(src+0x5c,sourceCamp);W(target+0xc,9);W(target+8,4);Q(handle,target if valid else 0);W(handle+8,9);W(target+0x58,actorType);W(target+0x5c,targetCamp);BY(target+0x387,int(ready));Q(target+0xc8,static);BY(static+0x172,monsterType);Q(static+0x150,static+0x300)
 Q(src+0x158,sc);W(src+0x160,3);W(sc+0xc,3);Q(target+0x158,tc);W(target+0x160,4);W(tc+0xc,4)
 stub=0x100010;campReturn=0x100020
 for a in[stub,campReturn]:u.mem_write(a,bytes.fromhex('c0035fd6'))
 Q(0x4b2a790,stub);Q(0x4b83a58,0x210000);Q(0x210000,0x211000);Q(0x2112b0,0x212000);Q(0x212000,0x213000);Q(0x213060,campReturn);Q(0x214000,0x215000)
 for a,v in rel.items():Q(a,v)
 u.mem_write(0x10f9ca0,switch);u.mem_write(0x10f8c4d,monster)
 last=[]
 def hook(uc,pc,n,_):
  last.append(hex(pc));last[:]=last[-10:]
  if pc==stub:uc.reg_write(UC_ARM64_REG_W0,0)
  if pc==campReturn:uc.reg_write(UC_ARM64_REG_X0,0x214000)
 u.hook_add(UC_HOOK_CODE,hook)
 for r,x in[(UC_ARM64_REG_X0,slot),(UC_ARM64_REG_X1,handle),(UC_ARM64_REG_SP,0x30fff0),(UC_ARM64_REG_LR,0x100000)]:u.reg_write(r,x)
 try:u.emu_start(0x2fa859c,0x100000,count=10000)
 except UcError:print("eligibility-failed",actorType,monsterType,hex(u.reg_read(UC_ARM64_REG_PC)),last);raise
 assert u.reg_read(UC_ARM64_REG_PC)==0x100000
 return dict(actorType=actorType,monsterType=monsterType,sourceCamp=sourceCamp,targetCamp=targetCamp,targetByte387=ready,targetHandleValid=valid,nativeEligible=bool(u.reg_read(UC_ARM64_REG_W0)&1))
eligibilityFixtures=[eligibility(t,m)for t,m in[(0,1),(1,0),(1,1),(1,2),(1,3),(1,4),(1,5),(1,6),(2,1),(4,1),(8,1)]]+[eligibility(sourceCamp=1,targetCamp=1),eligibility(ready=False),eligibility(valid=False)]
assert [f['nativeEligible']for f in eligibilityFixtures]==[True,False,False,False,True,False,False,False,False,False,False,False,False,False]
# Original targeted range branch; explicit valid controller radius and range getter.
def within(dx,dz,radius=400,ee=True,extension=0):
 u=Uc(UC_ARCH_ARM64,UC_MODE_ARM)
 for p,n in[(0x2fab000,4096),(0x3687000,4096),(0x222c000,4096),(0x4ae9000,4096),(0x4b35000,4096),(0x4a93000,4096),(0x200000,0x20000),(0x300000,0x10000),(0x100000,4096)]:u.mem_map(p,n)
 for a,n in[(0x2fab258,0x528),(0x36878bc,0xac),(0x222c664,0xa0)]:u.mem_write(a,data(a,n))
 Q=lambda a,x:u.mem_write(a,struct.pack('<Q',x));W=lambda a,x:u.mem_write(a,struct.pack('<I',x&0xffffffff));V=lambda a,x:u.mem_write(a,struct.pack('<iiiBB',*x,0,1));slot=0x200000;requestRef=0x201000;request=0x202000;source=0x203000;target=0x204000;skill=0x205000;config=0x206000;cfgRef=0x207000;raw=0x208000;controller=0x209000;vt=0x20a000
 Q(slot+0xb0,source);W(slot+0xa8,3);Q(source+0x170,skill);Q(requestRef,request);Q(request+0x60,target);u.mem_write(request+0xee,bytes([int(ee)]));Q(target+0x158,controller);W(target+0x160,4);W(controller+0xc,4);Q(controller,vt);Q(vt+0xf0,0x100040);Q(config+0x88,raw);W(config+0xc,7);Q(cfgRef,config);W(cfgRef+8,7);W(raw+0xf4,6000);Q(skill+0x5c8,0x20b000);W(0x20b004,extension)
 stubs={0x4ae9ec8:0x100010,0x4b35c98:0x100020,0x4a93cd0:0x100030};Q(0x4b35ca8,0x36878bc)
 for a,b in stubs.items():Q(a,b)
 for a in[*stubs.values(),0x100040]:u.mem_write(a,bytes.fromhex('c0035fd6'))
 # Getter returns tagged commonframe point; original subtraction remains intact.
 u.mem_write(0x2242000,bytes(4096))if False else None
 u.mem_map(0x2242000,4096);u.mem_write(0x22428ec,bytes.fromhex('c0035fd6'));V(source+0x300,[0,0,0]);V(target+0x300,[dx,99999,dz]);ranges=[]
 def hook(uc,pc,n,_):
  if pc==0x100010:uc.reg_write(UC_ARM64_REG_W0,1)
  if pc==0x100020:ranges.append(uc.reg_read(UC_ARM64_REG_W1));uc.reg_write(UC_ARM64_REG_X0,cfgRef)
  if pc==0x100030:W(uc.reg_read(UC_ARM64_REG_X3),0);uc.reg_write(UC_ARM64_REG_W0,1)
  if pc==0x100040:uc.reg_write(UC_ARM64_REG_W0,radius)
  if pc==0x22428ec:uc.reg_write(UC_ARM64_REG_X0,uc.reg_read(UC_ARM64_REG_X0)+0x300)
  if pc in[0x2fab744,0x2fab704,0x2fab594]:uc.reg_write(UC_ARM64_REG_PC,0x100000)
 u.hook_add(UC_HOOK_CODE,hook)
 for r,x in[(UC_ARM64_REG_X23,slot),(UC_ARM64_REG_X21,requestRef),(UC_ARM64_REG_X20,source),(UC_ARM64_REG_SP,0x30fff0)]:u.reg_write(r,x)
 u.emu_start(0x2fab258,0x100000,count=5000);assert u.reg_read(UC_ARM64_REG_PC)==0x100000
 # CMP(distance,threshold): LS is !C orZ, including equality.
 threshold=radius+(6000+extension if ee else (6000+extension)*12000//10000)
 return dict(dx=dx,dz=dz,requestEe=ee,slotExtensionRaw=extension,targetResolvedRadiusRaw=radius,effectiveThresholdRaw=threshold,slotGetterArguments=ranges,nativeAccepted=not bool((u.reg_read(UC_ARM64_REG_NZCV)>>29)&1)or bool((u.reg_read(UC_ARM64_REG_NZCV)>>30)&1))
rangeFixtures=[within(*x)for x in[(6400,0),(6401,0),(7600,0,400,False),(7601,0,400,False),(3600,4800,0),(3600,4801,0),(8200,0,400,False,500),(8201,0,400,False,500)]]
assert [f['nativeAccepted']for f in rangeFixtures]==[True,False,True,False,True,False,True,False]
def kind(value):
 u=Uc(UC_ARCH_ARM64,UC_MODE_ARM)
 for a,n in[(0x2faa000,0x2000),(0x200000,0x4000)]:u.mem_map(a,n)
 u.mem_write(0x2faaf58,data(0x2faaf58,0x24));u.mem_write(0x200000,struct.pack('<Q',0x201000));u.mem_write(0x201054,struct.pack('<I',3));u.mem_write(0x20105c,struct.pack('<I',value));u.mem_write(0x2020a8,struct.pack('<I',1))
 rejected=[]
 def stop(uc,pc,n,d):
  if pc==0x2fab70c:rejected.append(True);uc.reg_write(UC_ARM64_REG_PC,0x2faaf7c)
 u.hook_add(UC_HOOK_CODE,stop)
 u.reg_write(UC_ARM64_REG_X21,0x200000);u.reg_write(UC_ARM64_REG_X20,0x203000);u.reg_write(UC_ARM64_REG_X19,0x202000);u.emu_start(0x2faaf58,0x2faaf7c,count=20)
 return dict(sourceOwnerType=0,slotId=3,configuredKind=1,requestKind=value,nativeAdmitted=not rejected and u.reg_read(UC_ARM64_REG_PC)==0x2faaf7c)
kindFixtures=[kind(v)for v in[0,1,2,3]];assert [f['nativeAdmitted']for f in kindFixtures]==[False,True,False,False]
def origin(present,valid,sameOwner=False):
 u=Uc(UC_ARCH_ARM64,UC_MODE_ARM)
 for a,n in[(0x2fab000,4096),(0x2fc1000,4096),(0x35a5000,4096),(0x4aea000,4096),(0x200000,0x10000),(0x300000,0x10000)]:u.mem_map(a,n)
 for a,n in[(0x2fab068,0xf0),(0x2fc1d40,0x38),(0x35a5dd0,8)]:u.mem_write(a,data(a,n))
 Q=lambda a,v:u.mem_write(a,struct.pack('<Q',v));W=lambda a,v:u.mem_write(a,struct.pack('<I',v));slot=0x200000;cfg=0x201000;raw=0x202000;owner=0x203000;controller=0x204000;mode=0x205000;cached=owner if sameOwner else 0x206000;vt=0x207000
 Q(cfg+0x88,raw);u.mem_write(raw,row);Q(slot+0xb0,owner);W(slot+0xa8,3);Q(owner+0x158,controller);Q(controller,vt);Q(vt+0x1d8,0x35a5dd0);Q(controller+0x418,mode);Q(mode+0xb0,cached if present else 0);W(mode+0xb8,4);W(cached+0xc,4 if valid else 5);W(owner+8,4);W(owner+0xc,4);W(cached+8,4);Q(0x4aead80,0x2fc1d40);W(0x30f028,4)
 for r,v in[(UC_ARM64_REG_X19,cfg),(UC_ARM64_REG_X23,slot),(UC_ARM64_REG_X22,slot+0xb0),(UC_ARM64_REG_X20,owner),(UC_ARM64_REG_SP,0x30f000)]:u.reg_write(r,v)
 u.emu_start(0x2fab068,0x2faafa8,count=1000);selected=u.reg_read(UC_ARM64_REG_X20);assert selected in[owner,cached]
 return dict(cachedActorPointerPresent=present,cachedGenerationMatches=valid,cachedIsOwner=sameOwner,selectedRole='cached-slot3-actor'if selected!=owner else'owner')
originFixtures=[origin(False,False),origin(True,False),origin(True,True),origin(True,True,True)];assert[f['selectedRole']for f in originFixtures]==['owner','owner','cached-slot3-actor','owner']
proof=dict(schemaVersion=1,scope='U1 literal config, selected ordinaryrule1 eligibility and targetedcommit range; input candidate enumeration/aim ranking NOT recovered',source=dict(skillId=16630,tableKey=skill['source']['tableKey'],tableSha256=sha(table),byteOffset=skill['source']['byteOffset'],rowSha256=sha(row),rowHex=row.hex(),fields=fields),captures=captures,eligibilityFixtures=eligibilityFixtures,rangeFixtures=rangeFixtures,kindFixtures=kindFixtures,originFixtures=originFixtures,sourceSlots={hex(a):hex(b)for a,b in rel.items()},dependencies=[dict(url='/reference/native-combat/'+n+'.json',sha256=sha((O/(n+'.json')).read_bytes()))for n in['arthur-16630','angela-s1-targeting','current-target-selection']],code=[dict(name=n,rva=hex(a),length=z,bytesHex=data(a,z).hex(),sha256=sha(data(a,z)))for n,a,z in[('Hero requestkind gate',0x2faaf58,0x24),('Cachedslot actor rangeorigin selection',0x2fab068,0xf0),('Installedmode getter and cachedactor index',0x35a5dd0,8),('Slotactor getter',0x2fc1d40,0x38),('Ordinaryrule1 selector',0x2fa859c,0xd90),('Target mask/buff policy',0x2fa81e4,0x224),('Category exclusion and subtype masks',0x22f13a8,0x244),('Target kind4 hero-mapping check',0x22f0e30,0x54),('RequiredBuff mode isrules37or48',0x379f6a4,0x44),('Targeted commit/threshold',0x2fab258,0x528),('Effective attackrange getter',0x36878bc,0xac)]],findings=['U1 row cast/fixed/guide/greater6000, search10000, addSearch1000, chase12500 are distinct authoredscalars. No universal350simulation threshold.','Ordinary sourceHero/slot3 requiresrequestkind1 whenconfigA8=rangeAppointType1; positionkind2 isnotthisroute.','Capturedrule1 jumpentry0 selects2fa8824: rejectsamecamp/explicitalliance, then unchangedtargetmask/buffpolicy, targetbyte387, selected280-targetcomponent gate.','Under ordinarynooverride/noalliance/target278nonpositive/280absent guards: Hero0 accepted; monsterType1/staticbMonsterType3 accepted; ordinarylaneMonsterType1 excluded; Organ2/ordinaryCall4/raw8 excluded. Not globallyhero-only.','Actual mask278 isexclusion, shieldMonsterMask8exemptsrawsubtype3. Raw subtype3 semanticname notinferred.','Beforecommit,2fab068..154 can replace ownerorigin with actualgeneration-valid DefaultAttackModecachedslot3actor via2fc1d40. Helperrequiresresolvedorigin, notblanketcasterposition. Targetcommit alreadyreceives selectedgeneration-validSUCactor60. EffectiveR=6000+slotextension. Requestee0 expandsR by12000/10000, ee1leavesR; thenaddresolvedtargetcollisionradius andinclusive XZcenterdistance. SourceYignored.','Targetradius isactualvalidcontroller virtualf0 orfallback collisionboundvirtuala8, notconfigured browserradius/bodyheight bytablealone.','SourceownHero/controller/rule/visibility/specialstate andcustomoverrides remain actualinputs.','Native automatic/manual/lock target choice, aimmetric, candidate order, search10000 consumer, categoryspecialcallbacks and input-route selection remainunclosed; no nearest-to-aim helperprovided.'],emulation=dict(targetCalls=0,engine='OriginalARM64offlineUnicorn',eligibility='Whole2fa859c+2fa81e4+22f13a8+22f0e30+22f15ec+379f6a4+3879418+38760ec, actualcapturedswitch/subtypetables. Preparedsourcecontrollerprobe false; target278=0, target280absent; globalcampmanager noalliancemap, noSource218maskoverride.',range='Original targetedrangebranch pluswhole36878bc andintegerpointsubtraction. Selected-targetpropertyadmitted; getters supplyactualslot3extension andtargetcontrollerf0radius. Stopat sourcecompare branch before unrelatedcleanup.'),limits=['No active native target selection/cast observation made bythisworker; passive tables only.','Not a complete input/commit/SkillCanCast predicate andnotautomatic targetselection.','Preparedeligibility bypasses customsource218mask layers, alliedcampmap, sourcevisibility/target278positive, target280component, specialkind4hero-map andbuff/controller overrides.','Search field10000 isauthored only; no sphere/edge/candidateorder/aimradius implied.'])
p=O/'arthur-ultimate-targeting.json';p.write_text(json.dumps(proof,indent=2)+'\n');digest=sha(p.read_bytes());(ROOT/'src/native-arthur-ultimate-targeting-profile.ts').write_text('export const NATIVE_ARTHUR_ULTIMATE_TARGETING_SOURCE='+json.dumps(dict(url='/reference/native-combat/arthur-ultimate-targeting.json',sha256=digest))+' as const;\n');print(digest,len(eligibilityFixtures),len(rangeFixtures))
