"""New16930 original full-layout MoveType2 prepared fixtures. No live target."""
import ast,struct
from elftools.elf.elffile import ELFFile
from unicorn import *
from unicorn.arm64_const import *
from build_native_hou_yi_s2_slow import ROOT,REF,data,lib
with lib.open('rb')as f:
 e=ELFFile(f);rs={r['r_offset']:r['r_addend']for s in e.iter_sections()if s.name=='.rela.dyn'for r in s.iter_relocations()}
source=(ROOT/'tools/extraction/build_native_angela_s2_pool_motion.py').read_text();tree=ast.parse(source);node=next(n for n in tree.body if isinstance(n,ast.FunctionDef)and n.name=='emulate');code=ast.get_source_segment(source,node).replace('W(COMP+0x1ec,1000)','W(COMP+0x1ec,17500)');ns=globals().copy();ns['read']=data;exec(code,ns);motion=ns['emulate']

def constructor_direct_zero_fields():
 u=Uc(UC_ARCH_ARM64,UC_MODE_ARM)
 for a in[0x288f000,0x102b000,0x200000]:u.mem_map(a,4096)
 u.mem_write(0x288f190,data(0x288f190,0x64));u.mem_write(0x200000,bytes([0xa5])*0x200);u.reg_write(UC_ARM64_REG_X19,0x200000);u.reg_write(UC_ARM64_REG_Q0,0);u.reg_write(UC_ARM64_REG_Q1,0);u.reg_write(UC_ARM64_REG_Q2,0);u.reg_write(UC_ARM64_REG_X10,0x102b000);u.reg_write(UC_ARM64_REG_X9,0x200000)
 u.emu_start(0x288f190,0x288f1f4,count=80)
 b=bytes(u.mem_read(0x200000,0x170));return dict(fields={hex(o):b[o]for o in range(0x128,0x15d)},acceleration=struct.unpack_from('<i',b,0xe4)[0],speedLimit=struct.unpack_from('<i',b,0xe8)[0],gravity=struct.unpack_from('<i',b,0xec)[0],referenceDirActorId=struct.unpack_from('<i',b,0xf4)[0],qualifications='Bounded original direct-zero/one stores only; q1/q2 initializer literals excluded/preparedzero and not asserted as source field values.')

def query_cadence(kind,times):
 src=(ROOT/'tools/extraction/build_native_angela_s2_collision.py').read_text();node=next(n for n in ast.parse(src).body if isinstance(n,ast.FunctionDef)and n.name=='cadence');code=ast.get_source_segment(src,node).replace('def cadence(kind,times):','def f(kind,times):').replace("30 if kind=='missile'else 500",'66'if kind=='flight'else'1000');ns=globals().copy();exec(code,ns);return ns['f'](kind,times)
def release_tick(current):
 src=(ROOT/'tools/extraction/build_native_hou_yi_passive_zero_startup.py').read_text();node=next(n for n in ast.parse(src).body if isinstance(n,ast.FunctionDef)and n.name=='fixture');code=ast.get_source_segment(src,node).replace('actionLength if duration else 1000','actionLength');ns=globals().copy();exec(code,ns);return ns['fixture'](False,current,300,0,1200)
