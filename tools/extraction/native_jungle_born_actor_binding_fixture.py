"""Host-only original Action actor append/copies, packed growth and actor getter."""
import struct
from pathlib import Path
from elftools.elf.elffile import ELFFile
from unicorn import *
from unicorn.arm64_const import *
CODE=Path('/Users/teodev/Developer/hok-reference/recovered/gamecore-live-executable/libGameCore-live-code.so')
RANGES=[(0x2d28c8c,0x60),(0x2b59b4c,0x210),(0x2c7c4b8,0x48),(0x40cb6d0,0xc),(0x40cbb50,0x180),(0x2d2d5b0,0x48),(0x2d272a8,0x68)]
def source(a,n):
 with CODE.open('rb')as f:
  segs=[dict(s.header)for s in ELFFile(f).iter_segments()if s['p_type']=='PT_LOAD'];s=next(s for s in segs if s['p_vaddr']<=a<a+n<=s['p_vaddr']+s['p_filesz']);f.seek(s['p_offset']+a-s['p_vaddr']);return f.read(n)
def fixture(duplicate=False,unity0_valid=True,root0_valid=True,heap_capacity=False):
 u=Uc(UC_ARCH_ARM64,UC_MODE_ARM);pages=set()
 def M(a,n=4096):
  for p in range(a&~4095,(a+n+4095)&~4095,4096):
   if p not in pages:u.mem_map(p,4096);pages.add(p)
 for a,n in RANGES:M(a,n);u.mem_write(a,source(a,n))
 M(0x100000);M(0x200000,0x40000);M(0x300000,0x10000);M(0x4546910)
 Q=lambda a,v:u.mem_write(a,struct.pack('<Q',v));W=lambda a,v:u.mem_write(a,struct.pack('<I',v&0xffffffff));I=lambda a:struct.unpack('<I',u.mem_read(a,4))[0];X=lambda a:struct.unpack('<Q',u.mem_read(a,8))[0]
 def cell(a,v):M(a);Q(a,v)
 alloc=0x100010;memcpy=0x4546910
 for a in [alloc,memcpy]:u.mem_write(a,bytes.fromhex('c0035fd6'))
 for a,v in [(0x4abab08,0x2b59b4c),(0x4a1ecb0,0x2c7c4b8),(0x4bd9f18,0x40cb6d0),(0x4bd9fa8,0x40cbb50),(0x4a03880,0x2d2d5b0),(0x4b6be20,alloc),(0x4ad0940,0x216000)]:cell(a,v)
 action=0x200000;unity=[0x202000,0x202000 if duplicate else 0x203000];roots=[0x204000,0x204000 if duplicate else 0x205000];inputs=[0x206000,0x207000]
 def handle(a,p,g):Q(a,p);W(a+8,g);Q(a+16,0x7000000000000000)
 for p in set(unity+roots):W(p+8,100);W(p+12,7)
 for i in range(2):handle(inputs[i],unity[i],7);handle(unity[i]+0x38,roots[i],7)
 if not unity0_valid:W(inputs[0]+8,6)
 if not root0_valid:W(unity[0]+0x40,6)
 Q(action+0x150,0x210000);W(action+0x168,2);W(action+0x16c,0)
 if heap_capacity:W(action+0x170,0x40020000);Q(action+0x174,0x220000)
 else:W(action+0x170,0x8000)
 calls=[]
 def hook(c,a,n,_):
  if a==alloc:
   out=c.reg_read(UC_ARM64_REG_X8);sizep=c.reg_read(UC_ARM64_REG_X0);calls.append(dict(allocationBytes=I(sizep)));handle(out,0x220000,0)
  elif a==memcpy:
   dst=c.reg_read(UC_ARM64_REG_X0);src=c.reg_read(UC_ARM64_REG_X1);n=c.reg_read(UC_ARM64_REG_X2);u.mem_write(dst,bytes(u.mem_read(src,n)));calls.append(dict(prefixCopyBytes=n))
 u.hook_add(UC_HOOK_CODE,hook)
 def run(pc,x0,x1):
  for r,v in [(UC_ARM64_REG_X0,x0),(UC_ARM64_REG_X1,x1),(UC_ARM64_REG_SP,0x30fff0),(UC_ARM64_REG_LR,0x100000)]:u.reg_write(r,v)
  u.emu_start(pc,0x100000,count=5000)
 for p in inputs:run(0x2d28c8c,action,p)
 bound=[]
 for i in [0,1,2]:run(0x2d272a8,action,i);p=u.reg_read(UC_ARM64_REG_X0);bound.append(X(p))
 return dict(duplicateUnityObject=duplicate,unity0Valid=unity0_valid,nestedRoot0Valid=root0_valid,preparedHeapCapacity=heap_capacity,unityCount=I(action+0x16c),rootCount=I(action+0x170)&0x7fff,unityPointers=[X(0x210000+i*24)for i in range(2)],rootGetters=bound,sourceRootPointers=roots,packedRootVector=hex(I(action+0x170)),allocationsAndCopies=calls)
if __name__=='__main__':
 import json
 print(json.dumps([fixture(),fixture(duplicate=True),fixture(unity0_valid=False),fixture(root0_valid=False),fixture(duplicate=True,heap_capacity=True)],indent=2))
