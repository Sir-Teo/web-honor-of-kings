"""Actual index1 PickFly controller counter dispatcher with paired native table."""
from native_arthur_knockup_fixtures import *
TABLE=Path('/Users/teodev/Developer/hok-reference/recovered/arthur-solo/pickfly-dispatch-table-1029-bx/pickfly-dispatch-table10fa733.bin').read_bytes()
def counters():
 u=Uc(UC_ARCH_ARM64,UC_MODE_ARM)
 for a in[0x358e000,0x10fa000,0x49af000,0x4b2a000,0x4a4e000,0x4bc1000,0x100000,0x200000,0x201000,0x202000,0x203000,0x204000,0x205000,0x206000,0x300000]:u.mem_map(a,4096)
 for a,n in[(0x358e244,0xd8),(0x358ea6c,0x350)]:u.mem_write(a,data(a,n))
 u.mem_write(0x10fa733,TABLE)
 Q=lambda a,v:u.mem_write(a,struct.pack('<Q',v));W=lambda a,v:u.mem_write(a,struct.pack('<I',v));R=lambda a:struct.unpack('<i',u.mem_read(a,4))[0]
 RET=0x100000;NOP=RET+16;RENDER=RET+32
 for a in[RET,NOP,RENDER]:u.mem_write(a,bytes.fromhex('c0035fd6'))
 C=0x200000;A=0x201000;P=0x202000;Q(C+0x10,A);Q(A+0x2f0,P);Q(0x49afff0,0x203000);Q(0x203000,0x204000);Q(0x204000,0x205000);Q(0x205000+0x3a0,0x206000);Q(0x4a4ea60,NOP);Q(0x4b2a800,0x358ea6c);Q(0x4bc1a98,RENDER);calls=[]
 def hook(c,a,n,_):
  if a==RENDER:calls.append({'operation':'renderFlagNotification','flag':c.reg_read(UC_ARM64_REG_W2),'enabled':bool(c.reg_read(UC_ARM64_REG_W3))})
 u.hook_add(UC_HOOK_CODE,hook);out=[]
 for a in[0x358e244,0x358e2b0]:
  calls.clear()
  for r,v in[(UC_ARM64_REG_X0,C),(UC_ARM64_REG_W1,1),(UC_ARM64_REG_SP,0x300f00),(UC_ARM64_REG_LR,RET)]:u.reg_write(r,v)
  u.emu_start(a,RET,count=20000);out.append({'operation':'enter'if a==0x358e244 else'leave','counter240':R(C+0x240),'physicalEa':u.mem_read(P+0xea,1)[0],'physicalF3':u.mem_read(P+0xf3,1)[0],'physicalF9':u.mem_read(P+0xf9,1)[0],'returnValue':u.reg_read(UC_ARM64_REG_W0),'notifications':list(calls)})
 return out
if __name__=='__main__':print(counters())
