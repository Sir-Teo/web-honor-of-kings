"""Original PickFly template defaults and fixed-point motion leaves, offline."""
from pathlib import Path
import ast,inspect,struct,sys
from unicorn import *
from unicorn.arm64_const import *
from build_native_hou_yi_s2_slow import data,ROOT
sys.path.insert(0,'/Users/teodev/Developer/hok-reference/recovered/angela-s3-particle-transform')
from core_code import rel

def defaults():
 u=Uc(UC_ARCH_ARM64,UC_MODE_ARM)
 for a,n in[(0x2886000,0x1000),(0x1f6b000,0x1000),(0x102b000,0x1000),(0x100000,4096),(0x200000,4096),(0x300000,4096)]:u.mem_map(a,n)
 u.mem_write(0x2886a80,data(0x2886a80,0xb0));u.mem_write(0x102bf40,data(0x102bf40,16));u.mem_write(0x1f6be8c,bytes.fromhex('c0035fd6'));u.mem_write(0x200000,b'\xff'*0x90)
 for r,v in[(UC_ARM64_REG_X0,0x200000),(UC_ARM64_REG_SP,0x300f00),(UC_ARM64_REG_LR,0x100000)]:u.reg_write(r,v)
 u.emu_start(0x2886a80,0x100000,count=2000);b=bytes(u.mem_read(0x200000,0x90))
 return {'bytesHex':b.hex(),'fields':{hex(o):struct.unpack_from('<i',b,o)[0]for o in range(0x4c,0x7c,4)},'flags84_8d':list(b[0x84:0x8e]),'transition':struct.unpack_from('<f',b,0x7c)[0]}
def flight(times):
 u=Uc(UC_ARCH_ARM64,UC_MODE_ARM)
 for a,n in[(0x223b000,0x1000),(0x4324000,0x1000),(0x4bef000,0x1000),(0x4bf8000,0x1000),(0x4a43000,0x1000),(0x100000,0x1000),(0x200000,0x10000),(0x300000,0x10000)]:u.mem_map(a,n)
 for a,n in[(0x223b830,0x164),(0x223baf4,0x180),(0x4324138,0x220)]:u.mem_write(a,data(a,n))
 Q=lambda a,v:u.mem_write(a,struct.pack('<Q',v&0xffffffffffffffff));W=lambda a,v:u.mem_write(a,struct.pack('<I',v&0xffffffff));L=lambda a:struct.unpack('<q',u.mem_read(a,8))[0]
 ret=0x100000;E=0x200000;u.mem_write(ret,bytes.fromhex('c0035fd6'))
 for s,v in[(0x4bef8e0,0x43241ac),(0x4bef8d8,0x4324138),(0x4a43758,0x223bb80)]:Q(s,v)
 Q(0x4bf8100,0x202000);Q(0x202000,0)
 def run(a,args):
  for r,v in[(UC_ARM64_REG_X0,E),(UC_ARM64_REG_SP,0x30fff0),(UC_ARM64_REG_LR,ret)]+[(UC_ARM64_REG_W1+i,v)for i,v in enumerate(args)]:u.reg_write(r,v)
  u.emu_start(a,ret,count=20000)
 run(0x223b830,[400,0,-450]);velocity=L(E+0x28);gravity=L(E+0x38);out=[]
 for t in times:run(0x223baf4,[t]);out.append({'elapsedMs':t,'heightRaw':struct.unpack('<i',struct.pack('<I',u.reg_read(UC_ARM64_REG_W0)))[0]})
 return {'flyTimeMs':400,'distance':0,'gravityArgument':-450,'velocityQ32':str(velocity),'gravityQ32':str(gravity),'samples':out}
def duration(times,end):
 s=(ROOT/'tools/extraction/build_native_arthur_silence.py').read_text();tree=ast.parse(s);fn=ast.get_source_segment(s,next(n for n in tree.body if isinstance(n,ast.FunctionDef)and n.name=='runner'));ns=globals().copy();exec(fn,ns);return ns['runner'](times,end)
def behaviour(times):
 import build_native_hou_yi_passive_zero_startup as z
 return [z.fixture(False,t,eventStart=6,actionLength=500)for t in times]
