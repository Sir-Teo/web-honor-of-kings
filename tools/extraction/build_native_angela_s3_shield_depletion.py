#!/usr/bin/env python3
"""Bounded original shield exhaustion arithmetic and Buff-to-Action stop join."""
from pathlib import Path
import ast,hashlib,json,struct,sys
from unicorn import Uc,UC_ARCH_ARM64,UC_MODE_ARM,UC_HOOK_CODE,UC_HOOK_MEM_INVALID
from unicorn.arm64_const import *
ROOT=Path(__file__).resolve().parents[2]
sys.path.insert(0,'/Users/teodev/Developer/hok-reference/recovered/angela-s3-particle-transform')
from core_code import data,dis,rel
sha=lambda b:hashlib.sha256(b).hexdigest()
base=ROOT/'tools/extraction/build_native_angela_r_natural_stop.py';s=base.read_text();node=next(n for n in ast.parse(s).body if isinstance(n,ast.ClassDef)and n.name=='Machine');exec(compile(ast.get_source_segment(s,node),str(base),'exec'),globals())
REF=Path('/Users/teodev/Developer/hok-reference');meta=json.loads((REF/'recovered/boot-effect-rows.json').read_bytes())['ResSkillCombineCfgInfo'];table=(REF/'volume-0'/f"{meta['sourceKey']}.bin").read_bytes();index=next(i for i,r in enumerate(meta['rows'])if r['iCfgID']==142310);row=table[152+1048*index:152+1048*(index+1)]
assert sha(table)==meta['sourceSha256'];assert row[0x3b2]==0
class ShieldMachine(Machine):
 def __init__(self):
  super().__init__();self.B=self.A+0x1000;self.E=self.A+0x2000;self.C=self.A+0x3000;self.EMPTY=self.A+0x4000;self.VT=0x48bebc0
  self.q(self.B,self.VT);self.w(self.B+8,100);self.w(self.B+12,7);self.q(self.B+0x28,self.A);self.w(self.B+0x30,7);self.q(self.B+0x48,self.E);self.q(self.B+0xb0,self.C);self.put(self.C,row);self.q(self.E+0x118,0)
  self.q(0x4b37da8,self.S+20);self.q(0x4a4e9c8,self.S);self.q(0x4ad0370,rel[0x4ad0370]);self.q(0x4ad05c8,rel[0x4ad05c8]);self.q(0x4a58680,rel[0x4a58680])
 def hook(self,u,pc,n,_):
  if pc==self.S+20:u.reg_write(UC_ARM64_REG_X0,self.EMPTY);return
  if pc==0x36ae8b0:self.events.append(dict(kind='BuffStop-entry',forced=u.reg_read(UC_ARM64_REG_W1),reason=u.reg_read(UC_ARM64_REG_W2)))
  super().hook(u,pc,n,_)
def stop(valid=True,removed=False,count=1):
 m=ShieldMachine();m.w(m.B+0x70,count);m.put(m.B+0x76,bytes([removed]));handle=m.A+0x5000;m.q(handle,m.B);m.w(handle+8,7 if valid else 8);m.run(0x2fd83d8,[m.E,handle,0]);return dict(valid=valid,alreadyRemoved=removed,overlayCount=count,events=m.events,actionHandleAfter=hex(struct.unpack('<Q',m.u.mem_read(m.B+0x28,8))[0]),action231=m.u.mem_read(m.A+0x231,1)[0])
def exhaustion(shield,incoming):
 m=Machine();P=m.A+0x1000;REC=m.A+0x2000;ARGS=m.A+0x3000;DAMAGE=m.A+0x4000;SP=m.ST+0x2f00
 m.q(P,REC);m.q(REC+0x10,ARGS);m.w(DAMAGE,incoming);m.q(SP+0x60,DAMAGE);m.q(SP+0x58,m.A+0x5000);m.q(m.A+0x5000+0x58,m.A+0x6000);m.w(m.A+0x6000+0x58,0);m.w(SP+0xdc,shield);m.w(m.A+0x7000,0)
 m.q(0x4b85718,m.S+24)
 def hook(u,pc,n,_):
  if pc==m.S+24:
   addr=u.reg_read(UC_ARM64_REG_X0);src=u.reg_read(UC_ARM64_REG_X1);m.w(addr,m.word(src));m.events.append(dict(kind='parameter1-write',value=m.word(src)))
 m.u.hook_add(UC_HOOK_CODE,hook)
 m.u.reg_write(UC_ARM64_REG_SP,SP);m.u.reg_write(UC_ARM64_REG_X27,P);m.u.reg_write(UC_ARM64_REG_X24,0);m.u.reg_write(UC_ARM64_REG_W25,incoming);m.u.reg_write(UC_ARM64_REG_W21,shield);m.u.reg_write(UC_ARM64_REG_W20,0)
 exhausted=shield<=incoming;end=0x2b32b50 if exhausted else 0x2b32e98
 m.u.emu_start(0x2b32acc,end,count=10000);assert m.u.reg_read(UC_ARM64_REG_PC)==end
 return dict(shieldBefore=shield,incoming=incoming,exhausted=exhausted,shieldAfter=m.word(ARGS+0x80),incomingAfter=m.word(DAMAGE),events=m.events)
