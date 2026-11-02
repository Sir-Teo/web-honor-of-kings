"""Original movement-cache windows/storage and explicitly prepared cache Tick flags.

The omitted SkillUseCacheTick constructor defaults and joystick release are not
inferred by these fixtures. Controller/rotation/publication endpoints are declared.
"""
from pathlib import Path
import json,hashlib,struct
from unicorn import UC_HOOK_CODE
from unicorn.arm64_const import *
from native_angela_input_cache_fixture import CacheMachine,data,dis,rel,p
ROOT=Path(__file__).resolve().parents[2];sha=lambda b:hashlib.sha256(b).hexdigest()
REGIONS=[('whole movement callback',0x35a6e40,0x5c),('whole movement abort query',0x3589b8c,0x48),
 ('whole movement-frame storage',0x2c6000c,0xcc),('whole source cache Tick',0x2a6c8a8,0x204),
 ('whole Tick common prepass',0x2a6cab8,0x264),('Tick named ClassInfo getter',0x2a6c7f4,0x9c),
 ('Tick derived constructor',0x2a6cd30,0x30),('Tick ClassInfo thunk',0x2a6c89c,0xc),('Tick execution thunk',0x2a6caac,0xc),('whole Slot6 companion resolver',0x2c61b04,0x60)]
assert [rel[a]for a in [0x4b2bc88,0x4b2a2b0,0x4ac7478,0x4aaec68,0x4ac74b8,0x4ac7528]]==[0x35a6e40,0x3589b8c,0x2c6000c,0x2a6cab8,0x2c60fec,0x2c61b04]
assert [rel[a]for a in [0x46e3388,0x46e3420,0x4aaec40,0x4aaec48,0x4aaec58]]==[0x2a6c89c,0x2a6caac,0x2a6c7f4,0x2a6c890,0x2a6c8a8]
assert data(0x106bc37,22).split(b'\0')[0]==b'AGE::SkillUseCacheTick'
schemaPath=Path('/Users/teodev/Developer/hok-reference/android-runtime/age-damage-schemas/schemas.json')
schema=next(c for c in json.loads(schemaPath.read_bytes())['classes']if c['eventClass']=='AGE::SkillUseCacheTick')
assert {v['name']:v['nativeFieldOffset']for v in schema['properties']}==dict(targetId=0x48,useSkillFlag=0x4c,excuteRotation=0x50,excuteMoveCmd=0x51,excuteCommonAtk=0x52,onlyExecImmediateSkill=0x53,useChargingCache=0x54)

