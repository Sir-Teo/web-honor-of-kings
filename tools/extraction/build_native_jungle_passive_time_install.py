"""Whole original time-event/base initialization with a prepared physical row."""
import json,struct
from unicorn import *
from unicorn.arm64_const import *
from elftools.elf.elffile import ELFFile
from build_native_hou_yi_s2_slow import ROOT,REF,data,sha

wanted={0x4ae3e18,0x4ae3df8,0x4ae4d38,0x4767428}
with (REF/'recovered/libGameCore-valid.so').open('rb') as f:
 e=ELFFile(f);rels={a:c for a,b,c in struct.iter_unpack('<QQq',e.get_section_by_name('.rela.dyn').data())if a in wanted}
assert rels[0x4ae3e18]==0x2f37cb4 and rels[0x4ae3df8]==0x2f37c58 and rels[0x4767428]==0x2f37c98
ranges=[(0x2f4553c,0x64),(0x2f37cb4,0x2ac),(0x2f37c58,0x4c)]
def fixture(params):
 u=Uc(UC_ARCH_ARM64,UC_MODE_ARM);pages=set()
 def mapping(a,n):
  for p in range(a&~4095,(a+n+4095)&~4095,4096):
   if p not in pages:u.mem_map(p,4096);pages.add(p)
 for a,n in ranges:mapping(a,n);u.mem_write(a,data(a,n))
 for a in [0x4ae3000,0x4ae4000,0x4767000,0x100000,0x200000,0x201000,0x202000,0x203000,0x204000,0x300000]:mapping(a,4096)
 Q=lambda a,v:u.mem_write(a,struct.pack('<Q',v))
 W=lambda a,v:u.mem_write(a,struct.pack('<I',v&0xffffffff))
 Q(0x4ae3e18,0x2f37cb4);Q(0x4ae3df8,0x2f37c58);Q(0x4ae4d38,0x100010)
 Q(0x200000,0x47673b0);Q(0x4767428,0x2f37c98)
 Q(0x202000,0x203000);W(0x202008,7);W(0x20300c,7);W(0x203008,1)
 Q(0x2030a8,0x204000)
 for i,p in enumerate(params):W(0x20402c+i*4,p)
 u.mem_write(0x100010,bytes.fromhex('c0035fd6'));calls=[]
 def hook(c,a,n,_):
  if a==0x100010:calls.append('derived-post-init');c.emu_stop()
 u.hook_add(UC_HOOK_CODE,hook)
 for r,v in[(UC_ARM64_REG_X0,0x200000),(UC_ARM64_REG_X1,0x201000),(UC_ARM64_REG_X2,0x202000),(UC_ARM64_REG_SP,0x300ff0),(UC_ARM64_REG_LR,0x100000)]:u.reg_write(r,v)
 u.emu_start(0x2f4553c,0x100000,count=2000)
 I=lambda a:struct.unpack('<i',u.mem_read(a,4))[0]
 return dict(rowParameters=params,baseParameters=[I(0x200018+i*4)for i in range(7)],delayC0=I(0x2000c0),maxCountC4=I(0x2000c4),dependencyC8=I(0x2000c8),countCC=I(0x2000cc),elapsedD0=I(0x2000d0),calls=calls)
fixtures=[fixture(p) for p in [[0,1,0,0,0,0,0],[66,0,3,4,5,6,7],[100,-1,0,0,0,0,0],[0,2,0,17,0,0,0]]]
for f in fixtures:
 assert f['baseParameters']==f['rowParameters'] and f['calls']==['derived-post-init']
 assert f['delayC0']==f['rowParameters'][0] and f['maxCountC4']==(f['rowParameters'][1]if f['rowParameters'][1]>0 else 2147483647)
 assert f['dependencyC8']==f['rowParameters'][3] and f['countCC']==0 and f['elapsedD0']==0
out=dict(schemaVersion=1,authority='Original whole PassiveTimeEvent/base initialization; physical row pointer and callbacks prepared, no native table registration/runtime instance claim.',source=[dict(rva=hex(a),length=n,bytesHex=data(a,n).hex(),sha256=sha(data(a,n)))for a,n in ranges],bindings={hex(a):hex(v)for a,v in rels.items()},fixtures=fixtures,limits=['Prepared initialized zero-condition event, null sourceActor handle, valid owning event-context handle. No target function calls.','Actual native passive table126 loader/row installation remains unclosed. Physical row offsets2c..44 are not by themselves proof of named table identity.','Original base init sets row38 from actual supplied context+a8, invokes virtual78; current derived vtable routes through real trampoline to parameter copy before TimeEvent C0/C4/C8 installation.','DependencyC8 is row parameter4, not parameter3. Ordinary50028 all these optional fieldszero.','Tail post-init endpoint recorded without claiming actual registration/timing/action installation; no scheduler promotion.'])
p=ROOT/'public/reference/native-entities/jungle-passive-time-install.json';p.write_text(json.dumps(out,indent=2)+'\n');print(sha(p.read_bytes()))
