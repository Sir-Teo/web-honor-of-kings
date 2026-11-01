#!/usr/bin/env python3
"""Whole actor-target movement action, with explicit prepared controller inputs."""
from pathlib import Path
import hashlib,json,struct,sys
ROOT=Path(__file__).resolve().parents[2];REF=Path('/Users/teodev/Developer/hok-reference')
sys.path[:0]=[str(ROOT/'tools/extraction'),str(REF/'recovered')]
from angela_death_static import read,cs,p as binary
from native_source_thunk import source_relocations,resolve,ELF
from native_minion_approach_fixture import fixture,CODE,MOVEMENT_CODE
sha=lambda b:hashlib.sha256(b).hexdigest()
assert sha(binary.read_bytes())=='6af82b5f4baaf6cf86140dd25f5cfceb943c2ab9b81af5569da53abb2f481d40'
attack_path=ROOT/'public/reference/native-combat/minion-attack-actions.json';attack=json.loads(attack_path.read_bytes())
fixtures=[];skills={}
for sid in map(int,attack['roots']):
 row=next(r for r in attack['sourceRows']if r['tableKey']=='d98d347e2b0c0ac5'and r['id']==sid);raw=bytes.fromhex(row['bytesHex']);assert sha(raw)==row['sha256']
 distance=struct.unpack_from('<i',raw,0xf4)[0];skills[str(sid)]=dict(configuredRangeRaw=distance,rowSha256=row['sha256'])
 for actor_type,extent in [(0,400),(1,500),(2,2400)]:
  for extension in [None,200]:
   reach=distance+extent+(extension or 0);search=8500
   points=[(0,0),(reach-1,0),(reach,0),(reach+1,0),(0,reach),(5100,6800),(5100,6801),(search,0),(search+1,0)]
   for dx,dz in points:
    for dy in [0,23456]:
     prepared=dict(searchRangeRaw=search)
     if extension is not None:prepared['targetRangeExtensionRaw']=extension
     f=fixture(sid,raw,dx,dz,extent,actor_type,dy,movement=prepared)
     squared=dx*dx+dz*dz;expected=2 if squared>search*search else 1 if squared<=reach*reach else 3
     assert f['status']==expected,f
     assert[f['sourceRefCountAfter'],f['targetRefCountAfter']]==[10,11]
     assert[c['method']for c in f['calls']]==([]if expected==1 else['move']if expected==3 else['terminate','clear-target'])
     fixtures.append(f)
 for prepared in [dict(searchRangeRaw=1000),dict(searchRangeRaw=8500,attackable=False),dict(searchRangeRaw=8500,targetState=1),dict(searchRangeRaw=8500,targetControllerValid=False),dict(searchRangeRaw=8500,sourceControllerValid=False),dict(searchRangeRaw=8500,slotValid=False)]:
  f=fixture(sid,raw,1500,0,400,movement=prepared);assert f['status']==2;fixtures.append(f)
code=[]
for a,n in CODE+MOVEMENT_CODE+[(0x372df88,0x70),(0x3738c30,12)]:
 b=read(a,n);code.append(dict(rva=hex(a),length=n,bytesHex=b.hex(),sha256=sha(b),instructions=[dict(rva=hex(i.address),op=i.mnemonic,args=i.op_str)for i in cs.disasm(b,a)]))
# Source hash implementation/table also used by the recovered ObjAgent registry.
table_path=ROOT/'public/reference/native-jungle-combat/xml-method-crc-table.bin';table=struct.unpack('<256I',table_path.read_bytes());name=b'MoveToSkillTargetWithRange';h=0xffffffff
for c in name+bytes([len(name)]):h=table[(h^c)&255]^(h>>8)
assert h==0x63589814
binding=resolve(0x3738c30);assert binding['leafRva']=='0x2d118d0'
relocs=source_relocations();cells=[0x4acf2a0,0x4b2a970,0x4b35ca8,0x4b36180,0x4b4fe40,0x4b2a5c0,0x4b2a6e0]
deps=[attack_path,ROOT/'public/reference/native-minion-behavior/profile.json',ROOT/'public/reference/native-minion-behavior/approach.json',table_path]
proof=dict(schemaVersion=1,binarySha256=sha(binary.read_bytes()),relocationImageSha256=sha(ELF.read_bytes()),authority='Whole original MoveToSkillTargetWithRange actor-target context, slot/range/extension and attackability helpers in offline ARM64 execution. No live app call.',dependencies=[dict(url='/'+str(p.relative_to(ROOT/'public')),sha256=sha(p.read_bytes()))for p in deps],registration=dict(name=name.decode(),hash=h,descriptorSetterCell='0x4a23ba0',registrationRange=['0x372df88','0x372dff8'],binding=binding),code=code,sourceSlots={hex(c):hex(relocs[c][1])for c in cells},skills=skills,fixtures=fixtures,
 contract=dict(owner='ActorType1 ordinary owner, source controller/agent and selected slot handles prepared valid unless case explicitly invalidates one; contextKind1 produced by the complete actor-target setter.',order='Validate source controller, slot, target/controller/state and attackability. Strict outside-search failure precedes inclusive attack-reach success. Remaining valid distance issues a move request and returns BT_RUNNING3. Success1 issues no request. Failure2 requests terminate then clear, except invalid selected slot only clears.',range='Selected cfgF4 plus target controllerF0 extent, plus source skill component target-ID extension for slot0. Complete368c0a0 executes its empty or prepared-entry dictionary branch. Extension is added unsigned32 to signed64 reach; fixtures cover nonnegative extensions.',move='Current target position is packed into source controller virtual1e0 on each Running visit. W3..W7=[0,1,0,0,0], stack byte flags=[1,0,0]. Return from movement virtual is ignored by this action.',stubs=['Profiling no-op','World ID lookup, positions and physical target extent as in approach proof','Empty per-slot extension dictionary','Target-ID extension dictionary lookup selects no entry or prepared entry0','Optional valid target attackability component returns false','Movement virtual records request without advancing movement','Terminate and clear virtuals record requests without executing cleanup']),
 limits=['Prepared actor-target action only; full normal/siege behavior-tree entry, scheduler, priority replacement/preemption, movement engine/pathfinding and AGE abort cleanup remain separate.','Current effective range, collision extent, sight and installed controller selection are browser prepared inputs; no physical phone benchmark or whole native match is claimed.','Browser arithmetic is bounded battlefield int32 XZ with nonnegative ranges/extents/extensions; signed64 overflow and other contexts/owner families are excluded.'])
out=ROOT/'public/reference/native-minion-behavior/move-target.json';data=(json.dumps(proof,indent=2)+'\n').encode();changed=not out.exists()or out.read_bytes()!=data
if changed:out.write_bytes(data)
print(json.dumps(dict(fixtures=len(fixtures),sha256=sha(data),written=int(changed))))
