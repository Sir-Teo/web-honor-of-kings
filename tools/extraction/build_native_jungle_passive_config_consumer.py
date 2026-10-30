"""Original Skill78 five-field passive consumer; offline ARM64, no target calls."""
import json,struct
from pathlib import Path
from build_native_hou_yi_s2_slow import ROOT,REF,data,sha
from native_source_thunk import source_relocations
from unicorn import Uc,UC_ARCH_ARM64,UC_MODE_ARM,UC_HOOK_CODE
from unicorn.arm64_const import *
RANGES=[(0x3683f8c,0x2c),(0x2f83520,0xc8),(0x2f834fc,0x24)]
SLOTS={a:source_relocations()[a][1]for a in [0x4ae82f0,0x4ae82e0,0x4ae1bc8]}
assert SLOTS=={0x4ae82f0:0x2f83520,0x4ae82e0:0x2f834fc,0x4ae1bc8:0x2f23b78}
def fixture(ids,actorId=71):
 u=Uc(UC_ARCH_ARM64,UC_MODE_ARM);pages=set()
 def M(a,n=4096):
  for p in range(a&~4095,(a+n+4095)&~4095,4096):
   if p not in pages:u.mem_map(p,4096);pages.add(p)
 for a,n in RANGES[1:]:M(a,n);u.mem_write(a,data(a,n))
 for a in [0x4a4e000,0x4ae8000,0x4ae1000,0x100000,0x200000,0x201000,0x202000,0x203000,0x204000,0x205000,0x300000]:M(a)
 Q=lambda a,v:u.mem_write(a,struct.pack('<Q',v));W=lambda a,v:u.mem_write(a,struct.pack('<I',v&0xffffffff))
 Q(0x4a4e9c8,0x100010);Q(0x4ae82e0,0x2f834fc);Q(0x4ae1bc8,0x100020)
 Q(0x200010,0x201000);Q(0x204000,0x201000);Q(0x2010c8,0x202000);Q(0x201170,0x203000);Q(0x2033d8,0x205000);W(0x201034,actorId)
 for i,v in enumerate(ids):W(0x2020a4+i*4,v)
 for a in [0x100010,0x100020]:u.mem_write(a,bytes.fromhex('c0035fd6'))
 calls=[]
 def hook(c,a,n,_):
  if a==0x100020:
   ws=[c.reg_read(r)for r in [UC_ARM64_REG_W1,UC_ARM64_REG_W2,UC_ARM64_REG_W3,UC_ARM64_REG_W4]]
   calls.append(dict(holder=c.reg_read(UC_ARM64_REG_X0),id=ws[0]if ws[0]<0x80000000 else ws[0]-0x100000000,argument2=ws[1],argument3=ws[2],argument4=ws[3]))
 u.hook_add(UC_HOOK_CODE,hook)
 for r,v in [(UC_ARM64_REG_X0,0x200000),(UC_ARM64_REG_X1,0x204000),(UC_ARM64_REG_SP,0x300ff0),(UC_ARM64_REG_LR,0x100000)]:u.reg_write(r,v)
 u.emu_start(0x2f83520,0x100000,count=1000)
 return dict(fieldsA4ThroughB4=ids,actorId=actorId,requests=calls)
fixtures=[fixture(x)for x in [[0]*5,[50028,0,0,0,0],[50028,0,-7,50028,9],[0,1,2,3,4]]]
for f in fixtures:assert [q['id']for q in f['requests']]==[v for v in f['fieldsA4ThroughB4']if v!=0]
folder=REF/'recovered/arthur-solo/current-skill-component-slots-1029-eu'
p=dict(schemaVersion=1,authority='Original bounded ARM64 Skill78 passive-configuration consumer and selected current shared Skill78 method identity; no actual monster installation claim.',sourceSlots=[dict(rva=hex(a),originalTargetRva=hex(b))for a,b in SLOTS.items()],code=[dict(rva=hex(a),length=n,sha256=sha(data(a,n)),bytesHex=data(a,n).hex())for a,n in RANGES],currentSharedMethodReceipt=dict(folder=str(folder),summarySha256=sha((folder/'summary.json').read_bytes()),scope='Hero169 selected Skill78 only; not a monster or execution observation.'),fixtures=fixtures,contract=dict(order=['A4','A8','AC','B0','B4'],skip='Exactly signed zero; duplicate and negative fields are forwarded.',destination='ActorRoot170→SkillComponent3d8 PassiveHolder',arguments=dict(argument2=3,argument3='ActorRoot34 unsigned global actor ID',argument4=16),caller='Skill3683eb0 first initializes registered children through base2fad2e8, then source3683fa4 calls this consumer after separate4ae8300 callback.'),limits=['ActorRootC8 selected monster configuration A4..B4 producer is not joined to packaged monster passive IDs here.','Caller supplied valid owner/config/Skill/holder; this source wrapper does not add generation validation.','No intervening observer/config/owner mutation admitted by pure helper. Original consumer reloads actor config after every nonzero call.','2f23b78 endpoint records requests only; remap, row lookup, context/event creation, activation and AGE execution remain separate.','The first preceding4ae8300 callback can affect state and must be completed before taking prepared inputs.'])
out=ROOT/'public/reference/native-entities/jungle-passive-config-consumer.json';out.write_text(json.dumps(p,indent=2)+'\n');d=sha(out.read_bytes());print(d)
(ROOT/'src/native-jungle-passive-config-consumer-profile.ts').write_text('export const NATIVE_JUNGLE_PASSIVE_CONFIG_CONSUMER_SOURCE = '+json.dumps(dict(url='/reference/native-entities/jungle-passive-config-consumer.json',sha256=d))+' as const;\n')
