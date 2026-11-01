"""142290 row, original slow handler snapshots, amount and queued replacement.
Offline original ARM64 only; typed allocation/RNG/target execution are not used.
"""
from pathlib import Path
import ast,hashlib,json,struct,sys
from collections import deque
from unicorn import *
from unicorn.arm64_const import *
ROOT=Path(__file__).resolve().parents[2];REF=Path('/Users/teodev/Developer/hok-reference')
sys.path.insert(0,str(REF/'recovered/angela-s3-particle-transform'));from core_code import data,dis,rel
sha=lambda b:hashlib.sha256(b).hexdigest()
def bind(path):return dict(path=path,sha256=sha((ROOT/path).read_bytes()))
def extract(path,name,edits=()):
 text=(ROOT/'tools/extraction'/path).read_text();node=next(n for n in ast.parse(text).body if isinstance(n,ast.FunctionDef)and n.name==name);code=ast.get_source_segment(text,node)
 for old,new in edits:assert old in code,old;code=code.replace(old,new)
 ns=globals().copy();ns['raw']=data;exec(code,ns);return ns[name]

class SlowMachine:
 def __init__(self,rank=1,resistance=0,suppressed=False,old_percent=0):
  self.u=Uc(UC_ARCH_ARM64,UC_MODE_ARM);self.rank=rank;self.resistance=resistance;self.suppressed=suppressed;self.events=[];self.snapshots={};self.next_snapshot=0
  for a,n in [(0x430e000,0x3000),(0x2eac000,0x1000),(0x3aae000,0x1000),(0x2c71000,0x1000),(0x2d2d000,0x1000),(0x102d000,0x1000),(0x100000,0x1000),(0x200000,0x40000),(0x300000,0x10000)]:self.u.mem_map(a,n)
  self.u.mem_write(0x102d8f0,data(0x102d8f0,16))
  for a,n in [(0x430f6e8,0x8fc),(0x430ed80,0x6c0),(0x430e710,0x3b4),(0x2eacb4c,0x290),(0x3aae284,0x94),(0x3aae318,0x90),(0x2c71cc0,0x1e8),(0x2d2d5f8,0x4c)]:self.u.mem_write(a,data(a,n))
  self.S=0x200000;self.TARGET=0x201000;self.SOURCE=0x202000;self.BUFF=0x203000;self.WRAPPER=0x204000;self.PROPERTY=0x205000;self.STATIC=0x206000;self.CTRL=0x207000;self.MANAGER=0x208000;self.UNIT=0x209000;self.TYPE=0x20a000;self.EXECH=0x20b000;self.EXEC=0x20c000;self.ROW=0x20d000
  self.q(self.S,self.TARGET);self.w(self.S+8,7);self.q(self.S+0x18,self.SOURCE);self.w(self.S+0x20,8)
  self.w(self.TARGET+0xc,7);self.w(self.SOURCE+0xc,8);self.w(self.TARGET+8,2);self.w(self.SOURCE+8,2);self.q(self.SOURCE+0xc8,self.STATIC);self.w(self.STATIC+0xdc,2)
  self.q(self.TARGET+0x200,self.BUFF);self.q(self.BUFF+0x88,self.MANAGER);self.w(self.BUFF+0x90,1);self.q(self.TARGET+0x188,self.WRAPPER);self.q(self.SOURCE+0x188,self.WRAPPER);self.q(self.WRAPPER+0x3d8,self.PROPERTY)
  self.q(self.TARGET+0x158,self.CTRL);self.w(self.TARGET+0x160,9);self.w(self.CTRL+0xc,9);self.w(self.UNIT+0xc,10);self.w(self.UNIT+8,1);self.q(self.TYPE,0x1234);self.w(self.PROPERTY+0x64,old_percent)
  self.u.mem_write(self.ROW,ROW);self.w(self.S+0x60,7)
  for i,v in enumerate(PARAMS):self.w(self.S+0x68+4*i,v)
  for i,v in enumerate(GROWTH):self.w(self.S+0xb4+4*i,v)
  self.callbacks={};self.next_stub=0x100010
  def snapshot_unit(c):
   self.handle(c.reg_read(UC_ARM64_REG_X8),self.UNIT,10);self.w(self.UNIT+8,self.i(self.UNIT+8)+1)
  def snapshot_create(c):
   key=(self.ptr(c.reg_read(UC_ARM64_REG_X1)),self.i(c.reg_read(UC_ARM64_REG_X1)+8));obj=0x220000+self.next_snapshot*0x1000;self.next_snapshot+=1;self.w(obj+0xc,11);self.w(obj+8,2);self.q(obj+0x10,obj+0x100);self.w(obj+0x10+0x18,4);self.w(obj+0x10+0x1c,0);self.snapshots[key]=obj;self.handle(c.reg_read(UC_ARM64_REG_X8),obj,11);self.events.append(dict(kind='snapshot-create',context=hex(key[0]),generation=key[1],type=c.reg_read(UC_ARM64_REG_W2)))
  def snapshot_remove(c):
   h=c.reg_read(UC_ARM64_REG_X2);key=(self.ptr(h),self.i(h+8));obj=self.snapshots.pop(key);self.w(obj+8,self.i(obj+8)-1);self.events.append(dict(kind='snapshot-remove',context=hex(key[0]),remainingReferences=self.i(obj+8)))
  def set_primitive(c,boolean=False):
   value=self.u.mem_read(c.reg_read(UC_ARM64_REG_X1),1 if boolean else 4);self.u.mem_write(c.reg_read(UC_ARM64_REG_X0),bytes(value));self.w(c.reg_read(UC_ARM64_REG_X0)+0x24,0)
  def copy_primitive(c):self.u.mem_write(c.reg_read(UC_ARM64_REG_X0),bytes(self.u.mem_read(c.reg_read(UC_ARM64_REG_X1),128)))
  def percent(c,sign):
   value=self.i(c.reg_read(UC_ARM64_REG_X1));self.w(self.PROPERTY+0x64,self.i(self.PROPERTY+0x64)+sign*value);self.events.append(dict(kind='percent-add'if sign==1 else'percent-remove',value=value))
  def execution(c):c.reg_write(UC_ARM64_REG_X0,self.EXECH)
  def aux_add(c):self.events.append(dict(kind='aux-add',combineId=c.reg_read(UC_ARM64_REG_W3)))
  def aux_remove(c):self.events.append(dict(kind='aux-remove',combineId=c.reg_read(UC_ARM64_REG_W1),layers=c.reg_read(UC_ARM64_REG_W5)))
  for slot,callback in [(0x4a4ea60,lambda c:None),(0x4a4e9e8,lambda c:c.reg_write(UC_ARM64_REG_W0,0)),(0x4a4e9c0,lambda c:None),
   (0x4a93340,snapshot_unit),(0x4a931f8,snapshot_create),(0x4a93350,snapshot_remove),
   (0x4b83ed0,lambda c:None),(0x4b85718,lambda c:set_primitive(c)),(0x4b85708,lambda c:set_primitive(c,True)),(0x4b855d8,lambda c:None),(0x49f8c30,copy_primitive),
   (0x4a504e8,lambda c:c.reg_write(UC_ARM64_REG_X0,self.TYPE)),(0x4a50510,lambda c:c.reg_write(UC_ARM64_REG_X0,self.TYPE)),(0x4b855e8,lambda c:c.reg_write(UC_ARM64_REG_W0,1)),
   (0x4aeb700,lambda c:c.reg_write(UC_ARM64_REG_W0,self.resistance)),(0x4b2b030,lambda c:c.reg_write(UC_ARM64_REG_W0,int(self.suppressed))),
   (0x4b2a6c0,lambda c:None),(0x4a58680,lambda c:self.q(c.reg_read(UC_ARM64_REG_X0),0)),
   (0x4adde80,lambda c:c.reg_write(UC_ARM64_REG_W0,self.rank)),(0x4ac4b48,lambda c:c.reg_write(UC_ARM64_REG_W0,0)),(0x4ac4b58,lambda c:c.reg_write(UC_ARM64_REG_W0,0)),(0x4aeb6c0,lambda c:c.reg_write(UC_ARM64_REG_W0,0)),(0x4aeb6d0,lambda c:c.reg_write(UC_ARM64_REG_W0,0)),
   (0x4ac4c88,lambda c:percent(c,-1)),(0x4ac4c78,lambda c:percent(c,1)),(0x4ad0628,execution),(0x4aec300,aux_add),(0x4aec160,aux_remove)]:self.stub(slot,callback)
  for slot,target in [(0x4bee328,0x430ed80),(0x4bee310,0x430e710),(0x4addec8,0x2eaccdc),(0x4adde90,0x2eacb4c),(0x4addea0,0x2eacb94),(0x4addeb0,0x2eacba8),(0x4ac83b8,0x2c71cc0),(0x4b856e8,0x3aae284),(0x4b856f8,0x3aae318)]:self.slot(slot,target)
  self.slot(0x4a78df8,rel[0x4a78df8])
  self.trace=deque(maxlen=16)
  def instruction(c,a,n,_):
   self.trace.append(a)
   if a in self.callbacks:self.callbacks[a](c)
  self.u.hook_add(UC_HOOK_CODE,instruction)
 def q(self,a,v):self.u.mem_write(a,struct.pack('<Q',v&0xffffffffffffffff))
 def w(self,a,v):self.u.mem_write(a,struct.pack('<I',v&0xffffffff))
 def i(self,a):return struct.unpack('<i',self.u.mem_read(a,4))[0]
 def ptr(self,a):return struct.unpack('<Q',self.u.mem_read(a,8))[0]
 def handle(self,address,pointer,generation):self.q(address,pointer);self.w(address+8,generation);self.q(address+16,0x7000000000000000)
 def slot(self,address,target):
  try:self.u.mem_map(address&~0xfff,0x1000)
  except UcError:pass
  self.q(address,target)
 def stub(self,slot,callback):
  address=self.next_stub;self.next_stub+=16;self.u.mem_write(address,bytes.fromhex('c0035fd6'));self.callbacks[address]=callback;self.slot(slot,address)
 def run(self,state,context=0x210000,execution_valid=True):
  self.w(context+0xc,12);self.w(context+0x70,1);self.q(context+0xb0,self.ROW);self.handle(self.S+0x168,context,12);self.w(self.S+0x110,state)
  if state==0:self.q(self.S+0x48,0);self.w(self.S+0x50,0);self.w(self.S+0x114,0)
  self.handle(self.EXECH,self.EXEC if execution_valid else 0,13 if execution_valid else 0);self.w(self.EXEC+0xc,13)
  start=len(self.events)
  for reg,value in [(UC_ARM64_REG_SP,0x30fff0),(UC_ARM64_REG_X0,self.S),(UC_ARM64_REG_LR,0x100000)]:self.u.reg_write(reg,value)
  try:self.u.emu_start(0x430f6e8,0x100000,count=100000)
  except UcError as error:raise RuntimeError(f'Original handler at {self.u.reg_read(UC_ARM64_REG_PC):x}: {error}; trace={[hex(a)for a in self.trace]}; events={self.events[-5:]}')from error
  snapshot=self.ptr(self.S+0x48);values=([self.i(self.ptr(snapshot+0x10)+128*i)for i in range(3)]+[int(self.u.mem_read(self.ptr(snapshot+0x10)+128*3,1)[0])])if snapshot else None
  return dict(state=state,liveRank=self.rank,liveResistance44=self.resistance,liveSuppressed=self.suppressed,savedApplied114=self.i(self.S+0x114),percent64=self.i(self.PROPERTY+0x64),snapshotPresent=bool(snapshot),snapshotValues=values,events=self.events[start:])

