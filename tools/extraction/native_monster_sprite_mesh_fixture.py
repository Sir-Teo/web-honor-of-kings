"""Offline original IL2CPP Sprite3D mesh bodies, prepared arrays/dimensions and false hotfix probes."""
import struct
import hashlib
from pathlib import Path
from elftools.elf.elffile import ELFFile
from unicorn import Uc,UC_ARCH_ARM64,UC_MODE_ARM,UC_HOOK_CODE,UcError
from unicorn.arm64_const import *
LIB=Path('/Users/teodev/Developer/hok-reference/recovered/libil2cpp-valid.so')
with LIB.open('rb') as file:
 elf=ELFFile(file)
 segments=[dict(s.header) for s in elf.iter_segments() if s['p_type']=='PT_LOAD']
 reloc={r['r_offset']:r['r_addend'] for r in elf.get_section_by_name('.rela.dyn').iter_relocations()}
blob=LIB.read_bytes()
assert hashlib.sha256(blob).hexdigest()=='b862fcfcd3732eba0bb6e7a7f442d8a175b80524bcccf1193906d13abc6daa86'
def data(a,n):
 s=next(s for s in segments if s['p_vaddr']<=a<a+n<=s['p_vaddr']+s['p_filesz'])
 return blob[s['p_offset']+a-s['p_vaddr']:s['p_offset']+a-s['p_vaddr']+n]
RANGES=[(0x50b1e54,0x1bdc),(0x50b3a30,0xa1c),(0x50b444c,0x1518),(0x50b5c1c,0x2554),
 (0x50bbdfc,0x1e4),(0x50feeb0,0x17c),(0x50ac398,0x1c4),(0xc30c6f0,0x24),(0x50bc168,0x290),(0x4602de0,0x30)]
class Fixture:
 def __init__(self):
  self.u=Uc(UC_ARCH_ARM64,UC_MODE_ARM);self.pages=set();self.next=0x100100;self.stubs={};self.uploads=[]
  self.map(0x100000,0x10000);self.map(0x200000,0x100000)
  self.u.mem_write(0x100000,bytes.fromhex('c0035fd6'))
  for a,n in RANGES:self.map(a,n);self.u.mem_write(a,data(a,n))
  self.map(0x15cc000,4096);self.u.mem_write(0x15cc000,data(0x15cc000,4096))
  self.map(0xf703000,4096);self.u.mem_write(0xf703000,bytes([1])*4096)
  self.map(0xf23e000,4096)
  for slot in [0xe980dd8,0xe980e10,0xe981f08,0xe981f18,0xe981f78,0xe981fd8,0xe980b08,0xe980b10,0xec5e928,0xe980e20,0xe980dc8,0xe947510]:self.map(slot,8);self.q(slot,reloc[slot])
  for slot in [0xed5bb40,0xf1b2df8,0xf1a58d8]:self.map(slot,8);self.q(slot,0x204000)
  self.w(0x2040e0,1);self.q(0x2040b8,0x205000)
  for offset,a,size in [(8,0x210000,12),(16,0x220000,8),(24,0x230000,16),(32,0x240000,4),(48,0x250000,16),(56,0x260000,4)]:self.q(0x205000+offset,a);self.w(a+16,200)
  self.w(0x260010,6)
  for i,value in enumerate([0,1,2,3,2,1]):self.w(0x260018+i*4,value)
  for slot,name in {0xea763c8:'false',0xe980e18:'ready',0xec2fb78:'clear',0xe981c50:'pixel-scale',
    0xe9fc6d0:'array',0xe9fc6c8:'array',0xe9fc6a8:'array',0xe9fc6b0:'array',
    0xec2f700:'positions',0xec2f718:'uvs',0xec2f710:'colors',0xec2f720:'triangles',0xecb2658:'copy-template'}.items():self.stub(slot,name)
  self.u.hook_add(UC_HOOK_CODE,self.hook)
 def map(self,a,n):
  for p in range(a&~4095,(a+n+4095)&~4095,4096):
   if p not in self.pages:self.u.mem_map(p,4096);self.pages.add(p)
 def q(self,a,n):self.u.mem_write(a,struct.pack('<Q',n))
 def w(self,a,n):self.u.mem_write(a,struct.pack('<I',n&0xffffffff))
 def fl(self,a,n):self.u.mem_write(a,struct.pack('<f',n))
 def rq(self,a):return struct.unpack('<Q',self.u.mem_read(a,8))[0]
 def rw(self,a):return struct.unpack('<I',self.u.mem_read(a,4))[0]
 def stub(self,slot,name):
  a=self.next;self.next+=16;self.u.mem_write(a,bytes.fromhex('c0035fd6'));self.map(slot,8);self.q(slot,a);self.stubs[a]=name
 def hook(self,u,pc,size,_):
  name=self.stubs.get(pc)
  if name=='false':u.reg_write(UC_ARM64_REG_W0,0)
  elif name=='ready':u.reg_write(UC_ARM64_REG_W0,1)
  elif name=='pixel-scale':u.reg_write(UC_ARM64_REG_S0,struct.unpack('<I',struct.pack('<f',self.pixelScale))[0])
  elif name in ['positions','uvs','colors','triangles']:
   self.uploads.append(dict(kind=name,count=u.reg_read(UC_ARM64_REG_W2)))
  elif name=='array':
   count=u.reg_read(UC_ARM64_REG_W1);assert count<=200
  elif name=='copy-template':
   src=u.reg_read(UC_ARM64_REG_X0);dest=u.reg_read(UC_ARM64_REG_X1);index=u.reg_read(UC_ARM64_REG_W2)
   self.u.mem_write(dest+24+index*4,bytes(self.u.mem_read(src+24,self.rw(src+16)*4)))
 def run(self,entry):
  self.u.reg_write(UC_ARM64_REG_SP,0x2fff00);self.u.reg_write(UC_ARM64_REG_X0,0x200000);self.u.reg_write(UC_ARM64_REG_LR,0x100000)
  try:
   self.u.emu_start(entry,0x100000,count=100000)
   assert self.u.reg_read(UC_ARM64_REG_PC)==0x100000,'Original body did not return'
  except UcError:print('Failed PC',hex(self.u.reg_read(UC_ARM64_REG_PC)));raise

