"""Whole selected SpawnerActor virtual70 with explicit actor-manager/terrain/observer providers."""
import struct
from unicorn import *
from unicorn.arm64_const import *
from build_native_hou_yi_s2_slow import data

def fixture(display,existing=False,boundVirtualObjectId=4567,ready=True):
 u=Uc(UC_ARCH_ARM64,UC_MODE_ARM);ranges=[(0x391d4bc,0x140c),(0x391eac0,12)]
 for pg in[0x391d000,0x391e000,0x49af000,0x49b0000,0x4a4e000,0x4a54000,0x4bb7000,0x4bb0000,0x4b4f000,0x4b5a000,0x4baa000,0x4b50000,0x4bf0000,0x4b6b000,0x4b6d000,0x4d6c000,0x4c01000,0x100000]:u.mem_map(pg,4096)
 u.mem_map(0x200000,0x30000);u.mem_map(0x300000,0x10000)
 for a,n in ranges:u.mem_write(a,data(a,n))
 Q=lambda a,v:u.mem_write(a,struct.pack('<Q',v));W=lambda a,v:u.mem_write(a,struct.pack('<I',v&0xffffffff));V=lambda a,p:u.mem_write(a,struct.pack('<iiiBB',*p,0,1))
 S=0x200000;P=0x201000;F=0x202000;OWNER=0x203000;OUT=0x204000;ROOT=0x212000;A=0x220000;AVT=0x221000;MOV=0x222000
 for a,v in[(0x49afff0,0x210000),(0x210000,0x211000),(0x211000,ROOT),(ROOT+0x328,0x223000),(ROOT+0x388,0x213000),(ROOT+0x3b8,0x214000),(0x49b0068,0x215000),(0x215000,0x216000),(0x49b0448,0x217000),(0x217000,0x218000),(0x49b0378,0x219000),(0x219000,0x21a000),(0x21a000,0x21b000),(A,AVT),(A+0x2f0,MOV)]:Q(a,v)
 W(S+0x48,266013);W(S+0x50,1);W(A+8,100);W(A+12,7);W(A+0x30,1234);W(A+0x58,1);u.mem_write(A+0x29,b'\1');V(P,[-39190,0,4500]);V(F,[0,0,1000]);u.mem_write(OWNER,bytes(24))
 Q(0x4b5a8a8,0x391d4bc);Q(0x4b5a8b8,0x391d928);Q(S,0x225000);Q(0x2250d8,0x391eac0);u.mem_write(S+0x28,bytes([int(ready)]));W(S+0x2c,boundVirtualObjectId);W(0x224008,100);W(0x22400c,11)
 names={0x4b6d620:'wrapper-data-allocation',0x4a4e9c8:'debug',0x4a4ea48:'override',0x4bb0808:'special-map-predicate',0x4a54c10:'terrain',0x4bb7b50:'find-existing',0x4bb7a90:'create-actor',0x4b4fef0:'reinitialize-existing-actor',0x4b5a948:'post-config-948',0x4bb7ad0:'register-actor',0x4b5a958:'post-config-958',0x4baafc0:'actor-message',0x4b50090:'source-actor-call-50090',0x4bf0750:'optional-controller-link'}
 stubs={};calls=[]
 for n,(slot,name)in enumerate(names.items()):
  a=0x100010+n*4;Q(slot,a);u.mem_write(a,bytes.fromhex('c0035fd6'));stubs[a]=name
 for off,name in[(0x78,'actor-v78'),(0x80,'actor-v80')]:
  a=0x100100+off;Q(AVT+off,a);u.mem_write(a,bytes.fromhex('c0035fd6'));stubs[a]=name
 Q(0x2250c0,0x100300);u.mem_write(0x100300,bytes.fromhex('c0035fd6'));stubs[0x100300]='point-pose-notification'
 def Handle(out,valid):
  u.mem_write(out,bytes(24));Q(out,A if valid else 0);W(out+8,7 if valid else 0);Q(out+16,0x7000000000000000)
 def hook(c,a,n,_):
  if a not in stubs:return
  name=stubs[a];r=lambda reg:c.reg_read(reg);item=dict(operation=name)
  if name in['find-existing','create-actor']:
   item['metadataHex']=bytes(u.mem_read(r(UC_ARM64_REG_X1),0x30)).hex()
   if name=='create-actor':item['positionRaw']=list(struct.unpack('<iii',u.mem_read(r(UC_ARM64_REG_X2),12)));item['forwardRaw']=list(struct.unpack('<iii',u.mem_read(r(UC_ARM64_REG_X3),12)))
   Handle(r(UC_ARM64_REG_X8),existing if name=='find-existing'else True)
  elif name=='actor-message':item.update(actorId=r(UC_ARM64_REG_W1),message=r(UC_ARM64_REG_W2),payloadPointer=hex(r(UC_ARM64_REG_X3)),displayByte=u.mem_read(r(UC_ARM64_REG_X3),1)[0])
  elif name=='wrapper-data-allocation':
   out=r(UC_ARM64_REG_X8);u.mem_write(out,bytes(24));Q(out,0x224000);W(out+8,11);Q(out+16,0x7000000000000000)
  elif name=='source-actor-call-50090':item.update(arg1=r(UC_ARM64_REG_W1),arg2=r(UC_ARM64_REG_W2))
  elif name in['special-map-predicate','optional-controller-link']:c.reg_write(UC_ARM64_REG_W0,0)
  calls.append(item)
 u.hook_add(UC_HOOK_CODE,hook)
 for reg,value in[(UC_ARM64_REG_X0,S),(UC_ARM64_REG_X1,P),(UC_ARM64_REG_X2,F),(UC_ARM64_REG_X3,OWNER),(UC_ARM64_REG_W4,0),(UC_ARM64_REG_W5,0),(UC_ARM64_REG_X6,OWNER),(UC_ARM64_REG_W7,int(display)),(UC_ARM64_REG_X8,OUT),(UC_ARM64_REG_SP,0x30fff0),(UC_ARM64_REG_LR,0x100000)]:u.reg_write(reg,value)
 try:u.emu_start(0x391d91c,0x100000,count=10000)
 except UcError:print('FAIL',hex(u.reg_read(UC_ARM64_REG_PC)),calls);raise
 return dict(displayFlag=display,existingActor=existing,boundVirtualObjectId=boundVirtualObjectId,ready=ready,calls=calls,outputPointer=hex(struct.unpack('<Q',u.mem_read(OUT,8))[0]),outputGeneration=struct.unpack('<I',u.mem_read(OUT+8,4))[0],underlyingActorPointer=hex(struct.unpack('<Q',u.mem_read(0x224010,8))[0]),wrapperActive29=u.mem_read(0x224029,1)[0])
