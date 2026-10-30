"""Execute exact post-navigation wrapper with supplied resolver output. No nav solver."""
from pathlib import Path
import struct,json,hashlib
from elftools.elf.elffile import ELFFile
from capstone import Cs,CS_ARCH_ARM64,CS_MODE_LITTLE_ENDIAN
from unicorn import *
from unicorn.arm64_const import *
root=Path(__file__).resolve().parents[2];ref=Path('/Users/teodev/Developer/hok-reference');f=(ref/'recovered/gamecore-live-executable/libGameCore-live-code.so').open('rb');e=ELFFile(f);ss=[dict(s.header)for s in e.iter_segments()if s['p_type']=='PT_LOAD'];sha=lambda b:hashlib.sha256(b).hexdigest()
def raw(a,n):
 s=next(s for s in ss if s['p_vaddr']<=a and a+n<=s['p_vaddr']+s['p_filesz']);f.seek(a-s['p_vaddr']+s['p_offset']);return f.read(n)
a=0x2383d24;n=0x178;code=raw(a,n)
def fixture(cur,end,base,offset,status,collision,ownerflag):
 u=Uc(UC_ARCH_ARM64,UC_MODE_ARM)
 for p in[a&~4095,0x4a54000,0x100000,0x200000,0x201000,0x202000,0x203000,0x204000,0x300000]:u.mem_map(p,4096)
 u.mem_write(a,code);Q=lambda p,v:u.mem_write(p,struct.pack('<Q',v));W=lambda p,v:u.mem_write(p,struct.pack('<I',v&0xffffffff));vec=lambda p,v:u.mem_write(p,struct.pack('<iiiBB',*v,0,1));E=0x200000;O=0x201000;T=0x202000;C=0x203000;D=C+0x20;B=C+0x40;I=C+0x48;RES=0x100010;RET=0x100000
 for p in[RES,RET]:u.mem_write(p,bytes.fromhex('c0035fd6'))
 Q(E,O);Q(O+0x30,T);W(T+0xb0,base);W(T+0xb4,offset);vec(C,cur);vec(D,(300,0,200));Q(0x4a54bc8,RES);calls=[]
 def hook(uc,p,size,_):
  if p==RES:
   out=uc.reg_read(UC_ARM64_REG_X8);vec(out,end);W(out+0x30,status);uc.mem_write(out+0x34,bytes([collision,ownerflag]));calls.append({'flags':[uc.reg_read(UC_ARM64_REG_W3),uc.reg_read(UC_ARM64_REG_W4)],'inputDelta':list(struct.unpack('<iii',bytes(uc.mem_read(D,12))))})
 u.hook_add(UC_HOOK_CODE,hook)
 for reg,val in[(UC_ARM64_REG_X0,E),(UC_ARM64_REG_X1,C),(UC_ARM64_REG_X2,D),(UC_ARM64_REG_X3,B),(UC_ARM64_REG_X4,I),(UC_ARM64_REG_LR,RET),(UC_ARM64_REG_SP,0x300ff0)]:u.reg_write(reg,val)
 u.emu_start(a,RET,count=1000)
 return {'current':cur,'resolvedNavigationPosition':end,'transformBaseHeight':base,'transformHeightOffset':offset,'resolverStatus':status,'resolverCollision':bool(collision),'resolverOwnerE0':bool(ownerflag),'adjustedDelta':list(struct.unpack('<iii',bytes(u.mem_read(D,12)))),'outputStatus':struct.unpack('<i',bytes(u.mem_read(I,4)))[0],'outputCollision':bool(u.mem_read(B,1)[0]),'ownerE0After':bool(u.mem_read(O+0xe0,1)[0]),'calls':calls}
fixtures=[fixture(*v)for v in[((0,100,0),(990,0,0),80,30,7,0,1),((10,0,20),(100,300,50),80,30,-1,1,0),((-200,100,300),(-250,-90,250),-100,-50,0,1,1),((2147483647,0,0),(-2147483648,0,0),0,0,1,0,0),((0,0,0),(0,-50,0),2147483647,1,2,0,1)]]
cs=Cs(CS_ARCH_ARM64,CS_MODE_LITTLE_ENDIAN);proof={'schemaVersion':1,'scope':'Exact selected same-cell post-navigation endpoint-to-delta wrapper; supplied resolver output, not a navigation implementation.','route':['MoveActor poststep380de08 calls2383d24 with currentpoint and requested displacement inout.','2383d24 invokes2383444 with requested displacement and flags0/0;2383444 obtains actual physical current position and invokes23834ec.','Wrapper clamps resolved endpointY to signed max(endpointY, wrap32(transformBaseB0+transformOffsetB4)); optional baseheight virtualA8 must be resolved if valid transform28 parent exists.','Same initialized cell: writes wrapped resolvedPoint-current delta, forwards resolver status+30/collision+34 and writes ownerE0 from resolver+35.'],'admissions':['Actual navigation result from2383444/23834ec supplied; no identity or center-point approximation.','Currentpoint argument matches physical point used by2383444, same initialized native cell.','Actual transform family baseheight and offset resolved; no mutation during resolver/height callbacks.','No cross-cell coordinate conversion branch admitted.'],'emulation':{'engine':'UnicornARM64 host only','targetInvocations':0,'actual':'Full2383d24 wrapper including height clamp/tagged subtraction/output flags','stubs':['2383444 writes explicit supplied navigation output, records flags and requested delta; no source navigation result claimed'],'fixtures':fixtures},'remaining':['23878c0 full wall resolver not supplied by this wrapper','Full MoveActorLeave correction remains separate','No actual Arthur receiver/controller state observed'],'code':{'rva':hex(a),'length':n,'sha256':sha(code),'instructions':[{'rva':hex(i.address),'mnemonic':i.mnemonic,'operands':i.op_str}for i in cs.disasm(code,a)]}}
p=root/'public/reference/native-combat/arthur-s1-poststep.json';p.write_text(json.dumps(proof,indent=2)+'\n');print(sha(p.read_bytes()),fixtures)
