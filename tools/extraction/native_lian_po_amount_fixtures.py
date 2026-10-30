"""Host-only original ARM64 fixtures with explicitly supplied external property getters."""
from pathlib import Path
import sys,struct,json
sys.path.insert(0,'/Users/teodev/Developer/hok-reference/recovered')
from angela_death_static import read,e
from unicorn import *
from unicorn.arm64_const import *
rel={r['r_offset']:r['r_addend']for s in e.iter_sections()if s.name=='.rela.dyn'for r in s.iter_relocations()}
def fixture(kind,total,base,packed,layer=1):
 u=Uc(UC_ARCH_ARM64,UC_MODE_ARM);pages=set()
 def mapped(a,n):
  for p in range(a&~4095,(a+n+4095)&~4095,4096):
   if p not in pages:u.mem_map(p,4096);pages.add(p)
 def code(a,n):mapped(a,n);u.mem_write(a,read(a,n))
 for a,n in[(0x2fead44,0x6b0),(0x413b514,0x33c),(0x2fcf8c4,0x150)]:code(a,n)
 for a in[0x4a4e9c8,0x4aebb58,0x4ac4b48,0x4ac4b38,0x4a4cb98,0x4a4cba8,0x49b0d98]:mapped(a,8)
 mapped(0x100000,0x1000);mapped(0x200000,0x10000);mapped(0x300000,0x10000)
 Q=lambda a,v:u.mem_write(a,struct.pack('<Q',v));W=lambda a,v:u.mem_write(a,struct.pack('<I',v&0xffffffff));ret=0x100000
 stubs={0x100010:'log',0x100020:'total',0x100030:'base',0x100040:'form0',0x100050:'form1',0x100060:'release'}
 for a in[ret,*stubs]:u.mem_write(a,bytes.fromhex('c0035fd6'))
 for a,d in[(0x4a4e9c8,0x100010),(0x4aebb58,0x2fcf8c4),(0x4ac4b48,0x100020),(0x4ac4b38,0x100030),(0x4a4cb98,0x100040),(0x4a4cba8,0x100050)]:Q(a,d)
 # Supplied no-op reference release avoids an unrelated allocator.
 mapped(0x2d2d5f8,4);u.mem_write(0x2d2d5f8,bytes.fromhex('c0035fd6'))
 Q(0x49b0d98,0x208000);ctx=0x200000;src=0x201000;dst=0x202000;sp=0x203000;dp=0x204000;buff=0x205000;array=0x206000;listp=0x207000
 for a,p,g in[(src,sp,3),(dst,dp,7)]:W(a+0xc,g);W(a+8,2);Q(a+0x188,p);W(a+0x190,11);W(p+0xc,11);Q(p+0x10,a);W(p+0x18,g);Q(p+0x1f8,p+0x800);Q(p+0x210,p+0x900)
 Q(ctx,src);W(ctx+8,3);Q(ctx+0x18,src);W(ctx+0x20,3);Q(ctx+0x40,src);W(ctx+0x48,3);Q(ctx+0x58,dst);W(ctx+0x60,7);Q(ctx+0x168,buff);W(ctx+0x170,13);W(buff+0xc,13);W(buff+0x70,layer);W(ctx+0x224,layer)
 W(ctx+0x160,12);W(ctx+0x164,packed);W(array,packed);Q(listp,array);Q(listp+8,1)
 capture=Path('/Users/teodev/Developer/hok-reference/recovered/current-tutorial/lian-po-amount-methods-1028-b/schemas.json');j=json.loads(capture.read_text());table=bytes.fromhex(j['tables']['positive-packed-jump']['hex']);mapped(0x10f9e3a,len(table));u.mem_write(0x10f9e3a,table)
 calls=[]
 def hook(uc,a,n,_):
  if a in stubs:
   name=stubs[a];x=uc.reg_read(UC_ARM64_REG_X0)
   if name in['total','base']:calls.append({'getter':name,'pointer':hex(x),'value':total if name=='total'else base})
   uc.reg_write(UC_ARM64_REG_W0,(total if name=='total'else base if name=='base'else 0)&0xffffffff)
 u.hook_add(UC_HOOK_CODE,hook);u.reg_write(UC_ARM64_REG_SP,0x30fff0);u.reg_write(UC_ARM64_REG_X0,ctx);u.reg_write(UC_ARM64_REG_X1,ctx);u.reg_write(UC_ARM64_REG_W2,0);u.reg_write(UC_ARM64_REG_X3,listp);u.reg_write(UC_ARM64_REG_LR,ret)
 u.emu_start(0x2fead44 if kind=='hurt'else 0x413b514,ret,count=2000)
 return struct.unpack('<i',struct.pack('<I',u.reg_read(UC_ARM64_REG_W0)))[0],calls
def growth_fixture(mode,origin,levels,flag=0):
 u=Uc(UC_ARCH_ARM64,UC_MODE_ARM);pages=set()
 def mp(a,n):
  for p in range(a&~4095,(a+n+4095)&~4095,4096):
   if p not in pages:u.mem_map(p,4096);pages.add(p)
 def code(a,n):mp(a,n);u.mem_write(a,read(a,n))
 for a,n in[(0x2eac7e0,0x334),(0x368638c,0x70)]:code(a,n)
 for a,n in[(0x100000,0x1000),(0x200000,0x10000),(0x300000,0x10000),(0x49b0000,0x1000),(0x4b35000,0x1000)]:mp(a,n)
 Q=lambda a,v:u.mem_write(a,struct.pack('<Q',v));W=lambda a,v:u.mem_write(a,struct.pack('<I',v&0xffffffff));ret=0x100000
 for a in[ret,0x2c470f0,0x2d2d5f8]:mp(a,4);u.mem_write(a,bytes.fromhex('c0035fd6'))
 Q(0x4b35b08,0x368638c);Q(0x49b0400,0x20f000);Q(0x20f000,0x20f100)
 ctx=0x200000;actor=0x201000;comp=0x202000;execp=0x203000;stack=0x30ff00
 Q(ctx+0x30,execp);W(execp+0xc8,origin);Q(actor+0x170,comp);W(actor+0x178,5);W(comp+0xc,5);W(actor+0xc,7);W(actor+8,100)
 for idx,level in enumerate(levels):
  slot=0x204000+idx*0x200;Q(comp+0xc0+idx*24,slot);W(comp+0xc8+idx*24,11);W(slot+0xc,11);W(slot+8,100);W(slot+0x10,level);u.mem_write(slot+0x36,bytes([flag]));u.mem_write(slot+0xa4,b'\0')
 Q(stack+0x18,actor);W(stack+0x20,7);Q(stack+0x30,ret)
 table=bytes.fromhex(json.loads(Path('/Users/teodev/Developer/hok-reference/recovered/current-tutorial/lian-po-growth-switch-1028-a/schemas.json').read_text())['tables']['growth-mode-jump']['hex']);mp(0x10f9bc5,len(table));u.mem_write(0x10f9bc5,table)
 u.reg_write(UC_ARM64_REG_SP,stack);u.reg_write(UC_ARM64_REG_X19,ctx);u.reg_write(UC_ARM64_REG_X22,ctx+0x30);u.reg_write(UC_ARM64_REG_W21,mode);u.reg_write(UC_ARM64_REG_LR,ret);u.emu_start(0x2eac7e0,ret,count=1000)
 return u.reg_read(UC_ARM64_REG_W0)