if __name__=='__main__':
 for d in[False,True]:print(fixture(d))

def initialized_ready(validOwner):
 u=Uc(UC_ARCH_ARM64,UC_MODE_ARM)
 for pg in[0x391b000,0x100000,0x200000,0x201000,0x202000,0x300000]:u.mem_map(pg,4096)
 u.mem_write(0x391b80c,data(0x391b80c,0xa4));Q=lambda a,v:u.mem_write(a,struct.pack('<Q',v));W=lambda a,v:u.mem_write(a,struct.pack('<I',v));Q(0x201000,0x202000 if validOwner else 0);W(0x201008,7 if validOwner else 0);W(0x20200c,7);W(0x202008,100)
 for reg,v in[(UC_ARM64_REG_X0,0x200000),(UC_ARM64_REG_X2,0x201000),(UC_ARM64_REG_SP,0x300ff0),(UC_ARM64_REG_LR,0x100000)]:u.reg_write(reg,v)
 u.emu_start(0x391b80c,0x100000,count=300)
 return dict(validOwner=validOwner,ready28=u.mem_read(0x200028,1)[0],ownerPointer=hex(struct.unpack('<Q',u.mem_read(0x200010,8))[0]),ownerGeneration=struct.unpack('<I',u.mem_read(0x200018,4))[0])
