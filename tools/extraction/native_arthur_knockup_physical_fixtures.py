"""Whole original floating component, one original Q32 motion context, flat frame."""
from native_arthur_knockup_fixtures import *
def physical(deltas,initialY=0,groundY=0):
 u=Uc(UC_ARCH_ARM64,UC_MODE_ARM)
 for a,n in[(0x2238000,4096),(0x223b000,8192),(0x386e000,0x3000),(0x4324000,4096),(0x4bef000,4096),(0x4bf8000,4096),(0x4b4f000,4096),(0x4b52000,4096),(0x4a43000,4096),(0x4a4e000,4096),(0x100000,4096),(0x200000,0x10000),(0x300000,0x10000)]:u.mem_map(a,n)
 for a,n in[(0x223b830,0x164),(0x223baf4,0x180),(0x223c1c0,0x48),(0x223c278,0x84),(0x223836c,0x54),(0x4324138,0x220),(0x386efa0,0x8c8),(0x3870064,0x5c),(0x386ffd8,0x8c)]:u.mem_write(a,data(a,n))
 Q=lambda a,v:u.mem_write(a,struct.pack('<Q',v&0xffffffffffffffff));W=lambda a,v:u.mem_write(a,struct.pack('<I',v&0xffffffff));B=lambda a,v:u.mem_write(a,bytes([v]));R=lambda a:struct.unpack('<i',u.mem_read(a,4))[0]
 RET=0x100000;NOP=RET+16;POINT=RET+32;COMMIT=RET+48;NOTIFY=RET+64
 for a in[RET,NOP,POINT,COMMIT,NOTIFY]:u.mem_write(a,bytes.fromhex('c0035fd6'))
 motion=0x200000;mvt=0x201000;zero=0x202000;one=0x203000;C=0x204000;entity=0x205000;owner=0x206000;vt=0x207000;items=0x208000
 Q(motion,mvt);W(motion+0xc,7);Q(motion+0x18,1);Q(motion+0x20,1);Q(mvt+0x68,0x223baf4);Q(mvt+0x70,0x223c278);Q(mvt+0xc0,0x223c1c0)
 Q(0x4bf8100,zero);Q(zero,0);Q(0x4bf8150,one);Q(one,1);Q(one+8,1)
 for s,v in[(0x4bef8e0,0x43241ac),(0x4bef8d8,0x4324138),(0x4a43758,0x223bb80),(0x4a434c8,0x223836c),(0x4b4f9c0,0x3870064),(0x4b4f9b0,0x386ffd8),(0x4b523f8,POINT),(0x4a4ea10,NOP)]:Q(s,v)
 Q(C+0x68,entity);Q(entity+0x30,owner);B(entity+0xf3,1);Q(owner,vt);Q(vt+0x138,COMMIT);Q(vt+0x1b8,NOTIFY);W(owner+0xb0,groundY);Q(C+0x10,items);W(C+0x2c,1);Q(items,motion);W(items+8,7);W(owner+0x90,123);W(owner+0x94,initialY);W(owner+0x98,456);B(owner+0x9d,1)
 commits=[]
 def hook(c,a,n,_):
  if a==POINT:c.reg_write(UC_ARM64_REG_X0,c.reg_read(UC_ARM64_REG_X0)+0x90)
  elif a==COMMIT:
   packet=bytes(c.mem_read(c.reg_read(UC_ARM64_REG_X1),16));c.mem_write(owner+0x90,packet);commits.append(list(struct.unpack_from('<3i',packet)))
 u.hook_add(UC_HOOK_CODE,hook)
 def run(a,x0,args=[]):
  for r,v in[(UC_ARM64_REG_X0,x0),(UC_ARM64_REG_SP,0x30fff0),(UC_ARM64_REG_LR,RET)]+[(UC_ARM64_REG_W1+i,v)for i,v in enumerate(args)]:u.reg_write(r,v)
  try:u.emu_start(a,RET,count=50000)
  except UcError:print('physicalPC',hex(u.reg_read(UC_ARM64_REG_PC)));raise
 run(0x223b830,motion,[400,0,-450]);out=[]
 for delta in deltas:
  commits.clear();run(0x386efa0,C,[delta]);out.append({'deltaMs':delta,'motionMs':R(motion+0x30),'curveHeightRaw':R(motion+0x34),'physicalY':R(owner+0x94),'appliedHeightAccumulator80':R(C+0x80),'commits':list(commits)})
 return{'initialY':initialY,'groundY':groundY,'samples':out}
if __name__=='__main__':
 print(physical([66,66,66,66,66,66,4]));print(physical([66,134,200],1000))
