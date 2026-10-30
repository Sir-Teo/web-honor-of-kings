"""Original monster D0 policy stage, installer and factory; isolated shape stubs."""
import sys,struct,json
from pathlib import Path
REC=Path('/Users/teodev/Developer/hok-reference/recovered')
sys.path.insert(0,str(REC/'angela-s3-particle-transform'));import core_code as c
from unicorn import Uc,UC_ARCH_ARM64,UC_MODE_ARM,UC_HOOK_CODE
from unicorn.arm64_const import UC_ARM64_REG_X0,UC_ARM64_REG_X1,UC_ARM64_REG_X8,UC_ARM64_REG_SP,UC_ARM64_REG_LR

def fixture(kind,center,size,assetState='valid',throughPolicy=True):
 u=Uc(UC_ARCH_ARM64,UC_MODE_ARM)
 for a,n in [(0x2681000,0x1000),(0x2683000,0x1000),(0x3ad6000,0x1000),(0x4a7b000,4096),(0x3516000,0x1000),(0x3eb3000,0x1000),(0x4bbf000,4096),(0x4b24000,4096),(0x4b6c000,4096),(0x4b50000,4096),(0x200000,0x40000),(0x300000,4096),(0x100000,4096)]:u.mem_map(a,n)
 Q=lambda a,v:u.mem_write(a,struct.pack('<Q',v));W=lambda a,v:u.mem_write(a,struct.pack('<I',v&0xffffffff))
 u.mem_write(0x351675c,c.data(0x351675c,0x1c4));u.mem_write(0x3eb3230,c.data(0x3eb3230,0xa4))
 actorHandle,actor,asset,entity,shape,vtable=0x202000,0x203000,0x204000,0x206000,0x210000,0x220000
 Q(actorHandle,actor);W(actorHandle+8,9);W(actor+0xc,9)
 Q(actor+0xb0,0 if assetState=='null'else asset);W(actor+0xb8,7);W(asset+0xc,8 if assetState=='stale' else 7)
 Q(actor+0x2f0,entity);W(actor+0x2f8,6);W(entity+0xc,6)
 W(asset+0xb0,kind)
 for off,v in enumerate(center):W(asset+0xb4+4*off,v)
 for off,v in enumerate(size):W(asset+0xc0+4*off,v)
 Q(shape,vtable);W(shape+8,10);W(shape+0xc,5);W(shape+0x34,1)
 Q(vtable+0x78,0x100030);Q(vtable+0x10,0x100040)
 Q(0x4b24938,0x351675c);Q(0x4b6cc88,0x100010);Q(0x4b6cca8,0x100018);Q(0x4b50668,0x100020)
 for a in [0x100010,0x100018,0x100020,0x100030,0x100040]:u.mem_write(a,bytes.fromhex('c0035fd6'))
 if throughPolicy:
  for a,n in [(0x2683784,12),(0x2683774,16),(0x2681d78,0x98),(0x3ad62b0,16),(0x3eb32f4,12)]:u.mem_write(a,c.data(a,n))
  Q(0x4a7b588,0x2683774);Q(0x4a7b470,0x2681d78);Q(0x4bbf810,0x3eb3230)
  Q(0x2000d0,0x201000);W(0x2000ec,1);W(0x201000,0);W(0x201004,0)
  Q(0x201008,0x220100);Q(0x220110,0x3ad62b0);Q(0x201028,0x3eb32f4)
 calls=[]
 def hook(uc,a,n,_):
  if a in [0x100010,0x100018]:
   out=uc.reg_read(UC_ARM64_REG_X8);Q(out,shape);W(out+8,5);Q(out+0x10,0x7000000000000000);calls.append(dict(kind='allocate',shapeKind='box'if a==0x100010 else'sphere'))
  elif a==0x100030:
   ref=uc.reg_read(UC_ARM64_REG_X1);calls.append(dict(kind='install',sameActorEntityHandle=ref==actor+0x2f0,entity=hex(struct.unpack('<Q',bytes(uc.mem_read(ref,8)))[0])))
 u.hook_add(UC_HOOK_CODE,hook)
 for r,v in [(UC_ARM64_REG_X0,0x200000 if throughPolicy else 0),(UC_ARM64_REG_X1,actorHandle),(UC_ARM64_REG_SP,0x300f00),(UC_ARM64_REG_LR,0x100000)]:u.reg_write(r,v)
 u.emu_start(0x2683784 if throughPolicy else 0x3eb3230,0x100000,count=2000)
 installed=assetState=='valid'and kind in[1,2]
 assert len(calls)==(2 if installed else 0)
 result=None
 if installed:
  assert calls[-1]['sameActorEntityHandle'] and calls[-1]['entity']==hex(entity)
  local=list(struct.unpack('<iii',bytes(u.mem_read(shape+0x38,12))));assert local==center
  if kind==2:
   radius=struct.unpack('<i',bytes(u.mem_read(shape+0x84,4)))[0];assert radius==size[0];result=dict(kind='sphere',localCenter=local,rawRadius=radius)
  else:
   actual=list(struct.unpack('<iii',bytes(u.mem_read(shape+0x84,12))));assert actual==size;result=dict(kind='box',localCenter=local,rawSize=actual)
 return dict(collisionType=kind,center=center,size=size,assetState=assetState,calls=calls,result=result)

def fixtures():
 return [fixture(2,[0,200,0],[500,900,1000]),fixture(2,[-5,200,7],[600,10,20]),fixture(1,[1,2,3],[100,200,300]),fixture(3,[0,200,0],[500,500,500]),fixture(2,[0,200,0],[500,500,500],'stale')]
if __name__=='__main__':print(json.dumps(fixtures(),indent=2))
