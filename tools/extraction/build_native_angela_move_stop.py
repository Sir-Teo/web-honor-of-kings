"""Original StopMoveCmd packet, input flags and captured normal-command receiver.

Actor/controller lookup, the input gate and vector allocation/ownership are
explicit prepared endpoints. Deferred normal-command execution is not inferred.
"""
from pathlib import Path
import hashlib,json,struct
from unicorn import UC_HOOK_CODE
from unicorn.arm64_const import *
from native_angela_input_cache_fixture import CacheMachine,data,dis,rel,p
ROOT=Path(__file__).resolve().parents[2];sha=lambda b:hashlib.sha256(b).hexdigest()
routesPath=ROOT/'public/reference/native-navigation/player-request-routes.json'
gesturePath=ROOT/'public/reference/native-navigation/joystick-direction-observation.json'
gesture=json.loads(gesturePath.read_bytes());caps=gesture['captures']
capture=lambda name:caps['solo-direction-route-slots-1028-i-'+name+'.bin']
ptr=lambda b:struct.unpack_from('<Q',b)[0]&0x00ffffffffffffff
bias=ptr(bytes.fromhex(capture('direction-vt1e8')['bytesHex']))-0x3593f70
assert ptr(bytes.fromhex(capture('controller-slot0x2c8')['bytesHex']))-bias==0x35a78bc
observed=bytes.fromhex(capture('controller-code0x2c8')['bytesHex'])
assert observed==data(0x35a78bc,len(observed))
assert data(0x104d7d5,12)==b'StopMoveCmd\0'
assert [rel[a]for a in [0x4bbf2f8,0x4b6c330,0x4a462b0,0x49e25f0,0x4b75118,0x49fc2e0,0x457d808,0x4a462c8,0x4bd72a8,0x4ade870,0x4ade7f0]]==[
 0x3ea9fe8,0x39bbc98,0x227d0a8,0x3a6b950,0x3a6b940,0x227d4a4,0x227d498,0x227d15c,0x40a68b0,0x2ebc34c,0x2ebbe64]
REGIONS=[('whole raw/packed handler body; protocol table index not inferred',0x3eb65b0,0xc0),
 ('whole StopMoveCmd producer',0x3ea9fe8,0xa0),('StopMoveCmd named ClassInfo getter',0x227d0a8,0x9c),
 ('whole selected StopMoveCmd constructor',0x227d4a4,0x74),('StopMoveCmd execute thunk',0x227d498,0xc),
 ('whole StopMoveCmd executor including cleanup tails',0x227d15c,0x348),('whole actor-role stop dispatcher',0x40a68b0,0x54),
 ('whole captured normal-command enqueue callback',0x35a78bc,0x10),
 ('direction input flag setter',0x2ebbe64,8),('other movement input flag setter',0x2ebc34c,8)]

