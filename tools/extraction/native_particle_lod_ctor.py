from pathlib import Path
import struct
from elftools.elf.elffile import ELFFile
from unicorn import Uc,UC_ARCH_ARM64,UC_MODE_ARM
from unicorn.arm64_const import *
p=Path('/Users/teodev/Developer/hok-reference/recovered/gamecore-live-executable/libGameCore-live-code.so')
with p.open('rb')as f:seg=[(s['p_vaddr'],s.data())for s in ELFFile(f).iter_segments()if s['p_type']=='PT_LOAD']
def data(a,n):return next(b[a-v:a-v+n]for v,b in seg if v<=a and a+n<=v+len(b))
def run(actorLod,force,useSkin=1):
 u=Uc(UC_ARCH_ARM64,UC_MODE_ARM)
 for a,n in [(0x2363000,0x2000),(0x49b0000,4096),(0x4a53000,4096),(0x10000000,0x10000),(0x20000000,0x10000)]:u.mem_map(a,n)
 u.mem_write(0x2363bec,data(0x2363bec,0x168));u.mem_write(0x23640a8,data(0x23640a8,0x24))
 def put(a,fmt,*xs):u.mem_write(a,struct.pack(fmt,*xs))
 out=0x10000000;actor=out+0x1000;ref=out+0x2000;null=out+0x3000;sp=0x2000f000
 put(ref,'<QI',actor,1);put(actor+0xc,'<I',1);put(actor+0x34,'<I',9);put(actor+0x58,'<I',0);put(actor+0x5c,'<I',1);put(actor+0x50,'<I',142);put(actor+0x64,'<I',1);put(actor+0xa9,'<B',actorLod);put(0x49b0d90,'<Q',out+0x4000);put(out+0x4000,'<Q',null);put(0x4a53170,'<Q',0x23640a8);put(sp,'<I',0);put(sp+8,'<I',0);put(sp+0x10,'<B',force)
 for r,v in [(UC_ARM64_REG_X0,out),(UC_ARM64_REG_X1,123),(UC_ARM64_REG_X2,456),(UC_ARM64_REG_X3,ref),(UC_ARM64_REG_W4,useSkin),(UC_ARM64_REG_W5,1),(UC_ARM64_REG_W6,1),(UC_ARM64_REG_W7,0),(UC_ARM64_REG_SP,sp),(UC_ARM64_REG_LR,0x30000000)]:u.reg_write(r,v)
 
 u.emu_start(0x2363bec,0x30000000,count=1000);b=bytes(u.mem_read(out,0x38));return {'actorForceParticleLod':actorLod,'templateForceLod3':bool(force),'useSkin':bool(useSkin),'kind':b[0x30],'forceParticleLod':b[0x32],'paramMasks':struct.unpack_from('<I',b,0x2c)[0],'bytesHex':b.hex()}
if __name__=='__main__':
 import json;print(json.dumps([run(a,f,s)for a,f,s in [(0,0,1),(0,1,1),(2,0,1),(0,0,0)]],indent=2))
