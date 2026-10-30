"""Original pure XYZ rescale for selected15k monster Move0 requested steps."""
from pathlib import Path
import ast,struct,sys
from unicorn import *
from unicorn.arm64_const import *
ROOT=Path(__file__).resolve().parents[2];REC=Path('/Users/teodev/Developer/hok-reference/recovered');sys.path.insert(0,str(REC/'angela-s3-particle-transform'))
from core_code import data
s=(ROOT/'tools/extraction/build_native_basic_attack_spatial_step.py').read_text();node=next(n for n in ast.parse(s).body if isinstance(n,ast.FunctionDef)and n.name=='native');exec(ast.get_source_segment(s,node))
def fixture(origin,dest,dt):
 d=[b-a for a,b in zip(origin,dest)];length=15000*dt//1000;arrival=length*length>=d[0]*d[0]+d[2]*d[2];q=native(d,length);return dict(positionRaw=origin,resolvedDestinationRaw=dest,deltaActionMs=dt,distanceRaw=length,arrivalCandidate=arrival,requestedPositionRaw=dest if arrival else[a+b for a,b in zip(origin,q)])
