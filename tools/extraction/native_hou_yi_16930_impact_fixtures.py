"""Original16930 impact amount/growth/duration and conditional prefix fixtures."""
import ast,struct,types
from elftools.elf.elffile import ELFFile
from unicorn import *
from unicorn.arm64_const import *
from build_native_hou_yi_s2_slow import ROOT,REF,data,lib,generic
with lib.open('rb')as f:
 e=ELFFile(f);rs={r['r_offset']:r['r_addend']for s in e.iter_sections()if s.name=='.rela.dyn'for r in s.iter_relocations()}
raw=data;ref=REF;rels=rs
src=(ROOT/'tools/extraction/build_native_arthur_s1_combat.py').read_text();node=next(n for n in ast.parse(src).body if isinstance(n,ast.FunctionDef)and n.name=='percent_fixture');code=ast.get_source_segment(src,node).replace('10000 if mode==0 else 0','12000',1).replace('10000 if mode==0 else 0','0',1);ns=globals().copy();exec(code,ns);ordinary_amount=ns['percent_fixture']

def amount(flat,extraAD):return ordinary_amount(10000,10000,extraAD,9999,True,0,flat)

def growth(rank,plus,coefficient,execution_slot=3):
 src=(ROOT/'tools/extraction/native_arthur_s1_charged_fixtures.py').read_text();node=next(n for n in ast.parse(src).body if isinstance(n,ast.FunctionDef)and n.name=='growth_fixture');code=ast.get_source_segment(src,node).replace('old=base.old;','old=shim;').replace('B(row+0x39b,2)',f'B(row+0x39b,0);ctx=0x206000;Q(ssf+0x30,ctx);W(ssf+0x38,7);W(ctx+0xc,7);W(ctx+0xc8,{execution_slot})').replace('(old.UC_ARM64_REG_W1,65)',f'(old.UC_ARM64_REG_W1,{coefficient})');ns=globals().copy();ns['shim']=types.SimpleNamespace(**globals());exec(code,ns);r=ns['growth_fixture'](rank,plus);r.pop('baseline325PlusGrowth');return dict(executionSlotC8=execution_slot,coefficient=coefficient,**r)

def duration_from_row(row):
 src=(ROOT/'tools/extraction/build_native_angela_s2_initial_control.py').read_text();node=next(n for n in ast.parse(src).body if isinstance(n,ast.FunctionDef)and n.name=='duration');ns=globals().copy();ns['row']=row;exec(ast.get_source_segment(src,node),ns);return ns['duration']()
def scale_control(value):
 src=(ROOT/'tools/extraction/build_native_angela_s2_initial_control.py').read_text();node=next(n for n in ast.parse(src).body if isinstance(n,ast.FunctionDef)and n.name=='setduration');code=ast.get_source_segment(src,node).replace('1500','2000');ns=globals().copy();exec(code,ns);return ns['setduration'](value)

def conditional_prefix(delta,now,publish):
 src=(ROOT/'tools/extraction/build_native_angela_s2_conditional_lifecycle.py').read_text();node=next(n for n in ast.parse(src).body if isinstance(n,ast.FunctionDef)and n.name=='emulate');code=ast.get_source_segment(src,node)
 code=code.replace('ACTIVE=[8,9,10,11,14,17,18,19,20,21,23];results={8:0x3000100}','ACTIVE=[4,8,9,11,12,13,14,15,16,17,19];results={4:0x3000100}').replace('W(A+0x1ac,24);W(A+0x244,24)','W(A+0x1ac,20);W(A+0x244,20)').replace('range(24)','range(20)').replace('if i==8:', 'if i==4:').replace('if i!=8:', 'if i!=4:').replace('W(tp+0xc,8)','W(tp+0xc,4)').replace('if i in [8,14,17,18]:','if i in [4,8,11]:').replace('3000 if i in[10,14,17,18]else 0','2500 if i==8 else 500 if i==11 else 0').replace('if i in [2,3,5,8]:','if i in [1,3,4,5,6,18]:').replace('results[8]=','results[4]=').replace('if i in[19,20,21,23]:','if i in[12,13,14,15,16,19]:').replace('{19:2,20:3,21:5,22:6,23:8}','{12:1,13:3,14:4,15:5,16:6,19:18}').replace('TRACKS+10*0x100+0x68','TRACKS+8*0x100+0x68').replace('for i in [2,3,5,6,8,10,11,14,17,18]','for i in [1,3,4,5,6,8,9,11,18]').replace("'retainedDependency8':results[8]&1", "'retainedDependency4':results[4]&1")
 ns=globals().copy();exec(code,ns);return ns['emulate'](delta,now,publish)