def mesh(kind='sliced',width=183,height=44,textureWidth=22,textureHeight=38,mirror=1,
         top=10,bottom=20,left=10,right=10,fill=1,reverse=False,rotation=False,
         alignHorizontal=1,alignVertical=2,pixelScale=100/1080,
         uv=(0,1,1,1,0,0,1,0),color=(1,1,1,1)):
 f=Fixture();f.pixelScale=pixelScale;actor,info=0x200000,0x201000
 f.q(actor+0x28,0x202000);f.q(actor+0x38,0x203000);f.q(actor+0x130,info)
 # Prepared dimensions are already converted to world using caller-supplied source scale.
 f.fl(actor+0xa4,width*struct.unpack('<f',struct.pack('<f',pixelScale))[0]);f.fl(actor+0xa8,height*struct.unpack('<f',struct.pack('<f',pixelScale))[0])
 f.w(actor+0xac,alignVertical);f.w(actor+0xb0,alignHorizontal);f.w(actor+0xb8,mirror)
 for a,v in [(0xbc,top),(0xc0,bottom),(0xc4,left),(0xc8,right)]:f.w(actor+a,v)
 f.fl(actor+0xd0,fill);f.u.mem_write(actor+0xd4,bytes([int(reverse)]))
 for i,v in enumerate(color):f.fl(actor+0x120+i*4,v)
 for i,v in enumerate(uv):f.fl(info+8+i*4,v)
 f.u.mem_write(info+0x28,bytes([int(rotation)]));f.w(info+0x40,textureWidth);f.w(info+0x44,textureHeight)
 f.run(dict(sliced=0x50b3a30,simple=0x50b1e54,fill=0x50b5c1c)[kind])
 output={}
 for name,offset,n,code in [('positions',8,3,'f'),('uvs',16,2,'f'),('colors',24,4,'f'),('triangles',32,1,'I')]:
  count=next((x['count'] for x in f.uploads if x['kind']==name),0);a=f.rq(0x205000+offset)
  rows=[list(struct.unpack('<'+code*n,f.u.mem_read(a+24+i*4*n,4*n))) for i in range(count)]
  output[name]=rows if n>1 else [r[0] for r in rows]
 return dict(input=dict(kind=kind,width=width,height=height,textureWidth=textureWidth,textureHeight=textureHeight,mirror=mirror,top=top,bottom=bottom,left=left,right=right,fill=fill,reverse=reverse,rotation=rotation,alignHorizontal=alignHorizontal,alignVertical=alignVertical,pixelScale=pixelScale,uv=list(uv),color=list(color)),output=output,uploads=f.uploads)
if __name__=='__main__':
 import json
 for kind in ['sliced','simple','fill']:print(json.dumps(mesh(kind=kind)))