if __name__=='__main__':
 identity=json.loads((REF/'recovered/gamecore-live-executable/manifest.json').read_bytes());assert sha(data.__globals__['b'])==identity['derivedSha256']
 rolesPath='public/reference/native-combat/angela-s2-pool-role-gates.json';roles=json.loads((ROOT/rolesPath).read_bytes());effect=next(x for x in roles['effectAssociations']if x['id']==142290);cfg=effect['row'];program=effect['program']
 table=(REF/'volume-0/d87f9dff4a929959.bin').read_bytes();index=effect['sourceRow'];ROW=table[152+index*1048:152+(index+1)*1048];assert sha(ROW)==effect['rowSha256']
 func=cfg['astSkillFuncInfo_bytes']['elements'][0];PARAMS=[x['iParam']for x in func['astSkillFuncParam_bytes']['elements']];GROWTH=[x['iParam']for x in func['astSkillFuncGroup_bytes']['elements']]
 assert PARAMS==[1,3000,0,0,0,0,0,0,0,0,11002]+[0]*8 and GROWTH==[0,600]+[0]*17
 assert [cfg[k]for k in ['bOverlayRule','iOverlayMax','iDuration','bAgeImmeExcute','bAgeImmeStop']]==[4,1,1500,1,0]
 fixtures=[]
 for rank,resistance,suppressed in [(1,0,False),(3,0,False),(6,0,False),(1,3333,False),(6,10000,False),(3,0,True),(65535,0,False),(65535,3333,False)]:
  machine=SlowMachine(rank,resistance,suppressed,500);entry=machine.run(0);machine.rank=6 if rank==1 else 1;machine.resistance=9000;machine.suppressed=not suppressed;leave=machine.run(2,execution_valid=False)
  signed=lambda n:((n+2147483648)%4294967296)-2147483648
  amount=signed(3000+600*(rank-1));applied=0 if suppressed else int(signed(amount*(10000-resistance))/10000)if resistance>0 else amount
  assert entry['savedApplied114']==applied and entry['percent64']==500-applied and entry['snapshotValues']==[2,0,resistance,int(suppressed)],(rank,resistance,suppressed,entry,applied)
  assert leave['percent64']==500 and not leave['snapshotPresent']and not machine.snapshots
  assert any(e['kind']=='aux-add'and e['combineId']==11002 for e in entry['events'])and any(e['kind']=='aux-remove'for e in leave['events'])
  fixtures.append(dict(entry=entry,leave=leave))
 admission=extract('build_native_arthur_primary_readmission.py','fixture',[("json.loads((REF/'recovered/boot-effect-rows.json').read_bytes())['ResSkillCombineCfgInfo']['rows']",'CACHED_ROWS'),("(REF/'volume-0/d87f9dff4a929959.bin').read_bytes()",'CACHED_TABLE'),('0x4b37000,0x4aec000','0x4ab8000,0x4b37000,0x4aec000'),('(0x36aaee8,0x278)','(0x36aaee8,0x278),(0x2b2fee0,0xf8)'),('(0x4b37d38,overlay)','(0x4ab8500,0x2b2fee0),(0x4b37d38,overlay)'),('Q(old,vt);','Q(old,vt);Q(old+0xb0,row);')])
 admission.__globals__.update(CACHED_ROWS=json.loads((REF/'recovered/boot-effect-rows.json').read_bytes())['ResSkillCombineCfgInfo']['rows'],CACHED_TABLE=table)
 admissions=[admission(142290,s)for s in [[],[dict(combineId=142290)],[dict(combineId=142290),dict(combineId=142290)],[dict(combineId=169290)],[dict(combineId=142290,actionEnded231=True)],[dict(combineId=142290,actionValid=False)],[dict(combineId=142290,generationValid=False)]]]
 assert all(f['admitted']and f['incomingOverlay']==1 for f in admissions)
 duration=extract('build_native_angela_s2_initial_control.py','duration');duration.__globals__['row']=ROW;assert duration()==1500
 setter=extract('build_native_angela_s2_initial_control.py','setduration',[('W(A+0x120,1500)','W(A+0x120,1000)'),('W(E+0x34,1500)','W(E+0x34,1000)')]);scaled=setter(1500);assert scaled['eventDuration']==scaled['actionLength']==1500
 completion=extract('build_native_hou_yi_passive_clock.py','completion_fixture',[('W(action+0x120,3000);W(action+0x148,2970)','W(action+0x120,1500);W(action+0x148,1470)'),("'oldStoredCurrentMs':2970","'oldStoredCurrentMs':1470")]);ends=[completion(t,0)for t in [1499,1500,1501]]
 phases=extract('native_arthur_s1_lifecycle_fixtures.py','periodic',[("'enter':0x2eaf650,'update':0x2eb0f6c,'leave':0x2eb0334","'enter':0x2eae33c,'update':0x2eae430,'leave':0x2eae3b0"),('(0x2eae3b0,0x54)','(0x2eae3b0,0x84)')]);duration_phases=[phases(op)for op in ['enter','update','leave']]
 ranges=[(0x430f6e8,0x8fc),(0x430ed80,0x6c0),(0x430e710,0x3b4),(0x2eacb4c,0x290),(0x3aae284,0x94),(0x3aae318,0x90),(0x2c71cc0,0x1e8),(0x2d2d5f8,0x4c),(0x2b2fee0,0xf8),(0x36aea4c,0x34)]
 deps=[rolesPath,'public/reference/native-combat/hou-yi-s2-slow-state.json','public/reference/native-combat/hou-yi-s2-slow-leave.json','public/reference/native-combat/hou-yi-passive-clock.json','public/reference/native-combat/angela-passive-movement-lifecycle.json','public/reference/native-jungle-combat/projectile-slow-auxiliary.json']
 doc=dict(schemaVersion=1,codeVersion='12.1.1.6',sourceBinary=dict(referencePath='recovered/gamecore-live-executable/libGameCore-live-code.so',sha256=identity['derivedSha256'],kind='derived-executable-snapshot'),scope='Prepared142290 original handler snapshot/amount/leave, rule4-max1 admission and1500ms queued-stop Action; not current native property/context or allocator observation.',generator=bind('tools/extraction/build_native_angela_s2_slow.py'),harnessInputs=[bind('tools/extraction/'+name)for name in ['build_native_arthur_primary_readmission.py','build_native_angela_s2_initial_control.py','build_native_hou_yi_passive_clock.py','native_arthur_s1_lifecycle_fixtures.py']],dependencies=[bind(p)for p in deps],
  source=dict(combineId=142290,rowIndex=index,rowSha256=sha(ROW),rowHex=ROW.hex(),params=PARAMS,growth=GROWTH,overlayRule=4,maxOverlay=1,durationMs=1500,immediateExecute=True,immediateStop=False,program=program),
  fixtures=fixtures,admissionFixtures=admissions,durationResult=1500,setDurationFixture=scaled,completionFixtures=ends,durationPhases=duration_phases,
  code=[dict(rva=hex(a),length=n,sha256=sha(data(a,n)),bytesHex=data(a,n).hex(),instructions=dis(a,n))for a,n in ranges],
  findings=['Own142290 layer remains1 under rule4/max1, replacing eligible same-ID contexts without a caster filter. Row immediateStop0 makes old removal queued; old saved contribution survives until its own Leave.',
   'Original amount/parameter/growth helpers produce3000+600*(resolved rank-1). Ordinary resistance44 scales signed32 multiplication then truncation; source plain0..10000 fixtures preserve saved actual applied114.',
   'Whole handler enters a per-context snapshot, appending source category, parameter9, resistance44 and suppression in that order. Leave reads that same retained handle and restores saved114 despite changed current rank/resistance/suppression.',
   'Suppressed entry still requests auxiliary11002, and Leave removes it even when current Action execution is invalid. Auxiliary lifetime/readmission remains the separately recovered shared function7 contract.',
   'Row1500 scales authored1000 Duration to1500. Enter dispatches state0 once, ordinary Duration update has no function dispatch, and Leave dispatches2. Exact1500 updates; strict crossing clamps then queues stop0.'],
  prepared=['Snapshot unit/typed snapshot allocation and map membership are explicit owned providers, keyed by supplied BuffContext handle. Original handler owns SSF48 assignment/refcount/readback/clear; original vector append executes with capacity4.',
   'Primitive inline int/bool variant setters/copy and RTTI match are prepared providers; original int/bool accessors execute. This does not establish arbitrary native Variant heap ownership.',
   'Rank is a supplied effective ordinary slot rank; original frequency getter and growth/overlay helpers execute with actual row, no overrides, SSF224zero and own layer1.',
   'Optional recipient amount-adjustment manager handle is deliberately generation-invalid, so the original generic consumer skips its unadmitted extra modifier callback.',
   'Live resistance/suppression are supplied providers, percentage endpoints use admitted additive byte94true arithmetic, and source/target stat coefficients are zero as authored.',
   'Auxiliary add/remove and controller-originator notifications record exact original requests; no actual native lifecycle callbacks run.'],
  limits=['No active native142290 snapshot, final Property15 object, native clock delivery or whole hit-to-slow execution observed.',
   'Snapshot allocator/map/RTTI/primitive providers, actual actor/controller/current property installation and native hook/reentrant mutations remain admissions.',
   'Recipient duration modifiers, dynamic maximum/parameters, nonordinary rank providers and extra source factor9 remain outside the ordinary profile.',
   'Queued old Leave must be separately composed with real Action manager pre/post drains; source admission alone does not authorize immediate undo.',
   'Shared11002 group interactions, complete controller/visual/particle effects and full native damage pipeline remain separate.'])
 out=ROOT/'public/reference/native-combat/angela-s2-slow.json';out.write_text(json.dumps(doc,indent=2)+'\n');print(json.dumps(dict(path=str(out.relative_to(ROOT)),sha256=sha(out.read_bytes()),fixtures=len(fixtures),admissions=len(admissions))))
