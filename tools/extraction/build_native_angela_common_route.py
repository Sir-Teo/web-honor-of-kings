"""Type132 execution through compiled hero/common strategies into native cache.

Original ordinary constructors and dispatch execute with declared identity
relocation, factory, actor lookup, ability policy and notification endpoints.
"""
from pathlib import Path
import hashlib,json,struct
from unicorn import UC_HOOK_CODE
from unicorn.arm64_const import *
from native_angela_input_cache_fixture import CacheMachine,data,dis,rel,p,REF
ROOT=Path(__file__).resolve().parents[2];sha=lambda b:hashlib.sha256(b).hexdigest()
names=['basic-input-route','current-target-selection','basic-attack-cooldown','angela-common-cache']
paths=[ROOT/'public/reference/native-combat'/f'{n}.json'for n in names]
REGIONS=[('whole type132 execute',0x2279e38,0xd0),('type132 constructor',0x2279f14,0x74),
 ('whole ordinary command controller',0x3589c5c,0x2d0),('whole hero strategy-owner constructor',0x2db5970,0x104),
 ('whole ordinary strategy constructor',0x2db6c34,0x84),('whole ordinary strategy-owner initializer including cleanup',0x2db5b40,0x358),
 ('whole shared actor-reference initializer',0x2db5624,0x9c),('actor-reference init thunk',0x2db56c0,0xc),('reference constructor',0x281a084,0x10),
 ('whole owner strategy selector',0x2db5ea4,0x94),('owner request thunk',0x2db5f38,0xc),('whole owner release dispatcher',0x2db5f44,0x20),('owner release thunk',0x2db5f60,0xc),
 ('whole effective-slot policy selector including cleanup',0x3688484,0xd4),('whole ordinary strategy request including cleanup',0x2db673c,0x3d8),
 ('ordinary request thunk',0x2db6b14,0xc),('whole ordinary strategy release',0x2db6b20,0x108),('ordinary release thunk',0x2db6c28,0xc),
 ('whole current-skill/common-force branch selector',0x3689fa8,0x50),('whole common replay controller',0x358f348,0x1dc),
 ('whole ability-counter query',0x36853d0,0xa0),('common callback thunk',0x35a6f0c,0xc),('whole common callback',0x35a6ea8,0x64),
 ('whole common abort query',0x3589be0,0x3c),('whole common storage',0x2c5fd2c,0x1a4),('whole accuracy common storage',0x2c5fed0,0x13c),
 ('whole accuracy fallback including cleanup',0x35a6f18,0x17c),('accuracy fallback thunk',0x35a7094,0xc),
 ('whole field AA/A9 synchronizer',0x2c5f524,0x2c),('whole state28 predicate',0x358af54,0x10),
 ('manual target intent getter',0x35a5dd0,8),('target handle getter thunk',0x35a5dd8,0xc),('whole manual target setter',0x2fc1f44,0x70),('whole mode-byte setter',0x2fc24b0,0xc),
 ('normal command enqueue thunk',0x35a78cc,0xc),('whole normal command enqueue',0x35a78bc,0x10),('whole optional release attachment predicate',0x359460c,0x4c),
 ('whole hero owner factory including cleanup',0x3a3ae0c,0xbc),('hero factory constructor callback',0x3a82600,0xc),('hero placement constructor thunk',0x3a825f0,0x10),
 ('whole ordinary strategy factory including cleanup',0x3a3ac84,0xc4),('ordinary factory constructor callback',0x3a825c4,0xc),('ordinary placement constructor thunk',0x3a825b4,0x10),
 ('whole generic placement bridge',0x1f6beec,0x30),('current Skill/Slot pair stores; outer admission remains prepared',0x3688e14,0xf8)]
# No encrypted-name inference is needed: every family comes from actual factory
# callback -> placement -> constructor -> compiled virtual slots.
JOINS=[0x4b71de8,0x49eb740,0x4b7e948,0x4a167e0,0x4b71dd8,0x49eb720,0x4b7e928,0x4a167c0,
 0x474c330,0x474c338,0x474c450,0x474c458,0x4ad60c8,0x4ad60d8,0x4ad6148,0x4ad6158,0x4ad6080,0x4b35da8]
