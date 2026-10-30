"""Prepared original ultimate damage/growth stages; offline target-free."""
import ast,inspect,struct
from pathlib import Path
from build_native_hou_yi_s2_slow import ROOT,REF,data,lib
from unicorn import *
from unicorn.arm64_const import *
from elftools.elf.elffile import ELFFile
with lib.open('rb')as f:
 e=ELFFile(f);rels={r['r_offset']:r['r_addend']for s in e.iter_sections()if s.name=='.rela.dyn'for r in s.iter_relocations()}
raw=data;ref=REF
text=(ROOT/'tools/extraction/build_native_arthur_s1_combat.py').read_text();tree=ast.parse(text);n=next(n for n in tree.body if isinstance(n,ast.FunctionDef) and n.name=='percent_fixture');n=ast.parse(ast.get_source_segment(text,n).replace('10000 if mode==0 else 0','0')).body[0];exec(compile(ast.Module(body=[n],type_ignores=[]),'<retained original amountfixture>','exec'))
from native_arthur_s1_charged_fixtures import growth_fixture

def slot3_growth(rawRank,plusOne,coefficient):
 s=inspect.getsource(growth_fixture).replace('def growth_fixture(raw_slot_rank,plus_one=False):','def f(raw_slot_rank,plus_one=False):').replace('B(row+0x39b,2)','B(row+0x39b,4)').replace('(old.UC_ARM64_REG_W1,65)',f'(old.UC_ARM64_REG_W1,{coefficient})')
 import native_arthur_s1_charged_fixtures as original
 ns=vars(original).copy();exec(s,ns);r=ns['f'](rawRank,plusOne);r.pop('baseline325PlusGrowth');r['coefficient']=coefficient;return r
def sector3500():
 source=(ROOT/'tools/extraction/build_native_hou_yi_s2_sector.py').read_text().split('fixtures=[];boundaryFixtures=[]')[0]
 ns={'__file__':str(ROOT/'tools/extraction/build_native_hou_yi_s2_sector.py')};exec(source,ns);put,packet,run,u=[ns[k]for k in ['put','packet','run','u']];S,H,T,F=[ns[k]for k in ['SECTOR','HANDLE','SPHERE','FORWARD']];out=[]
 for forward in [(0,0,1000),(600,0,800)]:
  u.mem_write(S,bytes(0x200));put(S+0x84,'<iiiii',3500,0,360,0,10000);put(S+0xa5,'<B',1);put(S+0xb5,'<B',1);packet(S+0x48,(0,2500,0));packet(F,forward);run(0x3890a08,S,S+0x48,F)
  for p,r in [((0,2500,0),0),((3499,2500,0),0),((3500,2500,0),0),((3849,2500,0),350),((3850,2500,0),350),((0,7850,0),350),((0,7849,0),350),((0,2500,-3000),0),((0,2500,-3000),10),((0,25000,0),350)]:
   packet(T+0x48,p);put(T+0x88,'<i',r);put(H,'<Q',T);out.append(dict(forwardRaw=forward,sectorCenterRaw=[0,2500,0],targetCenterRaw=p,targetRadius=r,overlap3D=bool(run(0x388e760,S,H)),overlap2D=bool(run(0x388e9dc,S,H))))
 return out
def field_cadence(track,times):
 source=(ROOT/'tools/extraction/build_native_angela_s2_collision.py').read_text();n=next(x for x in ast.parse(source).body if isinstance(x,ast.FunctionDef)and x.name=='cadence');s=ast.get_source_segment(source,n).replace('def cadence(kind,times):','def f(kind,times):').replace("30 if kind=='missile'else 500",f"30 if kind=='missile'else {1000 if track=='knockup'else 100}")
 ns=globals().copy();exec(s,ns);r=ns['f'](track,times);r['track']=track;return r
