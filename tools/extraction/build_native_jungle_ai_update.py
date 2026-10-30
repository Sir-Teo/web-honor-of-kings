#!/usr/bin/env python3
"""Original ARM64 conditional monster tree scheduling; no target execution."""
from pathlib import Path
import sys,json,struct,hashlib
ROOT=Path(__file__).resolve().parents[2];REF=Path('/Users/teodev/Developer/hok-reference');sys.path.insert(0,str(REF/'recovered'))
from angela_death_static import read,cs
from native_source_thunk import resolve,source_relocations
from unicorn import *
from unicorn.arm64_const import *
sha=lambda b:hashlib.sha256(b).hexdigest()
def fixture(actor,frame,period,force=False,disabled=False,enabled=True,valid=True):
 u=Uc(UC_ARCH_ARM64,UC_MODE_ARM);pages=set()
 def M(a,n):
  for p in range(a&~4095,(a+n+4095)&~4095,4096):
   if p not in pages:u.mem_map(p,4096);pages.add(p)
 def W(a,b):M(a,len(b));u.mem_write(a,b)
 def Q(a,v):W(a,struct.pack('<Q',v))
 def I(a,v):W(a,struct.pack('<I',v))
 W(0x2d1acd4,read(0x2d1acd4,0x310));W(0x40a3ffc,read(0x40a3ffc,4))
 for i,cell in enumerate([0x4a4e9c0,0x4a901c8,0x4acfc60]):Q(cell,0x10001000+i*16);W(0x10001000+i*16,bytes.fromhex('c0035fd6'))
 Q(0x49b0448,0x1000c000);Q(0x1000c000,0);Q(0x4bd6dd0,0x40a3ffc);Q(0x49afff0,0x10002000);Q(0x10002000,0x10003000);Q(0x10003000,0x10004000)
 M(0x10004000,0x1000);Q(0x10004000+0x358,0x10005000);Q(0x10004000+0x3a0,0x10006000)
 M(0x10005000,0x1000);I(0x10005000+0x46c+0x14,period);M(0x10006000,4096);I(0x10006000+0x5c,frame)
 ag=0x10007000;ctrl=0x10008000;act=0x10009000
 for a in[ag,ctrl,act]:M(a,4096)
 W(ag+0xdc,bytes([disabled,enabled]));W(ag+0x107,bytes([force]));Q(ag+0x108,ctrl);I(ag+0x110,7 if valid else 8)
 I(ctrl+0xc,7);Q(ctrl+0x10,act);I(act+0x34,actor);I(act+0x58,1);Q(act+0x158,ctrl);I(act+0x160,7)
 calls=[]
 def hook(c,a,n,_):
  if a==0x10001010:calls.append('tree')
  if a==0x10001020:calls.append('post')
 u.hook_add(UC_HOOK_CODE,hook);M(0x1000a000,4096);M(0x1000b000,4096)
 for r,v in[(UC_ARM64_REG_X0,ag),(UC_ARM64_REG_W1,66),(UC_ARM64_REG_SP,0x1000aff0),(UC_ARM64_REG_LR,0x1000b000)]:u.reg_write(r,v)
 u.emu_start(0x2d1acd4,0x1000b000,count=500)
 return dict(input=dict(ordinaryMonsterType1=True,controller658Null=True,controller6c8=0,controller6cc=0,disabledDc=disabled,resourceEnabledDd=enabled,controllerHandleValid=valid,force107=force,actorId=actor,logicalFrame5c=frame,configuredPeriod14=period),output=dict(treeUpdateCalls=calls.count('tree'),postUpdateCalls=calls.count('post'),force107=bool(u.mem_read(ag+0x107,1)[0])))
fixtures=[]
for a,f,p in [(0,0,0),(1,0,0),(1,0,1),(1,1,2),(2,1,2),(0xffffffff,1,3),(0xffffffff,0xffffffff,7),(236,273465,5),(236,273466,5)]:
 for force in [False,True]:fixtures.append(fixture(a,f,p,force))
for kw in [dict(disabled=True),dict(enabled=False),dict(valid=False),dict(valid=False,force=True),dict(disabled=True,force=True)]:fixtures.append(fixture(1,1,2,**kw))
code=[]
for a,n in[(0x2d1acd4,0x310),(0x2cfd01c,0x168),(0x27e06d8,0x40),(0x27d0084,0x50),(0x27d0d80,0x110)]:
 b=read(a,n);code.append(dict(rva=hex(a),bytesHex=b.hex(),sha256=sha(b),instructions=[dict(rva=hex(i.address),op=i.mnemonic,args=i.op_str)for i in cs.disasm(b,a)]))
deps=[ROOT/'public/reference/native-jungle-combat/alternate/behaviors.json',ROOT/'src/native-jungle-ai-update.ts']
p=dict(schemaVersion=1,authority='Original ObjAgent virtual80 prepared ordinary type1/no controller658/6c8/6cc subset only; not a complete AI cycle.',dependencies=[dict(path=str(x),sha256=sha(x.read_bytes()))for x in deps],sourceThunk=resolve(0x2d1afe4),code=code,fixtures=fixtures,emulation=dict(targetCalls=0,preparedMemory=True,calleeStubs=['profiling4a4e9c0','BaseAgent step4a901c8 counts requests only','ObjAgent post4acfc60 counts requests only'],identityGetter='Original40a3ffc RET'),admission=dict(conditionalUpdateDecision=True,currentMonsterOrPeriod=False,objAgentMethodBinding=False,skillRepeatCadence=False),limits=['Caller must prove exact source ObjAgent/controller/ActorRoot identities, enabled/resource bytes and null658/zero6c8/6cc branches.','Period is caller-admitted root358+46c+14 uint32; no period or66ms cadence constant is installed.','Force107 is cleared only inside enabled/resource branch, including stale-controller case.','Tree/post function calls are counted with explicit host stubs; their semantics and native manager visitation order remain unadmitted.','IsSkillCDReady/RealUseSkill/IsUseSkillCompleted XML bindings remain separate; no timing is inferred from zero CD or animation.'])
out=ROOT/'public/reference/native-jungle-combat/ai-update.json';out.write_text(json.dumps(p,indent=2)+'\n');print(sha(out.read_bytes()),len(fixtures))
