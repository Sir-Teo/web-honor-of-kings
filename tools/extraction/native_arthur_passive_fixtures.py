"""Original native passive amount, net-property filter and periodic clock seams."""
from pathlib import Path
import ast,struct
from unicorn import *
from unicorn.arm64_const import *
from build_native_hou_yi_s2_slow import ROOT,REF,data as raw
import native_arthur_16630_fixtures as amount
# Extend only the fixture's prepared payload/external getters, unchanged native arithmetic.
s=ast.get_source_segment((ROOT/'tools/extraction/build_native_arthur_s1_combat.py').read_text(),next(n for n in ast.parse((ROOT/'tools/extraction/build_native_arthur_s1_combat.py').read_text()).body if isinstance(n,ast.FunctionDef)and n.name=='percent_fixture'))
s=s.replace('def percent_fixture(maximum,current,extraAD=0,d4=0,enabled=False,mode=1,flat=1):','def passive_amount(extraHp):\n maximum=current=extraAD=d4=0;enabled=False;mode=0;flat=100')
s=s.replace('(0x2fea000,0x1000)','(0x2fea000,0x2000)')
s=s.replace('(0x2fead04,0x40)','(0x2fead04,0x580)').replace('10000 if mode==0 else 0','0')
s=s.replace('(0x4aecac0,ZERO)','(0x4aecac0,0x2fead44)')
s=s.replace('OWNER=0x200000;', 'u.mem_write(0x10f9e3a,(ref/"recovered/arthur-solo/heal-dispatch-1029-ai/healing-selector17-dispatch.bin").read_bytes());Q(0x4aeb6d0,MAX)\n OWNER=0x200000;')
s=s.replace('W(P+0x100,mode);','W(P+0x160,17);W(P+0x164,250);W(P+0x100,mode);')
s=s.replace('(maximum if a==MAX','(extraHp if a==MAX')
ns=vars(amount).copy();exec(s,ns);passive_amount=ns['passive_amount']
def reduced_filter(net):
 u=Uc(UC_ARCH_ARM64,UC_MODE_ARM)
 for p in [0x2c57000,0x4ac4000,0x100000,0x200000,0x201000,0x202000,0x203000,0x204000,0x300000]:u.mem_map(p,4096)
 u.mem_write(0x2c57688,raw(0x2c57688,0x390));Q=lambda a,v:u.mem_write(a,struct.pack('<Q',v));W=lambda a,v:u.mem_write(a,struct.pack('<I',v&0xffffffff));E=0x200000;T=0x201000;H=0x202000;A=0x203000;P=0x204000;ret=0x100000;get=ret+16
 for a in[ret,get]:u.mem_write(a,bytes.fromhex('c0035fd6'))
 Q(E,T);u.mem_write(E+0x2e,b'\1');u.mem_write(T+0x12f,b'\1');W(T+0xd4,15);Q(H,A);Q(A+0x188,P);Q(P+0x108+15*48+0x18,E+0x100);W(P+0x108+15*48+0x20,7);W(E+0x10c,7);Q(0x4ac4b28,get)
 def hook(c,a,n,_):
  if a==get:c.reg_write(UC_ARM64_REG_W0,net&0xffffffff)
 u.hook_add(UC_HOOK_CODE,hook)
 for r,v in[(UC_ARM64_REG_X0,E),(UC_ARM64_REG_X1,H),(UC_ARM64_REG_SP,0x300ff0),(UC_ARM64_REG_LR,ret)]:u.reg_write(r,v)
 u.emu_start(0x2c57688,ret,count=3000);return {'netProperty15Delta':net,'filterResult':bool(u.mem_read(E+0x2e,1)[0])}
def periodic(times,accurate=False):
 u=Uc(UC_ARCH_ARM64,UC_MODE_ARM)
 for a,n in[(0x2eaf000,0x3000),(0x2eae000,4096),(0x4add000,4096),(0x4ab5000,4096),(0x4a4e000,4096),(0x100000,4096),(0x200000,0x10000),(0x300000,0x10000)]:u.mem_map(a,n)
 for a,n in[(0x2eaf650,0xcd8),(0x2eb0f6c,0xcdc),(0x2eae33c,0x68)]:u.mem_write(a,raw(a,n))
 Q=lambda a,v:u.mem_write(a,struct.pack('<Q',v));W=lambda a,v:u.mem_write(a,struct.pack('<I',v&0xffffffff));R=lambda a:struct.unpack('<I',u.mem_read(a,4))[0]
 E=0x200000;T=0x201000;RET=0x100000;INIT=RET+16;EXEC=RET+32;NOOP=RET+48
 for a in[RET,INIT,EXEC,NOOP]:u.mem_write(a,bytes.fromhex('c0035fd6'))
 Q(E+0x10,T);u.mem_write(T+0x58,bytes([int(accurate)]));Q(0x4addf00,0x2eae33c);Q(0x4addf60,INIT);Q(0x4addf70,EXEC);Q(0x4addf30,NOOP);Q(0x4ab5270,NOOP);Q(0x4a4e9c8,NOOP);phases=[]
 def hook(c,a,n,_):
  if a==INIT:W(E+0x9c,2000);u.mem_write(E+0x271,b'\1')
  elif a==EXEC:phases.append(c.reg_read(UC_ARM64_REG_W1))
 u.hook_add(UC_HOOK_CODE,hook)
 def run(a,t=0):
  for r,v in[(UC_ARM64_REG_X0,E),(UC_ARM64_REG_X1,0x202000),(UC_ARM64_REG_W2,t),(UC_ARM64_REG_SP,0x30fff0),(UC_ARM64_REG_LR,RET)]:u.reg_write(r,v)
  
  try:u.emu_start(a,RET,count=100000)
  except UcError:print('periodic failure',hex(u.reg_read(UC_ARM64_REG_PC)),t,phases);raise
 run(0x2eaf650);out=[{'stage':'enter','phases':list(phases),'accumulator':R(E+0x27c),'previous':R(E+0x280)}];phases.clear()
 for t in times:run(0x2eb0f6c,t);out.append({'stage':'update','relativeMs':t,'phases':list(phases),'accumulator':R(E+0x27c),'previous':R(E+0x280)});phases.clear()
 return out
if __name__=='__main__':
 print([passive_amount(v)for v in[-100,0,1,39,40,1000,4000]])
 print([reduced_filter(v)for v in[-1,0,1]])
 print(periodic([1,1999,2000,4001,5999,6001]))