assert [rel[a]for a in JOINS]==[0x3a3ae0c,0x3a82600,0x3a825f0,0x2db5970,0x3a3ac84,0x3a825c4,0x3a825b4,0x2db6c34,
 0x2db5f38,0x2db5f60,0x2db6b14,0x2db6c28,0x2db5ea4,0x2db5f44,0x2db673c,0x2db6b20,0x2db5624,0x3688484]
rows=json.loads((REF/'recovered/tdr-decoded-candidates.json').read_bytes())['ResSkillCfgInfo'];tablePath=REF/'volume-0/d98d347e2b0c0ac5.bin';table=tablePath.read_bytes();assert sha(table)==rows['sourceSha256']
rowIndex=next(i for i,r in enumerate(rows['rows'])if r['iCfgID']==14200);rawRow=table[152+rowIndex*1088:152+(rowIndex+1)*1088];assert len(rawRow)==1088 and rawRow[0x89]==0 and rawRow[0x268:0x26c]==bytes(4)
def fixture(kind,ready=True,payload=42,mode=1,skillId=14210):
 m=CacheMachine();calls=[];phase='initialize'
 for _,a,n in REGIONS:m.put(a,data(a,n))
 for a in [0x4b2a2e0,0x4ad6080,0x4a1e3c0,0x4ad60c8,0x4ad60d8,0x4ad6148,0x4ad6158,0x4b35da8,0x4b2bb08,0x4aeae10,0x4aeae80,0x4b2a3f0,0x4b35eb8,0x4b2a830,0x4b35998,0x4b2bc98,0x4b2a2c0,0x4ac7458,0x4ac7468,0x4b2bca8,0x4ac73c8,0x4b2bd18]:m.q(a,rel[a])
 m.q(0x4b2aae0,rel[0x4b2aae0])
 for vt in [0x474c230,0x474c2c0,0x474c3e0]:
  for off in [0x68,0x70,0x78]:m.q(vt+off,rel[vt+off])
 owner=0x1050000;normal=0x1051000;alternate=0x1052000;alternateVT=0x1053000;frame=0x1054000;frameRef=0x1054100
 info=0x1055000;infoRef=0x1055100;manager=0x1056000;controllerVT=0x1057000;targetMode=0x1058000
 slot0=0x1059000;skill0=0x105a000;cfg0=0x105b000
 m.put(owner,bytes(0x20000));m.put(0x1f6be8c,bytes.fromhex('c0035fd6'))
 def endpoint(cell,label,result=None):
  a=m.nextStub;m.nextStub+=8;m.put(a,bytes.fromhex('c0035fd61f2003d5')if result is None else struct.pack('<II',0x52800000|(result<<5),0xd65f03c0));m.q(cell,a);m.stubLabels[a]=label
  return a
 for cell,label,result in [(0x4b71dd8,'prepared-normal-factory',None),(0x4b71de0,'prepared-alternate-factory',None),
  (0x4bb8820,'prepared-actor-info-lookup',None),(0x4bc2540,'empty-target-intent-observers',None),
  (0x4b2a6e0,'empty-current-common-cleanup-endpoint',None),(0x4b35bd8,'ordinary-ability-policy-endpoint',0),
  (0x4b65480,'empty-accuracy-observers',None),(0x4b35df8,'remaining-movement-endpoint',0),
  (0x4b2a360,'movement-fsm-endpoint',None),(0x4b2a940,'basic-execution-query-endpoint',0),
  (0x4a4c9b8,'empty-release-attachment-query',None),(0x4a4ea88,'unchanged-optional-hook',None)]:endpoint(cell,label,result)
 endpoint(alternateVT+0x70,'alternate-strategy-endpoint');m.q(alternate,alternateVT);m.q(alternateVT+0x68,0x2db56c0)
 m.run(0x2db5970,[owner]);m.run(0x2db6c34,[normal]);assert m.rq(owner)==0x474c2c0 and m.rq(normal)==0x474c3e0
 for obj in [owner,normal,alternate]:m.w(obj+8,100);m.w(obj+0xc,7)
 def hook(u,a,n,_):
  nonlocal phase
  label=m.stubLabels.get(a);x=lambda i:u.reg_read(UC_ARM64_REG_X0+i)
  if label in ['prepared-normal-factory','prepared-alternate-factory']:
   obj=normal if label=='prepared-normal-factory'else alternate;out=x(8);m.q(out,obj);m.w(out+8,7);m.q(out+16,0x7000000000000000)
  elif label=='prepared-actor-info-lookup':assert x(0)==manager and x(1)==17;u.reg_write(UC_ARM64_REG_X0,infoRef)
  elif label=='empty-release-attachment-query':u.reg_write(UC_ARM64_REG_X0,infoRef+0x20)
  elif phase!='initialize':
   if a==0x2db5ea4:calls.append(dict(kind='owner-request',mode=x(2)))
   elif a==0x2db673c:calls.append(dict(kind='ordinary-strategy-request'))
   elif a==0x358f348:calls.append(dict(kind='original-common-replay'))
   elif a==0x2fac28c:calls.append(dict(kind='mask-query',reason=x(1)))
   elif a==0x2c5fd2c:calls.append(dict(kind='original-common-store'))
   elif a==0x2db6b20:calls.append(dict(kind='ordinary-release'))
   elif a==0x35a6f18:calls.append(dict(kind='original-accuracy-fallback'))
   elif label in ['empty-target-intent-observers','alternate-strategy-endpoint','movement-fsm-endpoint']:calls.append(dict(kind=label))
 m.u.hook_add(UC_HOOK_CODE,hook);m.run(0x2db5b40,[owner,m.actorHandle]);assert m.rq(owner+0x30)==normal and m.rq(owner+0x48)==alternate and m.rq(normal+0x10)==m.actor
 m.q(m.actor+0x158,m.controller);m.w(m.actor+0x160,7);m.q(m.controller,controllerVT);m.w(m.controller+8,100);m.w(m.controller+0xc,7);m.w(m.controller+0x18,7);m.w(m.controller+0x50,4)
 for off,target in [(0x1d8,0x35a5dd8),(0xe0,0x35a6f0c),(0x1c8,0x35a7094),(0x2c8,0x35a78cc)]:m.q(controllerVT+off,target)
 m.q(m.controller+0x8d0,0x1068000)
 endpoint(controllerVT+0x2d0,'event-queue-endpoint')
 m.q(m.comp+0x258,owner);m.w(m.comp+0x260,7);m.q(m.controller+0x418,targetMode);m.w(m.controller+0x420,7)
 m.q(targetMode,0x4772360);m.w(targetMode+8,100);m.w(targetMode+0xc,7);m.q(targetMode+0x10,m.actor);m.w(targetMode+0x18,7)
 m.slots[0]=slot0;m.q(m.comp+0xc0,slot0);m.w(m.comp+0xc8,7);m.w(slot0+8,100);m.w(slot0+0xc,7);m.w(slot0+0x10,0);m.byte(slot0+0x35,ready)
 m.q(slot0+0xe0,skill0);m.w(slot0+0xe8,7);m.w(skill0+8,100);m.w(skill0+0xc,7);m.q(skill0+0x88,cfg0);m.put(cfg0,rawRow)
 m.ready=ready;m.q(0x49b0400,0x1069000);m.q(0x1069000,0x1069100)
 if kind=='alternate-config':m.w(cfg0+0x268,1)
 slot=m.slots[1 if skillId==14210 else 2];m.q(m.comp+0x78,slot+0x300);m.w(m.comp+0x80,7);m.q(m.comp+0x90,slot);m.w(m.comp+0x98,7);m.q(slot+0x300+0x28,m.action);m.w(slot+0x300+0x30,7);m.q(slot+0x168,0x101d000)
 m.enter(skillId,66);m.q(m.root+0x3d0,manager);m.q(infoRef,info);m.w(infoRef+8,7);m.w(info+8,100);m.w(info+0xc,7);m.q(info+0xd8,m.actor);m.w(info+0xe0,7)
 if kind=='missing-actor':m.q(infoRef,0)
 if kind=='stale-actor-info':m.w(infoRef+8,8)
 if kind=='stale-owner':m.w(m.comp+0x260,8)
 if kind=='stale-controller':m.w(m.actor+0x160,8)
 if kind=='stale-basic-slot':m.w(m.comp+0xc8,8)
 if kind=='state1':m.w(m.controller+0x50,1)
 if kind=='closed-cache':m.leave(132)
 m.run(0x2279f14,[frame]);assert m.rq(frame)==0x457d2d8
 m.w(frame+8,100);m.w(frame+0xc,7);m.w(frame+0x10,1001);m.w(frame+0x14,17);m.byte(frame+0x18,132);m.byte(frame+0x19,mode);m.w(frame+0x1c,payload);m.q(frameRef,frame);m.w(frameRef+8,7)
 m.clock(132);phase='request';m.run(0x2279e38,[frame,frameRef]);first=list(calls)
 def view():return dict(cacheFrameIsInput=m.rq(m.cache+0x50)==frame,cachedInputMode=m.u.mem_read(m.rq(m.cache+0x50)+0x19,1)[0]if m.rq(m.cache+0x50)else None,commonAC=bool(m.u.mem_read(m.cache+0xac,1)[0]),manualIntent=m.rw(targetMode+0x48),historicalIntent=m.rw(targetMode+0x4c),modeByte=m.rw(targetMode+0x64),strategy=m.rw(owner+0x28),currentFrameIsInput=m.rq(m.controller+0x160)==frame,cacheFlagE4=bool(m.u.mem_read(m.cache+0xe4,1)[0]),cacheFlagAB=bool(m.u.mem_read(m.cache+0xab,1)[0]),
  inputFrameKind=m.u.mem_read(frame+0x18,1)[0],normalCommandKinds=[m.u.mem_read(m.rq(0x1068000+i*24)+0x18,1)[0]for i in range(m.rw(m.controller+0x8ec))])
 after=view();expected=kind in ['ordinary','closed-cache','request-release']
 assert after['commonAC']==(expected and kind!='closed-cache'),(kind,ready,after,first)
 if kind=='ordinary':assert after['cacheFrameIsInput']and after['currentFrameIsInput']
 if kind not in ['missing-actor','stale-actor-info','state1']:
  assert after['manualIntent']==(payload if mode not in [7,8]else 0)
  assert after['modeByte']==mode
 assert len([c for c in first if c['kind']=='original-common-store'])==int(expected),(kind,ready,first)
 if expected:assert [c['reason']for c in first if c['kind']=='mask-query']==([0]if ready else [])
 released=None
 if kind=='request-release':
  releaseFrame=0x1060000;releaseRef=0x1060100;m.run(0x2279f14,[releaseFrame]);m.w(releaseFrame+8,100);m.w(releaseFrame+0xc,7)
  m.w(releaseFrame+0x10,1002);m.w(releaseFrame+0x14,17);m.byte(releaseFrame+0x18,132);m.byte(releaseFrame+0x19,0);m.q(releaseRef,releaseFrame);m.w(releaseRef+8,7)
  calls.clear();phase='release';m.run(0x2279e38,[releaseFrame,releaseRef]);released=dict(after=view(),calls=list(calls));assert released['after']['cacheFrameIsInput']and released['after']['commonAC']and released['after']['cachedInputMode']==mode
  assert not released['after']['cacheFlagE4']and not released['after']['cacheFlagAB'],released;assert any(c['kind']=='ordinary-release'for c in calls)
 return dict(kind=kind,ready=ready,payload=payload,inputMode=mode,skillId=skillId,after=after,calls=first,released=released)
