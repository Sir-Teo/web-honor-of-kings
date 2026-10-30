"""Host-only original R0 packed StringID hash+cache lookup; no target calls."""
import json,struct
from pathlib import Path
from elftools.elf.elffile import ELFFile
from unicorn import *
from unicorn.arm64_const import *
D=Path('/Users/teodev/Developer/hok-reference/recovered/arthur-solo')
f=open('/Users/teodev/Developer/hok-reference/recovered/gamecore-live-executable/libGameCore-live-code.so','rb');ss=[dict(s.header)for s in ELFFile(f).iter_segments()if s['p_type']=='PT_LOAD']
def data(a,n):
 s=next(s for s in ss if s['p_vaddr']<=a<a+n<=s['p_vaddr']+s['p_filesz']);f.seek(s['p_offset']+a-s['p_vaddr']);return f.read(n)
def fixture(missing=False,stale_resource=False):
 u=Uc(UC_ARCH_ARM64,UC_MODE_ARM);pages=set()
 def M(a,n=4096):
  for p in range(a&~4095,(a+n+4095)&~4095,4096):
   if p not in pages:u.mem_map(p,4096);pages.add(p)
 for a,n in [(0x350462c,0x880),(0x2b502e0,0x160),(0x2346fa4,0x44),(0x2345650,0x14),(0x351fefc,0x90),(0x3520450,4),(0x291064c,0x78),(0x2379fa8,0xb4),(0x237a4c0,0x8c),(0x2379e54,0x48),(0x2346d38,0xb0)]:M(a,n);u.mem_write(a,data(a,n))
 M(0x100000);M(0x200000,0x30000);M(0x300000,0x10000);M(0x500000,0x60000)
 Q=lambda a,v:u.mem_write(a,struct.pack('<Q',v));W=lambda a,v:u.mem_write(a,struct.pack('<I',v&0xffffffff));I=lambda a:struct.unpack('<i',u.mem_read(a,4))[0]
 def cell(a,v):M(a);Q(a,v)
 for a,v in [(0x4a51448,0x2346fa4),(0x4a51408,0x2346d38),(0x4a51288,0x2345650),(0x4a583b8,0x210000),(0x4b25140,0x3520450),(0x4b30038,0x211000),(0x4aa1e90,0x291064c),(0x4a54690,0x2379e54),(0x4aba018,0x2b502e0)]:cell(a,v)
 Q(0x210000,0x351fefc)
 header=json.load(open(D/'current-jag-r0-hash-provider-selected-1029-gf/summary.json'))['mapGroups'];s=header['R0SelectedHashProvider']
 Q(0x211000,0x212000);W(0x21101c,1219)
 for e in s['path']:W(0x212000+e['index']*16,int(e['key'],16))
 Q(0x212000+s['foundIndex']*16+8,0x218000);Q(0x218000,0x219000);Q(0x2190d8,0x2379fa8);Q(0x2190f0,0x237a4c0)
 Q(0x218030,0x500000);u.mem_write(0x218094,b'\0\1');Q(0x500000+327860,0xb02f8052fef7639e)
 # Segmented map typed current shape, relocated pointers only.
 manager=0x21c000;mp=manager+0xa0;query=0x201000;out=0x202000;Q(query,0x01402d00ee4c03c1);Q(query+8,1)
 W(mp+4,2048);W(mp+8,8);W(mp+0xc,256);Q(mp+0x10,0x203000);Q(0x203000+3*24,0x204000)
 W(0x204000+158*4,-1 if missing else 252);W(mp+0x30,8);W(mp+0x34,256);Q(mp+0x38,0x205000);Q(0x205000,0x206000)
 entry=0x206000+252*52;Q(entry,0x01402d00ee4c03c1);Q(entry+8,1);W(entry+0x28,926);W(entry+0x30,251)
 Q(entry+0x10,0x21a000);W(entry+0x18,253);W(0x21a00c,252 if stale_resource else 253);W(0x21a008,struct.unpack_from('<I',(D/'current-jag-r0-resource-template-1029-gs/R0-cacheResource-first16.bin').read_bytes(),8)[0])
 # Entry251 is not visited when direct comparison succeeds.
 visits=[]
 def hook(c,a,n,_):
  if a in [0x237a4c0,0x2379fa8,0x2346d38]:visits.append(a)
  elif a in [0x35047fc,0x3504860]:visits.append(a);c.emu_stop()
 u.hook_add(UC_HOOK_CODE,hook)
 for r,v in [(UC_ARM64_REG_X0,manager),(UC_ARM64_REG_X1,query),(UC_ARM64_REG_W2,1),(UC_ARM64_REG_W3,0),(UC_ARM64_REG_W4,0),(UC_ARM64_REG_X8,out),(UC_ARM64_REG_SP,0x30fff0),(UC_ARM64_REG_LR,0x100000)]:u.reg_write(r,v)
 try:u.emu_start(0x350462c,0x100000,count=25000)
 except UcError:raise
 return dict(missing=missing,staleResource=stale_resource,outHandle=list(struct.unpack('<QI',u.mem_read(out,12))),unsupportedLoaderReached=any(a in visits for a in[0x35047fc,0x3504860]),visits=[hex(x)for x in visits])
if __name__=='__main__':print(json.dumps([fixture(),fixture(True),fixture(stale_resource=True)],indent=2))
