"""Parameterized original MoveActor kernels for U1 Move9. No old builder execution."""
import ast,inspect,json,struct
from functools import lru_cache
from pathlib import Path
from unicorn import *
from unicorn.arm64_const import *
from build_native_hou_yi_s2_slow import ROOT,REF,sha,data
O=ROOT/'public/reference/native-combat';g=json.loads((O/'arthur-16630.json').read_text());u1=next(p for p in g['programs']if p['key']=='93e986ef6115390c');ultimateTrack=u1['tracks'][9]
base=bytearray((REF/'recovered/arthur-solo/projection-constants-1029-ah/move12-template-data.bin').read_bytes())
# Preserve exact shared class/default fields; overlay every serialized U1 Move9
# field at its authenticated native schema offset, rather than changing a name.
for prop in ultimateTrack['events'][0]['properties']:
 a=prop['nativeFieldOffset'];v=prop['value'];typ=prop['nativeType']
 if typ=='int32':struct.pack_into('<i',base,a,v)
 elif typ=='bool':base[a]=int(v)
 else:raise ValueError((prop['name'],typ))
template=bytes(base)
@lru_cache(None)
def prefix(name,marker,replacements=()):
 path=ROOT/'tools/extraction'/name;s=path.read_text().split(marker)[0]
 for a,b in replacements:s=s.replace(a,b)
 ns={'__file__':str(path)};exec(s,ns);return ns

def initial(source,target):
 import build_native_arthur_move12_enter as old
 s=inspect.getsource(old.initial_target_fixture).replace('def initial_target_fixture(source,target):','def f(source,target):').replace('-1500','-1000').replace('(C+0x28,30000)','(C+0x28,25000)').replace('14500','16000');ns=vars(old).copy();ns['template']=template;exec(s,ns);return ns['f'](source,target)
def zero(source,target):
 import build_native_arthur_move12_enter_extensions as old
 s=inspect.getsource(old.zero_fixture).replace('def zero_fixture(source,target):','def f(source,target):').replace('-1500','-1000').replace('(C+0x28,30000)','(C+0x28,25000)').replace('14500','16000');ns=vars(old).copy();ns['template']=template;exec(s,ns);return ns['f'](source,target)
def step(direction,dt,locked=False,clamp=True):
 if locked:
  ns=prefix('build_native_arthur_locked_step.py','fixtures=[',(('W(C+0x28,30000)','W(C+0x28,25000)'),));r=ns['fixture'](direction,dt)
 else:
  ns=prefix('build_native_arthur_s1_dash_step.py','fixtures=[',(('W(C+0x28,30000)','W(C+0x28,25000)'),));r=ns['fixture'](direction,dt,clamp)
 r['speed28']=25000;return r
@lru_cache(None)
def protection():return prefix('build_native_arthur_move12_protection.py',"fixtures={'lock':",(('W(C+0x194,14500)','W(C+0x194,16000)'),))
def optimized(current,requested,mode):
 ns=prefix('build_native_arthur_optimized_search.py','fixtures=[', (('[H,R,C,S,2200,0]','[H,R,C,S,1000,0]'),));return ns['fixture'](current,requested,mode)
def estimate(distance):
 u=Uc(UC_ARCH_ARM64,UC_MODE_ARM)
 for p in[0x3812000,0x4b4a000,0x100000,0x200000,0x201000,0x300000]:u.mem_map(p,4096)
 u.mem_write(0x3812090,data(0x3812090,0x180));ret=0x100000;no=ret+16
 for a in[ret,no]:u.mem_write(a,bytes.fromhex('c0035fd6'))
 Q=lambda a,v:u.mem_write(a,struct.pack('<Q',v));W=lambda a,v:u.mem_write(a,struct.pack('<I',v&0xffffffff));Q(0x200000,0x201000);W(0x200028,25000);W(0x200038,distance);Q(0x4b4af98,no)
 def hook(c,a,n,d):
  if a==no:c.reg_write(UC_ARM64_REG_W0,0)
 u.hook_add(UC_HOOK_CODE,hook)
 for r,v in[(UC_ARM64_REG_X0,0x200000),(UC_ARM64_REG_SP,0x300f00),(UC_ARM64_REG_LR,ret)]:u.reg_write(r,v)
 u.emu_start(0x3812090,ret,count=1000)
 rd=lambda a:struct.unpack('<i',u.mem_read(a,4))[0]
 return dict(distance38=distance,speed28=25000,remaining19c=rd(0x20019c),initial1a0=rd(0x2001a0))
def publication(completed):
 path=ROOT/'tools/extraction/build_native_arthur_move12_zero_leave.py';src=path.read_text();tree=ast.parse(src);node=next(n for n in tree.body if isinstance(n,ast.FunctionDef)and n.name=='fixture');s=ast.get_source_segment(src,node).replace('def fixture(validActor=True):','def f(validActor=True):').replace("put(C+0x1a4,b'\\1\\1')",f"put(C+0x1a4,bytes([{int(completed)},1]))").replace('[0x2af3474,0x381f920]','[0x2af3474]').replace('completed1a4=True',f'completed1a4={completed}')
 ns=globals().copy();exec(s,ns);return ns['f']()
def root_rate_tail(p18,n27,aux):
 path=ROOT/'tools/extraction/build_native_arthur_charged_action_rate.py';src=path.read_text();node=next(n for n in ast.parse(src).body if isinstance(n,ast.FunctionDef)and n.name=='tail');s=ast.get_source_segment(src,node);ns=globals().copy();row=g['skillTableRow'];table=(REF/'volume-0/d98d347e2b0c0ac5.bin').read_bytes();off=row['sourceByteOffset'];raw=table[off:off+1088];assert sha(raw)==row['rowSha256'] and raw[0x158]==0;ns.update(rowraw=raw,read=data);exec(s,ns);return ns['tail'](p18,n27,aux)
def setup():
 ns=prefix('build_native_arthur_s1_offset_producer.py','fixtures=[')
 s=ast.get_source_segment((ROOT/'tools/extraction/build_native_arthur_s1_offset_producer.py').read_text(),next(n for n in ast.parse((ROOT/'tools/extraction/build_native_arthur_s1_offset_producer.py').read_text()).body if isinstance(n,ast.FunctionDef)and n.name=='fixture'))
 s=s.replace('def fixture(distance,gate,speed):','def f(distance,gate,speed):').replace('W(T+0xd4,speed)','W(T+0xd4,speed);W(T+0xbc,16000)').replace('raw(a,n))','raw(a,n))').replace("u.mem_write(a,raw(a,n))", "u.mem_write(a,raw(a,n))").replace("for _,a,n in ranges:u.mem_write(a,raw(a,n))", "for _,a,n in ranges:u.mem_write(a,raw(a,n))\n u.mem_write(0x380b914,raw(0x380b914,0x90))").replace('0x380b914,count','0x380b9a4,count').replace("'contextSpeed28':R(C+0x28)","'contextSpeed28':R(C+0x28),'maxDistance194':R(C+0x194)")
 own=ns.copy();exec(s,own);return own['f'](-1000,-1000,25000)
def flags():
 import build_native_arthur_move12_enter_extensions as old
 ns=vars(old).copy();ns['template']=template;exec(inspect.getsource(old.setup_fixture),ns);return ns['setup_fixture']()