def fixture(kind):
 m=CacheMachine();calls=[]
 for _,a,n in REGIONS:m.put(a,data(a,n))
 # Isolated prepared actor info/controller/driver. No controlled-actor override.
 cmd=0x1050000;reader=0x1051000;raw=0x1051100;info=0x1052000;infoRef=0x1052100;mgr=0x1053000
 empty=0x1054000;emptyHolder=0x1054100;vt=0x1055000;driver=0x1056000;drivers=0x1057000
 cmdRef=0x1058000;move=0x105a000;normal=0x105d000
 m.put(cmd,bytes(0x10000));m.put(0x1f6be8c,bytes.fromhex('c0035fd6'))
 m.run(0x227d4a4,[cmd]);assert m.rq(cmd)==0x457d7a0
 m.w(cmd+8,100);m.w(cmd+0xc,7)
 for obj in [info,m.controller,driver]:m.w(obj+8,100);m.w(obj+0xc,7)
 m.q(infoRef,info);m.w(infoRef+8,7);m.q(info+0xd8,m.actor);m.w(info+0xe0,7)
 if kind=='actor-absent':m.q(infoRef,0)
 if kind=='actor-info-stale':m.w(infoRef+8,8)
 if kind=='actor-root-stale':m.w(info+0xe0,8)
 m.q(m.root+0x3d0,mgr);m.q(0x49affe0,emptyHolder);m.q(emptyHolder,empty)
 m.q(m.actor+0x158,m.controller);m.w(m.actor+0x160,7);m.q(m.controller,vt)
 m.q(m.controller+0x28,drivers);m.w(m.controller+0x44,1);m.q(drivers,driver);m.w(drivers+8,7)
 m.byte(driver+0x81,1);m.byte(driver+0x88,1)
 m.q(m.controller+0x8d0,normal);m.w(m.controller+0x8ec,0)
 m.q(vt+0x2c8,0x35a78bc)
 def endpoint(cell,label,gate=None):
  a=m.nextStub;m.nextStub+=8
  m.put(a,bytes.fromhex(('00008052'if not gate else'20008052')+'c0035fd6')if gate is not None else bytes.fromhex('c0035fd61f2003d5'))
  m.q(cell,a);m.stubLabels[a]=label
 endpoint(vt+0xc8,'prepared-controller-input-gate',kind!='gate-declined')
 endpoint(0x4bb8820,'prepared-actor-info-lookup')
 endpoint(0x4ab9630,'empty-controlled-actor-map')
 endpoint(0x4b6c330,'preallocated-StopMoveCmd-factory')
 endpoint(0x4b27180,'frame-synchronizer-enqueue-endpoint')
 for cell in [0x4bbf2f8,0x4a462c8,0x4bd72a8,0x4ade870,0x4ade7f0]:m.q(cell,rel[cell])
 m.enter(14210,66);m.store(2,7,132)
 m.put(move,bytes(0x100));m.w(move+8,100);m.w(move+0xc,7);m.byte(move+0x18,131);m.w(move+0x34,11)
 m.q(m.cache+0x68,move);m.w(m.cache+0x70,7);m.q(m.controller+0x108,move);m.w(m.controller+0x110,7)
 m.byte(m.cache+0xa4,0 if kind=='storage-closed'else 1)
 frameNo=0xffffffff if kind=='large-frame-number'else 1001;actorId=17
 m.put(raw,struct.pack('<II',frameNo,actorId));m.q(reader,raw)
 def view():
  count=m.rw(m.controller+0x8ec)
  return dict(direction81=bool(m.u.mem_read(driver+0x81,1)[0]),movement88=bool(m.u.mem_read(driver+0x88,1)[0]),
   cachedMoveTag=m.rw(m.rq(m.cache+0x68)+0x34),currentMoveTag=m.rw(m.rq(m.controller+0x108)+0x34),
   counterA4=m.u.mem_read(m.cache+0xa4,1)[0],usedD5=bool(m.u.mem_read(m.cache+0xd5,1)[0]),usedD6=bool(m.u.mem_read(m.cache+0xd6,1)[0]),
   skillSlots=m.inspect()['slots'],normalKinds=[m.u.mem_read(m.rq(normal+i*24)+0x18,1)[0]for i in range(count)])
 def hook(u,a,n,_):
  x=lambda i:u.reg_read(UC_ARM64_REG_X0+i);label=m.stubLabels.get(a)
  if label=='prepared-actor-info-lookup':
   assert x(0)==mgr and x(1)==actorId;u.reg_write(UC_ARM64_REG_X0,infoRef);calls.append(dict(kind=label))
  elif label=='empty-controlled-actor-map':
   m.w(x(3),-1);u.reg_write(UC_ARM64_REG_W0,0);calls.append(dict(kind=label))
  elif label=='preallocated-StopMoveCmd-factory':
   assert x(0)==0;out=x(8);m.q(out,cmd);m.w(out+8,7);m.q(out+16,0x7000000000000000);calls.append(dict(kind=label))
  elif label=='frame-synchronizer-enqueue-endpoint':
   assert x(0)==m.frame;m.put(cmdRef,bytes(u.mem_read(x(1),24)))
   calls.append(dict(kind=label,type=m.u.mem_read(cmd+0x18,1)[0],frameNumber=m.rw(cmd+0x10),actorId=m.rw(cmd+0x14)))
  elif label=='prepared-controller-input-gate':calls.append(dict(kind=label,allowed=kind!='gate-declined'))
  elif label=='array-append'and x(0)==m.controller+0x8d0:
   # Shared admitted TArray storage endpoint executes first in the base hook.
   assert m.rq(x(1))==cmd;calls.append(dict(kind='normal-command-append',queueOffset='0x8d0',type=m.u.mem_read(cmd+0x18,1)[0]))
  elif a in [0x2ebbe64,0x2ebc34c]:
   assert x(0)==driver and x(1)==0
   calls.append(dict(kind='original-driver-flag-clear',offset='0x81'if a==0x2ebbe64 else'0x88'))
  elif a==0x3686a00:calls.append(dict(kind='unexpected-skill-abort'))
 m.u.hook_add(UC_HOOK_CODE,hook)
 before=view();m.run(0x3eb65b0,[reader,1,0]);assert m.rq(reader)==raw+8
 packet=list(calls);calls.clear();m.run(0x227d498,[cmd,cmdRef]);after=view();first=list(calls)
 valid=kind not in ['actor-absent','actor-info-stale','actor-root-stale']
 assert after['direction81']==(not valid) and after['movement88']==(not valid),(kind,first,after)
 assert after['normalKinds']==([3]if valid and kind!='gate-declined'else [])
 assert all(after[k]==before[k]for k in ['cachedMoveTag','currentMoveTag','counterA4','usedD5','usedD6','skillSlots'])
 assert not any(c['kind']=='unexpected-skill-abort'for c in first)
 repeated=None
 if kind=='repeat-stop':
  calls.clear();m.run(0x227d498,[cmd,cmdRef]);repeated=dict(after=view(),calls=list(calls));assert repeated['after']['normalKinds']==[3,3]
 return dict(kind=kind,packetInput=dict(frameNumber=frameNo,actorId=actorId),packetCalls=packet,before=before,executorCalls=first,after=after,repeated=repeated)
