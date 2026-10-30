"""Whole original Lerp position leaf with explicit current/context/owner providers."""
import struct
from unicorn import *
from unicorn.arm64_const import *
from build_native_hou_yi_s2_slow import data

def position(case):
 c=dict(current=[0,0,0],target=[1000,0,0],delta=16,speed=3850,scale=0.001,inverseScale=1000.0,snapRate=0.25,snapInterval=20,worldRatio=[1,1],allows=True,ownerF3=False,ownerE7=False,heightY=0);c.update(case)
 u=Uc(UC_ARCH_ARM64,UC_MODE_ARM);pages=set()
 def put(a,b):
  for p in range(a&~4095,(a+len(b)+4095)&~4095,4096):
   if p not in pages:u.mem_map(p,4096);pages.add(p)
  u.mem_write(a,b)
 Q=lambda a,v:put(a,struct.pack('<Q',v));W=lambda a,v:put(a,struct.pack('<I',v&0xffffffff));B=lambda a,v:put(a,bytes([v]));F=lambda a,v:put(a,struct.pack('<f',v))
 for a,n in [(0x389d89c,0x45c),(0x432760c,0x20)]:put(a,data(a,n))
 RET=0x100000;GET=RET+16;SNAP=RET+32;SET=RET+48;NO=RET+64;SERVICE=RET+80;WORLD=RET+96;RATIO=RET+112;ALLOW=RET+128;HEIGHT=RET+144
 for a in [RET,GET,SNAP,SET,NO,SERVICE,WORLD,RATIO,ALLOW,HEIGHT]:put(a,bytes.fromhex('c0035fd6'))
 T=0x200000;CUR=0x210000;TARGET=0x211000;OWNER=0x212000
 def vector(a,v):put(a,struct.pack('<iiiBB',*v,0,1))
 vector(CUR,c['current']);vector(TARGET,c['target']);Q(T+0x140,TARGET);Q(T+0x10,OWNER);W(T+0xac,c['speed']);F(T+0x18c,c['snapRate']);W(T+0x190,c['snapInterval']);B(OWNER+0xf3,int(c['ownerF3']));B(OWNER+0xe7,int(c['ownerE7']));W(OWNER+0x1e0,17)
 Q(0x4bf8168,0x220000);F(0x220000,c['scale']);Q(0x49b0428,0x221000);Q(0x221000,0x222000);F(0x222000,c['inverseScale'])
 Q(0x230000,WORLD);Q(0x232000,0x233000);Q(0x233000,0x234000);Q(0x234000+0xc8,ALLOW);Q(0x235000,c['worldRatio'][0]);Q(0x235008,c['worldRatio'][1]);put(0x30e000,bytes(8192))
 for slot,target in [(0x4b523f8,GET),(0x4b523c8,SNAP),(0x4b523b8,SET),(0x4a43a88,NO),(0x4b3bdb0,SERVICE),(0x4b2d878,RATIO),(0x4befd10,0x432760c),(0x4a54c08,HEIGHT)]:Q(slot,target)
 events=[];output=None
 def hook(e,a,n,d):
  nonlocal output
  if a==GET:e.reg_write(UC_ARM64_REG_X0,CUR)
  elif a==SERVICE:e.reg_write(UC_ARM64_REG_X0,0x230000)
  elif a==WORLD:e.reg_write(UC_ARM64_REG_X0,0x232000)
  elif a==RATIO:e.reg_write(UC_ARM64_REG_X0,0x235000)
  elif a==ALLOW:
   events.append(dict(kind='contextC8',distance=struct.unpack('<f',struct.pack('<I',e.reg_read(UC_ARM64_REG_S0)))[0]));e.reg_write(UC_ARM64_REG_W0,int(c['allows']))
  elif a==HEIGHT:
   p=e.reg_read(UC_ARM64_REG_X0);W(p+4,c['heightY']);events.append(dict(kind='height-provider',ownerHeightId=e.reg_read(UC_ARM64_REG_W1)))
  elif a in [SNAP,SET]:
   p=e.reg_read(UC_ARM64_REG_X1);output=list(struct.unpack('<iii',e.mem_read(p,12)));events.append(dict(kind='snap'if a==SNAP else'position-store',position=output,rawFlag=e.reg_read(UC_ARM64_REG_W2)))
 u.hook_add(UC_HOOK_CODE,hook)
 for r,v in [(UC_ARM64_REG_SP,0x30fff0),(UC_ARM64_REG_X0,T),(UC_ARM64_REG_W1,c['delta']),(UC_ARM64_REG_LR,RET)]:u.reg_write(r,v)
 try:u.emu_start(0x389d89c,RET,count=1000)
 except UcError as e:raise RuntimeError(hex(u.reg_read(UC_ARM64_REG_PC)))from e
 c['scale']=struct.unpack('<f',struct.pack('<f',c['scale']))[0];c['snapRate']=struct.unpack('<f',struct.pack('<f',c['snapRate']))[0];c['inverseScale']=struct.unpack('<f',struct.pack('<f',c['inverseScale']))[0]
 return dict(input=c,events=events,position=output)