fixtures=[stop(v,r,c)for v,r,c in[(True,False,1),(True,False,2),(False,False,1),(True,True,1)]]
amounts=[exhaustion(a,b)for a,b in[(850,1),(850,849),(850,850),(850,851),(1,1),(0,1)]]
regions=[('Whole incoming-damage shield-kind dispatcher',0x2b37074,0x1b4),('Whole active-track Stop dispatches event virtualC0',0x2d20180,0x140),('SuperArmor Leave native consumer',0x2dfa2f8,0x204),('Whole ordinary shield absorption including deferred depletion loop',0x2b32798,0xa34),('Whole depletion remove consumer',0x2fd83d8,0xa0),('Buff vtable destructor establishes vtable base',0x36b0998,0x20),('Buff virtual78 thunk',0x36aebbc,12),('Whole BuffStop',0x36ae8b0,0x294),('Whole ContextStop',0x2d29268,0x94),('Function27 phase2 dispatch',0x4132120,0x60),('Function27 phase2 cleanup join',0x4133b64,0x1fc)]
deps=[ROOT/'public/reference/native-combat'/n for n in ['angela-s3-self-effect.json','angela-r-queued-stop.json']]
p=dict(schemaVersion=1,scope='Shield type3 exhaustion and positive Buff-to-Action stop source join; bounded ordinary profile, no generic preservation inference.',generator=dict(path=str(Path(__file__).relative_to(ROOT)),sha256=sha(Path(__file__).read_bytes())),harnessDefinition=dict(path=str(base.relative_to(ROOT)),sha256=sha(base.read_bytes())),dependencies=[dict(path=str(x.relative_to(ROOT)),sha256=sha(x.read_bytes()))for x in deps],row=dict(id=142310,bytesHex=row.hex(),sha256=sha(row),forcedStopOverride3b2=row[0x3b2],sourceTableSha256=sha(table)),fixtures=fixtures,exhaustionFixtures=amounts,code=[dict(name=n,rva=hex(a),length=l,bytesHex=data(a,l).hex(),sha256=sha(data(a,l)),instructions=dis(a,l))for n,a,l in regions],pointerFixups={hex(k):hex(rel[k])for k in [0x4ab87a0,0x4ab61b0,0x4aec170,0x48bec38,0x4b37fc8,0x4ad05c8,0x4ad0370]},contract=dict(boundary='2b32acc subtracts incoming from remaining. Strict positive difference follows partial branch2b32e74; equality and overshoot zero parameter1 and enter exhausted branch.',deferred='For selected type3, exhausted branch appends originating Buff handle through4ab61b0 at2b32db4. After absorption traversal2b3313c..3178 calls4aec170=2fd83d8 withW2zero for each exhausted Buff. This is deferred until traversal completes, not an immediate callback at parameter write.',stop='Generation-valid Buff is dispatched throughvirtual78. Count>=2 plus row57==10 is alternate overlay decrement; ordinary self row does not take that branch. Buff vtable48bebc0+78=36aebbc resolves36ae8b0. Row3b2zero preserves forced0; reason0 is preserved. ContextStop2d29268 calls ActionStop then releases and clears its handle.',cleanup='ActionStop forced0 queues ordinary active Action. Existing queued-stop proof closes enabled manager pre/post drains. When forced cleanup traverses active SuperArmor event, its previously proven Leave removes its own kind3 contribution. Do not equate parameter1zero or Buff-stop request with already-completed kind3 removal.',phase2='Function27 phase2 reads parameter0. Type3 selects propertyindex4, reduces property39 flat contribution with max(diff,0), calls2b37778 to remove shield-context bookkeeping, then releases context48. This is cleanup after effect Leave, not proof that shield list depletion preserves the Action.'),emulation=dict(targetInvocations=0,wholeDepletionConsumer=True,wholeBuffStop=True,wholeContextStop=True,wholeActionStopOrdinaryQueueBranch=True,adapters=['Prepared valid BuffAction/Execution handles; Execution118 null selects no optional removal notification. Buff actor getter returns empty generation-qualified handle, excluding post-stop linked-buff propagation.','Original ActionStop executes ordinary queue branch; queue endpoint is nonmutating recorder. Existing separate original queue/drain proof owns manager behavior.','Absorption arithmetic fixtures start at source conditional fragment with prepared registers/stack; generic parameter setter records/copies typed value. Full hurt pipeline, list append, absorption notifications and SuperArmor Leave are source joins/dependencies, not jointly emulated.']),limits=['No whole hurt-to-final-kind3-removal fixture; lifecycle scheduling before/after ActionManager remains dependent on actual caller phase.','Mutating notification subscribers, linked buff propagation, alternate overlay rules and abnormal handles are not generalized.','No live native process, VM, wall-clock observation or Game change.'])
out=ROOT/'public/reference/native-combat/angela-s3-shield-depletion.json';out.write_text(json.dumps(p,indent=2)+'\n');print(json.dumps(dict(path=str(out.relative_to(ROOT)),sha256=sha(out.read_bytes()),stopFixtures=len(fixtures),arithmeticFixtures=len(amounts))))
