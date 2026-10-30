"""Original displacement core with actual38108e8 locked80 predicate; host-only."""
from pathlib import Path
import json,struct,hashlib
from elftools.elf.elffile import ELFFile
from unicorn import Uc,UC_ARCH_ARM64,UC_MODE_ARM,UC_HOOK_CODE
from unicorn.arm64_const import *
ROOT=Path(__file__).resolve().parents[2];REF=Path('/Users/teodev/Developer/hok-reference');sha=lambda b:hashlib.sha256(b).hexdigest()
IMAGE=REF/'recovered/gamecore-live-executable/libGameCore-live-code.so'
with IMAGE.open('rb')as f:
 elf=ELFFile(f);segments=[dict(s.header)for s in elf.iter_segments()if s['p_type']=='PT_LOAD']
 def raw(a,n):
  s=next(s for s in segments if s['p_vaddr']<=a and a+n<=s['p_vaddr']+s['p_filesz']);f.seek(a-s['p_vaddr']+s['p_offset']);return f.read(n)
 ranges=[(0x3813ac0,0x1dc),(0x22cd64c,0x28),(0x22cd560,0x20),(0x3819af0,0x8c),(0x4334f84,0xd8),(0x434f9f0,0x4c),(0x38108e8,0xd0)]
 code=[{'rva':hex(a),'length':n,'sha256':sha(raw(a,n)),'bytesHex':raw(a,n).hex()}for a,n in ranges]
def fixture(direction,delta):
 u=Uc(UC_ARCH_ARM64,UC_MODE_ARM);pages=set()
 for a,n in ranges:
  for p in range(a&~4095,(a+n+4095)&~4095,4096):pages.add(p)
 for p in pages|{0x4b4a000,0x4b4b000,0x4a4a000,0x4bf0000,0x4bf1000}:u.mem_map(p,4096)
 for a,n in[(0x100000,4096),(0x200000,0x10000),(0x300000,0x10000)]:u.mem_map(a,n)
 for c in code:u.mem_write(int(c['rva'],16),bytes.fromhex(c['bytesHex']))
 Q=lambda a,v:u.mem_write(a,struct.pack('<Q',v));W=lambda a,v:u.mem_write(a,struct.pack('<I',v&0xffffffff))
 C=0x200000;T=0x201000;ACTOR=0x202000;RET=0x100000;NO=0x100010;END=0x100020
 for a in[RET,NO,END]:u.mem_write(a,bytes.fromhex('c0035fd6'))
 for a,v in[(0x4b4af98,NO),(0x4b4aeb8,0x38108e8),(0x4a4aa48,0x22cd64c),(0x4a4aa38,0x22cd560),(0x4b4b118,0x3819af0),(0x4b4b168,END),(0x4bf0328,0x4334f84),(0x4bf13a0,0x434f9f0)]:Q(a,v)
 Q(C,T);W(C+0x28,30000);Q(C+0x68,ACTOR);W(C+0x70,3);W(ACTOR+0xc,3);u.mem_write(T+0x148,b'\x01');u.mem_write(C+0x80,b'\x01');u.mem_write(C+0xcc,b'\x01');u.mem_write(C+0x58,struct.pack('<3iBB',*direction,0,1));completed=[];gates=[]
 def hook(uc,a,n,_):
  if a==NO:uc.reg_write(UC_ARM64_REG_W0,0)
  if a==END:completed.append(uc.reg_read(UC_ARM64_REG_W1))
  if a==0x38108e8:gates.append(a)
 u.hook_add(UC_HOOK_CODE,hook);u.reg_write(UC_ARM64_REG_SP,0x30fff0);u.reg_write(UC_ARM64_REG_X0,C);u.reg_write(UC_ARM64_REG_W1,delta);u.reg_write(UC_ARM64_REG_W2,delta);u.reg_write(UC_ARM64_REG_LR,RET);u.emu_start(0x3813ac0,RET,count=10000)
 vector=struct.unpack('<3i',struct.pack('<QI',u.reg_read(UC_ARM64_REG_X0),u.reg_read(UC_ARM64_REG_X1)&0xffffffff))
 return{'direction58':dict(zip('xyz',direction)),'effectiveDeltaMs':delta,'locked80':True,'directionReadyCC':True,'requestedDeltaRaw':dict(zip('xyz',vector)),'completionSetterRequests':completed,'actualRealtimePredicateCalls':len(gates)}
fixtures=[fixture(v,dt)for v in[(100,0,0),(3000,0,4000),(-3000,0,-4000),(0,0,0)]for dt in[0,1,33,66]]
proof={'schemaVersion':1,'scope':'Locked80/no-acceleration requested displacement only, after source travel clock cap/decrement. Not destination/physical commit/Enter.','dependencies':[{'url':'/reference/native-combat/arthur-s1-dash-step.json','sha256':sha((ROOT/'public/reference/native-combat/arthur-s1-dash-step.json').read_bytes())},{'url':'/reference/native-combat/arthur-move12-protection-state.json','sha256':sha((ROOT/'public/reference/native-combat/arthur-move12-protection-state.json').read_bytes())}],'code':code,'emulation':{'engine':'Unicorn ARM64 host-only','targetInvocations':0,'actual':['Complete3813ac0 displacement core','Original38108e8 with valid type0/realtime target handle and actual locked80=1','Original22cd64c/22cd560 speed,3819af0 max-pursuit-false branch,4334f84/434f9f0 normalization'],'providers':['Empty curve callback false','Completion setter recorder only; never invoked by these locked fixtures'],'fixtures':fixtures},'findings':['Original38108e8 returnsfalse for locked80 even when template148/realtime istrue and target handlevalid.','Displacement core skips realtime/CC arrival clamp and normalizes retained58 to the supplied capped effective delta at speed30000. It may pass the stored direction length; travel19c cap is an upstream separate stage.','This displacement does not request the realtime completion setter. Original poststep travel-clock completion and physical/Leave providers remain separate.'],'limits':['Caller must supply actual entered state, preserved flat direction58/CC, positive source speed and original capped effective event delta.','No current native actor movement or whole MoveActor Update is executed; no live hooks/writes/calls.']}
out=ROOT/'public/reference/native-combat/arthur-move12-locked-step.json';out.write_text(json.dumps(proof,indent=2)+'\n')
(ROOT/'src/native-arthur-move12-locked-step-profile.ts').write_text('export const NATIVE_ARTHUR_LOCKED_STEP_SOURCE='+json.dumps({'url':'/reference/native-combat/arthur-move12-locked-step.json','sha256':sha(out.read_bytes())},separators=(',',':'))+' as const;\n')
print(json.dumps({'fixtures':len(fixtures),'sha256':sha(out.read_bytes())}))
