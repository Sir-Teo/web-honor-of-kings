"""Original A4 null predicate, history and normal cadence; offline only."""
import inspect,struct,ast
from pathlib import Path
from native_arthur_mark_aura_fixtures import cadence,data
from build_native_arthur_basic import window_fixture
from unicorn import *
from unicorn.arm64_const import *
def null_actor(pointerPresent,generationMatches,invert=False):
 u=Uc(UC_ARCH_ARM64,UC_MODE_ARM)
 for a,n in [(0x2ab6000,4096),(0x4ad0000,4096),(0x4ab0000,4096),(0x100000,4096),(0x200000,0x10000),(0x300000,0x10000)]:u.mem_map(a,n)
 u.mem_write(0x2ab6588,data(0x2ab6588,0xd0));Q=lambda a,v:u.mem_write(a,struct.pack('<Q',v));W=lambda a,v:u.mem_write(a,struct.pack('<I',v&0xffffffff));ret=0x100000;lookup=ret+16;noop=ret+32
 for a in [ret,lookup,noop]:u.mem_write(a,bytes.fromhex('c0035fd6'))
 ev=0x200000;t=0x201000;ctx=0x202000;h=0x203000;actor=0x204000
 Q(ev+0x10,t);W(t+0x48,1);u.mem_write(t+0x4c,bytes([int(invert)]));Q(ctx,0x205000);Q(h,actor if pointerPresent else 0);W(h+8,7);W(actor+0xc,7 if generationMatches else 8);Q(0x4ad03f0,lookup);Q(0x4ab0608,noop);indices=[]
 def hook(uc,a,n,d):
  if a==lookup:indices.append(uc.reg_read(UC_ARM64_REG_W1));uc.reg_write(UC_ARM64_REG_X0,h)
 u.hook_add(UC_HOOK_CODE,hook)
 for r,v in [(UC_ARM64_REG_X0,ev),(UC_ARM64_REG_X1,ctx),(UC_ARM64_REG_SP,0x30fff0),(UC_ARM64_REG_LR,ret)]:u.reg_write(r,v)
 u.emu_start(0x2ab6588,ret,count=1000)
 return dict(pointerPresent=pointerPresent,generationMatches=generationMatches,invert=invert,requestedActorIds=indices,result=bool(u.mem_read(ev+0x34,1)[0]))
def normal_clock(times):
 raw=(Path(__file__).parent/'build_native_angela_s2_collision.py').read_text();s=ast.get_source_segment(raw,next(x for x in ast.parse(raw).body if isinstance(x,ast.FunctionDef) and x.name=='cadence')).replace('def cadence(kind,times):','def f(kind,times):').replace("30 if kind=='missile'else 500","30 if kind=='missile'else 1000")
 n=globals().copy();exec(s,n);r=n['f']('charged',times);return r

def window(current,previous=0,active=False,start=300,length=300):
 s=inspect.getsource(window_fixture).replace('def window_fixture(current,previous=0,active=False):','def f(current,previous=0,active=False):').replace("env['run'](True,current,200,300,1500,previous,active)",f"env['run'](True,current,{start},{length},1200,previous,active)").replace('startMs=200,endMs=500',f'startMs={start},endMs={start+length}')
 import build_native_arthur_basic as b
 n=vars(b).copy();exec(s,n);return n['f'](current,previous,active)
def repeat(now,last):
 u=Uc(UC_ARCH_ARM64,UC_MODE_ARM)
 for a,n in [(0x2f4c000,4096),(0x4ac5000,4096),(0x100000,4096),(0x200000,0x10000),(0x300000,0x10000)]:u.mem_map(a,n)
 u.mem_write(0x2f4cdec,data(0x2f4cdec,0x74));Q=lambda a,v:u.mem_write(a,struct.pack('<Q',v));W=lambda a,v:u.mem_write(a,struct.pack('<I',v&0xffffffff));ret=0x100000;find=ret+16
 for a in [ret,find]:u.mem_write(a,bytes.fromhex('c0035fd6'))
 c=0x200000;h=0x201000;a=0x202000;items=0x203000;Q(c+0x1f0,items);W(c+0x314,now);W(c+0x32c,1000);W(items+4,last or 0);Q(h,a);Q(0x4ac53c8,find)
 def hook(uc,a,n,d):
  if a==find:W(uc.reg_read(UC_ARM64_REG_X3),0 if last is not None else -1);uc.reg_write(UC_ARM64_REG_W0,int(last is not None))
 u.hook_add(UC_HOOK_CODE,hook)
 for r,v in [(UC_ARM64_REG_X0,c),(UC_ARM64_REG_X1,h),(UC_ARM64_REG_SP,0x30fff0),(UC_ARM64_REG_LR,ret)]:u.reg_write(r,v)
 u.emu_start(0x2f4cdec,ret,count=1000)
 return dict(now=now,last=last,rejected=bool(u.reg_read(UC_ARM64_REG_W0)))
def null_defaults():
 u=Uc(UC_ARCH_ARM64,UC_MODE_ARM)
 for a,n in [(0x28d1000,4096),(0x1f6b000,4096),(0x200000,4096)]:u.mem_map(a,n)
 u.mem_write(0x28d1374,data(0x28d1374,0x20));u.mem_write(0x1f6be8c,bytes.fromhex('c0035fd6'));u.mem_write(0x200048,b'\xff'*8);u.reg_write(UC_ARM64_REG_X19,0x200000);u.emu_start(0x28d1374,0x28d1394,count=50)
 return dict(actorIdDefault=struct.unpack('<i',u.mem_read(0x200048,4))[0],invertDefault=u.mem_read(0x20004c,1)[0],referenceFlagsDefault=u.mem_read(0x20004d,1)[0])