class MoveMachine(CacheMachine):
 def __init__(self):
  super().__init__();self.order=[]
  for _,a,n in REGIONS:self.put(a,data(a,n))
  def endpoint(cell,label):
   a=self.nextStub;self.nextStub+=8;self.put(a,bytes.fromhex('c0035fd61f2003d5'));self.q(cell,a);self.stubLabels[a]=label
  for cell,label in [(0x4b5bfd0,'empty-move-duration-observers'),(0x4a4ea88,'unchanged-optional-hook'),
   (0x4b35df8,'remaining-movement-query'),(0x4ad9f50,'Slot6-companion-endpoint'),
   (0x4bf0348,'direction-provider-endpoint'),(0x4b4a668,'rotation-endpoint'),(0x4b2a360,'movement-state-endpoint')]:endpoint(cell,label)
  for cell in [0x4b2a2b0,0x4ac7478,0x4aaec68,0x4ac74b8,0x4ac7528]:self.q(cell,rel[cell])
  self.moveEvent=0x1030000;self.moveTemplate=0x1031000;self.tickEvent=0x1032000;self.tickTemplate=0x1033000
  self.pm=0x1034000;self.publisher=0x1035000;self.pubVt=0x1036000;self.provider=0x1037000
  self.put(self.moveEvent,bytes(0x10000));self.q(self.moveEvent+0x10,self.moveTemplate)
  self.w(self.moveTemplate+0x4c,0);self.byte(self.moveTemplate+0x69,1);self.w(self.moveEvent+0x34,100)
  self.q(self.moveEvent+0x38,self.comp);self.w(self.moveEvent+0x40,7)
  self.q(self.tickEvent+0x10,self.tickTemplate);self.w(self.tickTemplate+0x48,0)
  self.q(self.actor+0x158,self.controller);self.w(self.actor+0x160,7);self.w(self.controller+0xc,7);self.w(self.controller+8,100)
  self.q(self.actor+0x140,self.pm);self.q(self.root+0x298,self.publisher);self.q(self.publisher,self.pubVt)
  endpoint(self.pubVt+0x1a0,'movement-publication-endpoint')
  self.q(0x49b0080,self.provider);self.q(self.provider,0x1038000);self.w(self.provider+8,7)
  self.u.hook_add(UC_HOOK_CODE,self.moveHook)
 def moveHook(self,u,a,n,_):
  label=self.stubLabels.get(a);x=lambda i:u.reg_read(UC_ARM64_REG_X0+i)
  if label=='remaining-movement-query':u.reg_write(UC_ARM64_REG_W0,0)
  elif label=='empty-move-duration-observers':self.order.append(dict(kind=label))
  elif label=='controller-replay':self.order.append(dict(kind='skill-replay',slot=self.rw(self.rq(x(2))+0x54)))
  elif label=='Slot6-companion-endpoint':self.order.append(dict(kind=label))
  elif label=='direction-provider-endpoint':
   self.order.append(dict(kind=label,angle=struct.unpack('<h',self.u.mem_read(self.rq(self.cache+0x68)+0x1a,2))[0]));u.reg_write(UC_ARM64_REG_X0,1000);u.reg_write(UC_ARM64_REG_X1,0)
  elif label=='rotation-endpoint':
   self.order.append(dict(kind=label,vector=list(struct.unpack('<iii',self.u.mem_read(x(1),12))),flags=[x(2),x(3)]))
  elif label=='movement-state-endpoint':self.order.append(dict(kind=label,args=[x(i)for i in range(1,5)]))
  elif label=='movement-publication-endpoint':self.order.append(dict(kind=label))
  elif a==0x2c6000c:self.order.append(dict(kind='native-move-store',counter=self.u.mem_read(self.cache+0xa4,1)[0]))
  elif a==0x2faad1c:self.order.append(dict(kind='native-slot-readiness',slot=self.rw(x(0)+0x10)))
  elif a==0x2c60fec:self.order.append(dict(kind='native-cache-use',flags=[x(i)for i in range(2,7)]))
  elif a==0x2fac28c:self.order.append(dict(kind='native-abort-mask',reason=x(1)))
 def movementEnter(self,ms):self.clock(ms);self.run(0x2b20808,[self.moveEvent,self.actionHandle])
 def movementLeave(self,ms):self.clock(ms);self.run(0x2b212c0,[self.moveEvent,self.actionHandle])
 def move(self,tag,ms):
  self.clock(ms);frame=0x1040000+tag*0x100;self.put(frame,bytes(0x100));self.w(frame+8,100);self.w(frame+0xc,7);self.byte(frame+0x18,131);self.w(frame+0x34,tag);self.put(frame+0x1a,struct.pack('<h',100+tag))
  self.q(self.controller+0x108,frame);self.w(self.controller+0x110,7);self.run(0x35a6e40,[self.controller]);return self.u.reg_read(UC_ARM64_REG_W0)
 def tick(self,ms,move,rotate,allow):
  self.clock(ms);self.byte(self.tickTemplate+0x51,move);self.byte(self.tickTemplate+0x50,rotate)
  # Prepared absence of a current Action permits reason14. The denied case has
  # a valid active Action and zero mask. Neither represents new mask installation.
  self.q(self.slots[1]+0x300+0x28,0 if allow else self.action)
  self.run(0x2a6c8a8,[self.tickEvent,self.actionHandle])
 def snapshot(self):
  frame=self.rq(self.cache+0x68)
  return dict(counter=self.u.mem_read(self.cache+0xa4,1)[0],forceCounter=self.u.mem_read(self.cache+0xa7,1)[0],checkNoMove=bool(self.u.mem_read(self.cache+0xa8,1)[0]),
   frameTag=self.rw(frame+0x34)if frame else None,usedD5=bool(self.u.mem_read(self.cache+0xd5,1)[0]),usedD6=bool(self.u.mem_read(self.cache+0xd6,1)[0]),skillSlots=self.inspect()['slots'])

