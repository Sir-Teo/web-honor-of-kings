"""Whole style0 selection + whole nonrandom pose accessor. Passive table bytes admitted separately."""
import struct
from unicorn import *
from unicorn.arm64_const import *
from build_native_hou_yi_s2_slow import data,REF
D=REF/'recovered/arthur-solo/jungle-spawn-style-table-1029-dm'
def selection(children,randomCount,spawnIndex):
 u=Uc(UC_ARCH_ARM64,UC_MODE_ARM)
 for p in[0x36b3000,0x10fa000,0x4a4e000,0x4b30000,0x4b38000,0x4b83000,0x100000]:u.mem_map(p,4096)
 u.mem_map(0x200000,0x20000);u.mem_map(0x300000,0x10000);u.mem_write(0x36b36c4,data(0x36b36c4,0x418));u.mem_write(0x10fa994,(D/'spawn-style-table10fa994.bin').read_bytes())
 Q=lambda a,v:u.mem_write(a,struct.pack('<Q',v));W=lambda a,v:u.mem_write(a,struct.pack('<I',v&0xffffffff))
 root=0x200000;points=[root,*[root+0x1000*(i+1)for i in range(children)]];vectors={};calls=[]
 for i,P in enumerate(points):
  Q(P+0x80,0x210000+i*0x100);W(P+0x188,randomCount);W(P+0xc,7)
  if i==0:Q(P+0x38,0x218000);W(P+0x54,children)
  for j,C in enumerate(points[1:]):Q(0x218000+j*24,C);W(0x218008+j*24,7)
 slots={0x4a4e9c0:'debug',0x4a4ea18:'override',0x4b30658:'vector-copy',0x4b30668:'clear',0x4b307d8:'append'};stubs={}
 for i,(slot,name)in enumerate(slots.items()):
  a=0x100010+i*4;Q(slot,a);u.mem_write(a,bytes.fromhex('c0035fd6'));stubs[a]=name
 Q(0x4b382e8,0x36b36c4);Q(0x4b83a58,0x219000);Q(0x219000,0x21a000)
 def hook(c,a,n,_):
  if a==0x36b36c4:calls.append(hex(c.reg_read(UC_ARM64_REG_X0)))
  if a in stubs:
   name=stubs[a];out=c.reg_read(UC_ARM64_REG_X0)
   if name=='clear':vectors[out]=[];W(out+0x1c,0)
   elif name=='append':
    value=struct.unpack('<i',u.mem_read(c.reg_read(UC_ARM64_REG_X1),4))[0];vectors.setdefault(out,[]).append(value);W(out+0x1c,len(vectors[out]));u.mem_write(struct.unpack('<Q',u.mem_read(out,8))[0]+4*(len(vectors[out])-1),struct.pack('<i',value))
 u.hook_add(UC_HOOK_CODE,hook)
 for reg,value in[(UC_ARM64_REG_X0,root),(UC_ARM64_REG_W1,spawnIndex),(UC_ARM64_REG_SP,0x30fff0),(UC_ARM64_REG_LR,0x100000)]:u.reg_write(reg,value)
 u.emu_start(0x36b36c4,0x100000,count=3000)
 return dict(children=children,randomCount=randomCount,spawnIndex=spawnIndex,selected=vectors[root+0x80],recursiveCallOrder=calls,childSelections=[vectors[P+0x80]for P in points[1:]])
def pose(position,forward):
 u=Uc(UC_ARCH_ARM64,UC_MODE_ARM)
 for p in[0x36b4000,0x36b5000,0x100000,0x200000,0x201000,0x202000,0x203000,0x204000,0x300000]:u.mem_map(p,4096)
 u.mem_write(0x36b4f04,data(0x36b4f04,0x374));Q=lambda a,v:u.mem_write(a,struct.pack('<Q',v));V=lambda a,p:u.mem_write(a,struct.pack('<iiiBB',*p,0,1));Q(0x200010,0x201000);Q(0x201018,0x202000);V(0x20201c,position);V(0x202044,forward)
 for reg,value in[(UC_ARM64_REG_X0,0x200000),(UC_ARM64_REG_X1,0x203000),(UC_ARM64_REG_X2,0x204000),(UC_ARM64_REG_SP,0x300ff0),(UC_ARM64_REG_LR,0x100000)]:u.reg_write(reg,value)
 u.emu_start(0x36b4f04,0x100000,count=200)
 return dict(inputPosition=position,inputForward=forward,outputPosition=list(struct.unpack('<iii',u.mem_read(0x203000,12))),outputForward=list(struct.unpack('<iii',u.mem_read(0x204000,12))))
if __name__=='__main__':
 print(selection(2,1,0));print(selection(2,9,8));print(pose([-39190,0,4500],[0,0,1000]))
