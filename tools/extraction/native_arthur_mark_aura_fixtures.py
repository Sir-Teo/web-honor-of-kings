"""Bounded original ARM64 aura fixtures. No target execution or writes."""
import ast, inspect, json, struct
from pathlib import Path
from build_native_hou_yi_s2_slow import data,generic
from native_arthur_s1_lifecycle_fixtures import percent_exit,periodic
from unicorn import *
from unicorn.arm64_const import *
ROOT=Path(__file__).resolve().parents[2]
# AST extraction avoids executing the old immutable proof builder's module body.
tree=ast.parse((ROOT/'tools/extraction/build_native_angela_s2_collision.py').read_text())
ns=dict(globals())
exec(compile(ast.Module(body=[n for n in tree.body if isinstance(n,ast.FunctionDef) and n.name in ['cadence','sphere']],type_ignores=[]),'<retained sphere/cadence fixtures>','exec'),ns)
cadence,sphere=ns['cadence'],ns['sphere']
def percent_entry(old):
 s=inspect.getsource(generic).replace('def generic(amount,resistance,old):','def f(amount,resistance,old):').replace('(0x4ac4c88,remove)','(0x4ac4c78,remove)').replace('(UC_ARM64_REG_W2,0)','(UC_ARM64_REG_W2,1)').replace('read(0x203064)-v','read(0x203064)+v').replace("'removeArguments':out","'addArguments':out,'saved114':read(0x200114)")
 n=dict(globals());exec(s,n);return n['f'](1000,0,old)
def duration(operation):
 # Same exact base enter/leave as Periodic inheritance, but direct Duration update is RET.
 s=inspect.getsource(periodic).replace('def periodic(operation):','def f(operation):').replace("'enter':0x2eaf650,'update':0x2eb0f6c,'leave':0x2eb0334","'enter':0x2eae33c,'update':0x2eae430,'leave':0x2eae3b0").replace('(0x2eae3b0,0x54)','(0x2eae3b0,0x84)')
 n=dict(globals());exec(s,n);return n['f'](operation)
def candidate(kind=0,sameCamp=True,selfActor=False,state=0):
 u=Uc(UC_ARCH_ARM64,UC_MODE_ARM)
 for a,n in [(0x2f4b000,0x3000),(0x10f9000,4096),(0x4a4c000,4096),(0x4b83000,4096),(0x4ae5000,4096),(0x4b27000,4096),(0x4b2a000,4096),(0x200000,0x20000),(0x300000,0x10000),(0x100000,4096)]:u.mem_map(a,n)
 u.mem_write(0x2f4b7a0,data(0x2f4b7a0,0xb8c));u.mem_write(0x2f4c2c0,data(0x2f4c2c0,0xa00))
 cap=json.loads((ROOT/'public/reference/native-combat/angela-s1-hit-filters.json').read_text())['captures']['actor-kind-jump-table'];u.mem_write(int(cap['receipt']['address'],16)-0x72faec6000,bytes.fromhex(cap['bytesHex']))
 Q=lambda a,v:u.mem_write(a,struct.pack('<Q',v));W=lambda a,v:u.mem_write(a,struct.pack('<I',v&0xffffffff));B=lambda a,v:u.mem_write(a,bytes([v]));ret=0x100000;get=ret+16;false=ret+32
 for a in [ret,get,false]:u.mem_write(a,bytes.fromhex('c0035fd6'))
 c=0x200000;t=0x201000;s=0x202000;h=0x203000;src=0x204000;cand=src if selfActor else 0x205000;ctl=0x206000;cell=0x207000;root=0x208000;svc=0x209000;vt=0x20a000;wrapper=0x20b000;thing=0x20c000
 W(cand+0x50,1234);Q(c+0xc8,t);Q(s,src);Q(h,cand);W(s+8,7);W(h+8,7);W(src+0xc,7);W(cand+0xc,7);W(src+0x5c,1);W(cand+0x5c,1 if sameCamp else 2);W(cand+0x58,kind);Q(cand+0x158,ctl);W(cand+0x160,7);W(ctl+0xc,7);W(ctl+0x50,state)
 Q(0x4b83a58,cell);Q(cell,root);Q(root+0x2b0,svc);Q(svc,vt);Q(vt+0x60,get);Q(wrapper,thing);Q(0x4ae5078,0x2f4c2c0);Q(0x4a4cb40,false);Q(0x4ae50b8,false);Q(0x4b2a150,false);Q(ctl,vt);Q(vt+0xf8,false);Q(cand+0xc8,0x20d000)
 for off,val in [(0x252,1),(0x253,0),(0x254,0),(0x25a,1),(0x262,1),(0x26c,0),(0x26d,1)]:B(t+off,val)
 trace=[]
 def hook(uc,a,n,d):
  trace.append(a)
  if a==get:uc.reg_write(UC_ARM64_REG_X0,wrapper)
  if a==false:uc.reg_write(UC_ARM64_REG_W0,0)
 u.hook_add(UC_HOOK_CODE,hook)
 for r,v in [(UC_ARM64_REG_X0,c),(UC_ARM64_REG_X1,s),(UC_ARM64_REG_X2,h),(UC_ARM64_REG_SP,0x30fff0),(UC_ARM64_REG_LR,ret)]:u.reg_write(r,v)
 
 try:u.emu_start(0x2f4b7a0,ret,count=10000)
 except Exception as e:raise RuntimeError(str(e)+" at "+hex(u.reg_read(UC_ARM64_REG_PC))+str([hex(a)for a in trace[-7:]]))
 return dict(actorType=kind,sameCamp=sameCamp,sameAttackerPointerAndGeneration=selfActor,controllerState=state,rejected=bool(u.reg_read(UC_ARM64_REG_W0)))
