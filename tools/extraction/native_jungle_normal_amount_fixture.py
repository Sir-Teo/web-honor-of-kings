"""Original complete ordinary normal calculator, AD-only source record prepared."""
from pathlib import Path
import ast,struct,sys
from unicorn import *
from unicorn.arm64_const import *
ROOT=Path(__file__).resolve().parents[2];REF=Path('/Users/teodev/Developer/hok-reference');sys.path.insert(0,str(REF/'recovered/angela-s3-particle-transform'))
from core_code import data,rel
s=(ROOT/'tools/extraction/build_native_arthur_s1_combat.py').read_text();node=next(n for n in ast.parse(s).body if isinstance(n,ast.FunctionDef)and n.name=='percent_fixture');fn=ast.get_source_segment(s,node).replace('def percent_fixture(maximum,current,extraAD=0,d4=0,enabled=False,mode=1,flat=1):','def run(physical,coefficient):\n maximum,current,extraAD,d4,enabled,mode,flat=10000,10000,0,0,False,0,0').replace('u.mem_write(OWNER+0xa1,bytes([int(enabled)]));','W(P+0x74,physical);W(P+0x108,coefficient);W(P+0x16c,0);u.mem_write(OWNER+0xa1,bytes([int(enabled)]));')
ns=dict(globals(),ref=REF,raw=data,rels=rel);exec(fn,ns);run=ns['run']