def fixture(skill,move,rotate,allow,queued,ready=True,accept=True):
 m=MoveMachine();trace=[];end=396 if skill==14210 else 330
 def step(name,fn):
  m.order=[];result=fn();trace.append(dict(operation=name,result=result,after=m.snapshot(),calls=list(m.order)))
 m.enter(skill,66)
 if queued:m.store(2,7,132)
 step('before movement Duration',lambda:m.move(1,198));assert trace[-1]['result']==1 and trace[-1]['after']['frameTag']is None
 step('movement Duration enter',lambda:m.movementEnter(264));assert m.snapshot()['counter']==1
 step('first stored move',lambda:m.move(2,264));assert m.snapshot()['frameTag']==2
 step('replacement stored move',lambda:m.move(3,280));assert m.snapshot()['frameTag']==3
 m.leave(end)
 step('movement Duration leave',lambda:m.movementLeave(end));assert m.snapshot()['counter']==0 and m.snapshot()['frameTag']==3
 step('closed storage ignores new frame',lambda:m.move(4,end));assert m.snapshot()['frameTag']==3
 m.ready=ready;m.accept=accept
 step('prepared cache Tick',lambda:m.tick(end,move,rotate,allow));assert m.snapshot()['usedD5'] and m.snapshot()['frameTag']==3
 first=trace[-1]['calls'];assert first[0]==dict(kind='native-cache-use',flags=[0,int(move),int(rotate),0,0])
 assert len([c for c in first if c['kind']=='movement-state-endpoint'])==int(move and allow and not queued),(skill,move,rotate,allow,first)
 assert len([c for c in first if c['kind']=='rotation-endpoint'])==int(rotate)
 if queued:assert next(i for i,c in enumerate(first)if c['kind']=='native-slot-readiness')<next((i for i,c in enumerate(first)if c['kind']in ['rotation-endpoint','movement-state-endpoint']),len(first))
 step('same retained frame is not used twice',lambda:m.tick(end+66,move,rotate,allow));assert not any(c['kind']in ['direction-provider-endpoint','rotation-endpoint','movement-state-endpoint']for c in trace[-1]['calls'])
 step('next movement Duration enter',lambda:m.movementEnter(end+132))
 m.q(m.slots[1]+0x300+0x28,m.action)
 step('new frame resets used markers',lambda:m.move(5,end+132));assert not m.snapshot()['usedD5'] and not m.snapshot()['usedD6'] and m.snapshot()['frameTag']==5
 step('next movement Duration leave',lambda:m.movementLeave(end+198))
 step('new frame has one new visit',lambda:m.tick(end+198,move,rotate,True));assert m.snapshot()['usedD5']
 assert len([c for c in trace[-1]['calls']if c['kind']=='movement-state-endpoint'])==int(move)
 return dict(skillId=skill,preparedFlags=dict(move=move,rotate=rotate,abortAllowed=allow,queuedSkill=queued,slotReady=ready,controllerAccepted=accept),trace=trace)