fixtures=[fixture(k)for k in ['normal-open','storage-closed','gate-declined','actor-absent','actor-info-stale','actor-root-stale','repeat-stop','large-frame-number']]
harness=ROOT/'tools/extraction/native_angela_input_cache_fixture.py'
doc=dict(schema='native-angela-move-stop-v1',scope='Offline original named StopMoveCmd raw handler/producer/constructor/executor, ordinary actor-role dispatch and historically captured normal-command callback. Deferred queue execution and managed release-to-packet publication remain separate.',
 generator=dict(path=str(Path(__file__).relative_to(ROOT)),sha256=sha(Path(__file__).read_bytes())),harness=dict(path=str(harness.relative_to(ROOT)),sha256=sha(harness.read_bytes())),nativeImage=dict(path=str(p),sha256=sha(p.read_bytes())),
 dependencies=[dict(url='/'+str(d.relative_to(ROOT/'public')),sha256=sha(d.read_bytes()))for d in [routesPath,gesturePath,ROOT/'public/reference/native-combat/angela-move-cache.json']],
 classBinding=dict(name='StopMoveCmd',nameRva='0x104d7d5',nameBytesHex=data(0x104d7d5,12).hex(),classInfoGetter='0x227d0a8',factory='0x39bbc98',constructor='0x227d4a4',compiledVtable='0x457d7a0',executeVirtualOffset='0x68',executeThunk='0x227d498',executor='0x227d15c',commandType=3),
 capturedControllerCallback=dict(bias=hex(bias),slot='0x2c8',target='0x35a78bc',slotCapture=capture('controller-slot0x2c8'),codeCapture=capture('controller-code0x2c8'),qualification='Historical HOU169/gen14 slot endpoint, not current stop delivery; callback appends normal queue8d0, distinct from other event queue8f0.'),
 pointerJoins={hex(a):hex(rel[a])for a in [0x4bbf2f8,0x4b6c330,0x4a462b0,0x49e25f0,0x4b75118,0x49fc2e0,0x457d808,0x4a462c8,0x4bd72a8,0x4ade870,0x4ade7f0,0x4aac820]},
 code=[dict(name=name,rva=hex(a),length=n,bytesHex=data(a,n).hex(),sha256=sha(data(a,n)),instructions=dis(a,n))for name,a,n in REGIONS],fixtures=fixtures,
 contract=['Original handler3eb65b0 raw branch consumes8bytes and forwards frameNumber/actorId to producer3ea9fe8. That producer creates named StopMoveCmd type3 and queues it through the declared frame-synchronizer endpoint. No protocol table key is inferred from handler adjacency.',
 'Original executor resolves the prepared ordinary actor, selects its first input driver with no controlled-actor override, clears driver88 then81 through original setters, and invokes the actor-role dispatcher.',
 'The dispatcher independently calls its C8 input gate. Allowed input tail-dispatches2c8 to historically bound35a78bc, which appends the command reference to normal queue8d0. Declined gate does not undo already cleared flags. Actor-info/root generation failures exit before these changes.',
 'Under the declared nonmutating gate and admitted vector endpoints, immediate execution leaves storedmove68/currentmove108, D5/D6, movement counterA4 and the skill queue unchanged. The normal-command consumer is not executed; these observations do not certify later lifetime or motion.'],
 limits=['Raw handler mode only; compressed-field decoding and managed pointerup/SGW table-key publication remain unjoined.',
 'Prepared ordinary actor/controller/input-driver fields and empty controlled-actor map. Actor lookup, C8 input gate, frame factory allocation, synchronizer append and TArray storage/reference bookkeeping are endpoints. Constructor relocation is identity; no current runtime override is inferred.',
 'No normal queue drain, actual movement-state stop/acceptance, D6 processing, caster/world scheduling, current native publication or physical-phone performance is claimed. Full Android12.1.1.6/rev5193994 parity remains incomplete.'])
encoded=(json.dumps(doc,indent=2)+'\n').encode();out=ROOT/'public/reference/native-combat/angela-move-stop.json';written=not out.exists()or out.read_bytes()!=encoded
if written:out.write_bytes(encoded)
print(json.dumps(dict(bytes=len(encoded),sha256=sha(encoded),fixtures=len(fixtures),written=int(written))))
