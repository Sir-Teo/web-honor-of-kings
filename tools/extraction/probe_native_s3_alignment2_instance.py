"""Host-only Unity mode4/alignment2/zero-angle source fixtures; no target operations."""
from pathlib import Path
import struct
from elftools.elf.elffile import ELFFile
from unicorn import Uc,UC_ARCH_ARM64,UC_MODE_ARM
from unicorn.arm64_const import *
p=Path('/Users/teodev/Developer/hok-reference/recovered/libunity-valid.so');raw=p.read_bytes()
with p.open('rb')as f:segments=[dict(s.header)for s in ELFFile(f).iter_segments()if s['p_type']=='PT_LOAD']
def data(a,n):
 s=next(s for s in segments if s['p_vaddr']<=a and a+n<=s['p_vaddr']+s['p_filesz']);o=s['p_offset']+a-s['p_vaddr'];return raw[o:o+n]
def fixture(inputs):
 u=Uc(UC_ARCH_ARM64,UC_MODE_ARM)
 for s in segments:
  a=s['p_vaddr']&~4095;n=((s['p_vaddr']+s['p_memsz']+4095)&~4095)-a;u.mem_map(a,n);u.mem_write(s['p_vaddr'],raw[s['p_offset']:s['p_offset']+s['p_filesz']])
 base=0x40000000;u.mem_map(base,0x20000)
 def put(a,fmt,*v):u.mem_write(a,struct.pack(fmt,*v))
 rd=base;local=base+0x1000;cache=base+0x2000;scale=base+0x2100;store=base+0x3000;sizes=base+0x4000;pivot=base+0x5000;flip=base+0x5100;out=base+0x6000;normal=base+0x6100;sp=base+0x1e000
 put(rd+0xd0,'<4f',*inputs['cachedWorldQuaternion7c']);put(rd+0x148,'<I',0)
 for r,v in[(UC_ARM64_REG_X17,rd),(UC_ARM64_REG_X19,local),(UC_ARM64_REG_FPCR,0)]:u.reg_write(r,v)
 u.emu_start(0x1a87444,0x1a87500,count=1000)
 put(cache,'<16f',*inputs['cachedMatrix3c']);put(scale,'<4f',*inputs['cachedParticleScale154'],0)
 channels={8:inputs['particlePosition'][0],0x28:inputs['particlePosition'][1],0x48:inputs['particlePosition'][2],0x188:inputs['particleAxis'][0],0x1a8:inputs['particleAxis'][1],0x1c8:inputs['particleAxis'][2],0x228:0,0x388:0,0x3c8:inputs['rawParticleGuard3c8']}
 for i,(off,value)in enumerate(channels.items()):
  a=base+0x8000+i*0x100;put(store+off,'<Q',a);put(a,'<f',value)
 sz=base+0xa000;put(sz,'<f',inputs['particleSize']);put(sizes,'<9Q',sz,0,0,0,sz,0,0,0,sz);put(sp,'<3Q',store,0,sizes)
 for r,v in[(UC_ARM64_REG_X0,out),(UC_ARM64_REG_X1,normal),(UC_ARM64_REG_X2,pivot),(UC_ARM64_REG_X3,flip),(UC_ARM64_REG_X4,0),(UC_ARM64_REG_X5,local+0x80),(UC_ARM64_REG_X6,cache),(UC_ARM64_REG_X7,scale),(UC_ARM64_REG_SP,sp),(UC_ARM64_REG_LR,base+0x1f000),(UC_ARM64_REG_Q0,0)]:u.reg_write(r,v)
 u.emu_start(0x1a96434,base+0x1f000,count=10000)
 return{'inputs':inputs,'alignmentBasis':list(struct.unpack('<12f',u.mem_read(local+0x80,48))),'matrix':list(struct.unpack('<16f',u.mem_read(out,64))),'normalBasis':list(struct.unpack('<12f',u.mem_read(normal,48))),'authority':'Host-only Unicorn executes retained ARM64 code with FPCR0 and explicit synthetic prepared inputs; not a live particle.'}