if __name__=='__main__':
 for c in [{},{'delta':66},{'target':[10000,0,0]},{'allows':False},{'ownerF3':True,'target':[1000,1000,0]},{'ownerE7':True,'heightY':234}]:print(position(c))

def displayed(base,offset):
 u=Uc(UC_ARCH_ARM64,UC_MODE_ARM)
 for a,n in[(0x389d000,0x1000),(0x4b52000,4096),(0x4bf0000,4096),(0x100000,4096),(0x200000,0x2000),(0x300000,0x10000)]:u.mem_map(a,n)
 u.mem_write(0x389df28,data(0x389df28,0xb0));RET=0x100000;GET=RET+16;OFFSET=RET+32
 for a in[RET,GET,OFFSET]:u.mem_write(a,bytes.fromhex('c0035fd6'))
 for a,v in[(0x4b523f8,GET),(0x4bf0dc8,OFFSET)]:u.mem_write(a,struct.pack('<Q',v))
 u.mem_write(0x201000,struct.pack('<iiiBB',*base,0,1));events=[]
 def hook(c,a,n,d):
  if a==GET:c.reg_write(UC_ARM64_REG_X0,0x201000)
  elif a==OFFSET:
   v=struct.pack('<iiiBBxx',*offset,0,1);c.reg_write(UC_ARM64_REG_X0,struct.unpack_from('<Q',v)[0]);c.reg_write(UC_ARM64_REG_X1,struct.unpack_from('<Q',v,8)[0]);events.append('prepared-offset-getter')
 u.hook_add(UC_HOOK_CODE,hook)
 for r,v in[(UC_ARM64_REG_SP,0x30fff0),(UC_ARM64_REG_X0,0x200000),(UC_ARM64_REG_LR,RET)]:u.reg_write(r,v)
 u.emu_start(0x389df28,RET,count=100)
 raw=struct.pack('<QQ',u.reg_read(UC_ARM64_REG_X0),u.reg_read(UC_ARM64_REG_X1))
 return dict(base=base,offset=offset,position=list(struct.unpack_from('<iii',raw)),tagBytes=raw[12:14].hex(),events=events)

def target_publication(point,space,normalized):
 u=Uc(UC_ARCH_ARM64,UC_MODE_ARM)
 for a in[0x389d000,0x100000,0x200000,0x201000,0x202000]:u.mem_map(a,4096)
 u.mem_write(0x389d4e0,data(0x389d4e0,0x28));u.mem_write(0x200140,struct.pack('<Q',0x201000));v=struct.pack('<iiiBB',*point,space,normalized);u.mem_write(0x202000,v)
 for r,x in[(UC_ARM64_REG_X0,0x200000),(UC_ARM64_REG_X1,0x202000),(UC_ARM64_REG_LR,0x100000)]:u.reg_write(r,x)
 u.emu_start(0x389d4e0,0x100000,count=20)
 return dict(point=point,space=space,normalized=normalized,targetHex=bytes(u.mem_read(0x201000,14)).hex(),pointer140After=hex(struct.unpack('<Q',u.mem_read(0x200140,8))[0]))

def entity_target_publication(mode,index,component_valid):
 u=Uc(UC_ARCH_ARM64,UC_MODE_ARM)
 for a,n in[(0x222c000,4096),(0x389d000,4096),(0x100000,4096),(0x200000,0x10000),(0x300000,0x10000)]:u.mem_map(a,n)
 u.mem_write(0x222cb04,data(0x222cb04,0xa8));u.mem_write(0x389d4e0,data(0x389d4e0,0x28))
 Q=lambda a,v:u.mem_write(a,struct.pack('<Q',v));W=lambda a,v:u.mem_write(a,struct.pack('<I',v))
 H=0x200000;E=0x201000;T=0x202000;TARGET=0x203000;V=0x204000;P=0x205000;ARRAY=0x206000;IDX=0x207000;POINT=0x208000;COMP=0x209000
 Q(H,E);W(H+8,42);W(E+0xc,42);W(E+0x28,mode);Q(E+0x30,T);W(E+0x38,43);Q(E+0x48,P);Q(P+0x10,ARRAY);Q(P+0x30,IDX);W(P+0x50,int(index>0));u.mem_write(IDX,struct.pack('<HH',0,index));Q(ARRAY+index*24,T);W(ARRAY+index*24+8,43)
 Q(T,V);W(T+0xc,43);Q(T+0x140,TARGET);Q(V+0x198,0x389d4e0);v=struct.pack('<iiiBB',123,-456,789,0,1);u.mem_write(POINT,v)
 Q(E+0xc8,COMP if component_valid is not None else 0);W(E+0xd0,44);W(COMP+0xc,44 if component_valid else 45)
 for r,x in[(UC_ARM64_REG_SP,0x30fff0),(UC_ARM64_REG_X0,0),(UC_ARM64_REG_X1,H),(UC_ARM64_REG_X2,POINT),(UC_ARM64_REG_LR,0x100000)]:u.reg_write(r,x)
 u.emu_start(0x222cb04,0x100000,count=120)
 return dict(entityMode=mode,selectedIndex=index,optionalComponentValid=component_valid,targetHex=bytes(u.mem_read(TARGET,14)).hex(),componentPositionHex=bytes(u.mem_read(COMP+0x6c,14)).hex())