fixtures=[fixture('ordinary',ready,payload,mode,skill)for skill in [14210,14220]for ready in [True,False]for payload,mode in [(42,1),(0,2),(0xffffffff,9),(42,7),(42,8)]]+[fixture(k)for k in ['missing-actor','stale-actor-info','stale-owner','stale-controller','stale-basic-slot','state1','closed-cache','alternate-config','request-release']]
harness=ROOT/'tools/extraction/native_angela_input_cache_fixture.py'
doc=dict(schema='native-angela-common-route-v1',scope='Original type132 execute, compiled hero/ordinary constructors and initializer, configuration selector, ordinary request, common replay/denial/storage and release. Explicit source-base/endpoint qualifications.',
 generator=dict(path=str(Path(__file__).relative_to(ROOT)),sha256=sha(Path(__file__).read_bytes())),harness=dict(path=str(harness.relative_to(ROOT)),sha256=sha(harness.read_bytes())),nativeImage=dict(path=str(p),sha256=sha(p.read_bytes())),
 dependencies=[dict(url='/reference/native-combat/'+q.name,sha256=sha(q.read_bytes()))for q in paths],
 classBindings={hex(a):hex(rel[a])for a in JOINS},row=dict(skillId=14200,index=rowIndex,sourceSha256=sha(table),bytesHex=rawRow.hex(),sha256=sha(rawRow),byte89=rawRow[0x89],word268=struct.unpack_from('<I',rawRow,0x268)[0]),
 code=[dict(name=n,rva=hex(a),length=l,bytesHex=data(a,l).hex(),sha256=sha(data(a,l)),instructions=dis(a,l))for n,a,l in REGIONS],fixtures=fixtures,
 contract=['The source hero factory callback49eb740->3a82600->4b7e948=3a825f0 uses4a167e0=2db5970, which installs474c2c0. Adjacent4a167f0 is not this constructor. Owner initialization constructs both strategy references through declared allocation endpoints and executes their actual shared actor-reference initialization.',
 'Whole owner selector queries actual effective slot0 config through3688484. The ordinary14200 source row has word268zero and byte89zero; it selects constructed ordinary strategy474c3e0. The alternate nonzero selector is covered only to its endpoint.',
 'Original type132 executor forwards source frame fields to3589c5c. Prepared nonzero input modes select owner virtual70 and ordinary strategy2db673c. Modes7/8 skip the manual target setter; selected other modes write payload1c to source manual intent48/4c before common admission. Existing target-selection proof identifies those fields as actor-ID intent, not an observed recipient.',
 'Under a prepared valid current Skill/Slot pair and no external ability counters, the ordinary strategy stores current input at controller160 and calls whole common replay358f348. That invokes actualE0 callback35a6ea8 and cache producer2c5fd2c on active mask denial or readyfalse. This closes the conditional type132-to-common-cache classification left prepared in the priority proof.',
 'Whole ordinary release virtual78 clears the selected cacheE4/AB flags while preserving common50/AC under declared empty observers. Release therefore does not itself prove cached basic intent is discarded.',
 'Missing/stale source references, state1, closed admission and a nonzero alternate configuration remain separately exercised. Command processing/handled outcomes are not attack acceptance.'],
 limits=['Compiled source-base constructors with identity relocation callbacks, prepared current Skill/Slot pair and raw14200 configuration; no current runtime constructor/subclass override or mode enum/UI publication observation.',
 'Actor lookup, allocation, optional notifications, ability policy, empty current-common cleanup, remaining movement, physical FSM, alternate strategy and optional release attachment are endpoints. Actual common replay/controller/Slot mask and storage execute; no accepted attack/hit is asserted.',
 'Input modes remain literal byte values. DefaultAttackMode intent fields are independently source-bound; target lookup/search/repair, recovery, actual basic-slot installation and native global input scheduling remain separate. Full Android12.1.1.6/rev5193994 parity incomplete.'])
encoded=(json.dumps(doc,indent=2)+'\n').encode();out=ROOT/'public/reference/native-combat/angela-common-route.json';written=not out.exists()or out.read_bytes()!=encoded
if written:out.write_bytes(encoded)
profilePath=ROOT/'src/native-angela-common-cache-profile.ts'
sources=dict(NATIVE_ANGELA_COMMON_ROUTE_SOURCE=dict(url='/reference/native-combat/angela-common-route.json',sha256=sha(encoded)),
 NATIVE_ANGELA_COMMON_CACHE_SOURCE=dict(url='/reference/native-combat/angela-common-cache.json',sha256=sha(paths[-1].read_bytes())))
profile='// Generated by tools/extraction/build_native_angela_common_route.py.\n'+''.join('export const '+name+'='+json.dumps(value,separators=(',',':'))+' as const;\n'for name,value in sources.items())
profileWritten=not profilePath.exists()or profilePath.read_text()!=profile
if profileWritten:profilePath.write_text(profile)
print(json.dumps(dict(bytes=len(encoded),sha256=sha(encoded),fixtures=len(fixtures),written=int(written)+int(profileWritten))))