fixtures=[fixture(skill,*flags)for skill in [14210,14220]for flags in [(False,False,True,False),(True,False,True,False),(True,True,False,False),(True,True,True,True),(True,True,True,True,False,True),(True,True,True,True,True,False)]]
cachePath=ROOT/'public/reference/native-combat/angela-input-cache.json';cache=json.loads(cachePath.read_bytes());movePath=ROOT/'public/reference/native-combat/angela-move-abort.json';harness=ROOT/'tools/extraction/native_angela_input_cache_fixture.py'
doc=dict(schema='native-angela-move-cache-v1',scope='Offline original Duration/callback/storage/cache Tick/cache use with explicitly prepared literal Tick flags and declared controller/vector/publication endpoints. No native process or REA execution.',
 generator=dict(path=str(Path(__file__).relative_to(ROOT)),sha256=sha(Path(__file__).read_bytes())),harness=dict(path=str(harness.relative_to(ROOT)),sha256=sha(harness.read_bytes())),nativeImage=dict(path=str(p),sha256=sha(p.read_bytes())),
 dependencies=[dict(url='/'+str(d.relative_to(ROOT/'public')),sha256=sha(d.read_bytes()))for d in [cachePath,movePath]],schemaSource=dict(path=str(schemaPath),sha256=sha(schemaPath.read_bytes()),selected=schema),
 eventClassBinding=dict(name='AGE::SkillUseCacheTick',nameRva='0x106bc37',nameBytesHex=data(0x106bc37,22).hex(),classInfoGetter='0x2a6c7f4',derivedConstructor='0x2a6cd30',compiledVtable='0x46e3370',classInfoVirtual='0x18',tickVirtual='0xb0',templateConstructorDefaultsEstablished=False),
 roots=[dict(skillId=r['skillId'],moveTrack=next(t for t in r['tracks']if t['index']==4))for r in cache['roots']],
 pointerJoins={hex(a):hex(rel[a])for a in [0x4b2bc88,0x4b2a2b0,0x4ac7478,0x4aaec68,0x4ac74b8,0x4ac7528,0x4ad9f50,0x4b4a668,0x4b2a360,0x46e3388,0x46e3420,0x4aaec40,0x4aaec48,0x4aaec58]},
 code=[dict(name=name,rva=hex(a),length=n,bytesHex=data(a,n).hex(),sha256=sha(data(a,n)),instructions=dis(a,n))for name,a,n in REGIONS],fixtures=fixtures,
 contract=['Source Q movement track250..350 and E200..300 have cacheMove=true with omitted clear-on-leave false. Original Duration Enter increments signedA4; Leave decrements it and preserves the cached frame under the selected defaults.',
 'Actual controller callback still returns handled1 while counterA4=0, but storage retains no frame. Inside the entered movement Duration, whole original storage replaces its single frame and clears D5/D6. After Leave, an incoming frame cannot replace the retained one under forcecounter0.',
 'Whole source Tick2a6c8a8 reads the named literal fields and calls actual2c60fec with useSkillFlag/executeMove/executeRotation/onlyImmediate/useCharging in arguments2..6. Omitted constructor defaults are NOT established by these explicitly prepared flag fixtures.',
 'Cache use attempts the selected skill before its retained move-frame section. Entering the main skill/common attempt path explicitly clears the move-execution boolean at2c6146c, including selected-slot not-ready and controller rejection. Rotation can still be requested; this is not a move-state2 callback after a selected skill attempt. Optional rotation decodes the retained angle through an admitted vector provider and calls the original-selected movement method endpoint; move=true then queries actual abort reason14 and can call controller state2 plus publication endpoints.',
 'The move frame remains retained but is marked D5used after this visit, including when both selected flags are false or the current abort mask denies movement. Repeating cache use does not repeat rotation or movement for that frame.',
 'Cell4ac7528 resolves the original Slot6 companion wrapper2c61b04 and tail4ad9f50; it is not itself the cached move-frame replay. The older skill-only fixture declared that call a no-op endpoint. The actual move-frame processing is the later section of2c60fec.'],
 limits=['Valid prepared actor/component/slot/Action references, frame131 and point skill input, no attached units or dynamic operand hooks. Duration observer callbacks are declared empty mutable endpoints.',
 'The prepared rotation vector is1000/0/0; the provider conversion itself, rotation controller, movement-state2 controller and publication acceptance/effects are endpoints. No displacement or real current command execution is claimed.',
 'The allowed-abort case has no current Action; denied has a current Action and zero mask. New Skill acceptance/mask installation and controller side effects are not inferred from the replay endpoint.',
 'Actual omitted SkillUseCacheTick template defaults, common-attack prepass enabled path, forced counters, A8writers, charging/immediate buffers, release/stop frame handling, native ingress/global scheduling and cached-tap Game integration remain separate.'])
encoded=(json.dumps(doc,indent=2)+'\n').encode();out=ROOT/'public/reference/native-combat/angela-move-cache.json';written=not out.exists()or out.read_bytes()!=encoded
if written:out.write_bytes(encoded)
print(json.dumps(dict(bytes=len(encoded),sha256=sha(encoded),fixtures=len(fixtures),written=int(written))))
