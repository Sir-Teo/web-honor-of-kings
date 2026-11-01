"""Original ordinary waypoint getter and native next-node lookup, prepared route."""
import struct
from unicorn import UC_HOOK_CODE
from unicorn.arm64_const import *
from native_jungle_bt_sequence_fixture import machine
from angela_death_static import read
from native_source_thunk import decode_thunk
CODE=[(0x3739124,0x1c),(0x2d09c58,0x68),(0x3592f28,0x69c),(0x2cb7c18,0x224),(0x3802584,0x10),(0x40d46cc,0xc),(0x379f544,0x38),(0x3593d24,0x24)]
DISTANCE_CODE=[(0x373915c,0xc),(0x2d0a5a4,0x114),(0x3593c68,0xbc),(0x2cb7e3c,0x218),(0x4350ff0,0xfc),(0x43510ec,0x58),(0x434f9f0,0x4c)]
DISTANCE_WRAPPER_CELL=decode_thunk(0x373915c,read(0x373915c,12))
assert DISTANCE_WRAPPER_CELL is not None
def fixture(position,points,index=0,speed=3000,default_squared=99999,diagnose=False,route_distance=False,fraction_default=1):
 assert points and 0<=index<len(points)
 u,W,Q,I=machine();agent,ctrl,actor,movement,route,vector,stack,stop,stubs,arrival=[0x1b000000+i*4096 for i in range(10)]
 for a in [agent,ctrl,actor,movement,route,vector,stack,stop,stubs,arrival]:W(a,bytes(4096))
 Q(agent+0x108,ctrl);Q(ctrl+0x10,actor);Q(actor+0x140,movement);Q(actor+0x250,actor+0x300)
 W(actor+0x300,struct.pack('<iiiBB2x',*position,0,0));I(movement+0xc0,((speed&0xffffffff)>>19)|((speed&0xffffffff)<<13));Q(ctrl+0x1f8,route);I(ctrl+0x200,7);I(route+0xc,7)
 Q(route+0x40,vector);I(route+0x5c,len(points));W(route+0x60,b'\0');nodes=[]
 for i,p in enumerate(points):
  node=0x1c000000+i*0x10000;obj=node+0x1000;point=node+0x2000
  for a in [node,obj,point]:W(a,bytes(4096))
  I(node+8,100);I(node+0xc,7);I(node+0x30,i);Q(node+0x10,obj);Q(obj+0x18,point)
  W(point+0x1c,struct.pack('<iiiBB2x',*p,0,0));Q(vector+i*24,node);I(vector+i*24+8,7);nodes.append(node)
 Q(ctrl+0x210,nodes[index]);I(ctrl+0x218,7);W(ctrl+0x228,struct.pack('<iiiBB2x',*points[index],0,0));I(arrival,default_squared);Q(0x4d6d6e8,arrival)
 for cell,pc in [(0x4acecc8,0x2d09c58),(0x4b2aa30,0x3592f28),(0x4acb098,0x2cb7c18),(0x4b4a728,0x3802584),(0x4bdadb0,0x40d46cc),(0x4b43060,0x379f544)]:Q(cell,pc)
 for a,n in CODE:W(a,read(a,n))
 if route_distance:
  Q(DISTANCE_WRAPPER_CELL,0x2d0a5a4)
  for cell,pc in [(0x4b2aa50,0x3593c68),(0x4acb0a8,0x2cb7e3c),(0x4bf1470,0x4350ff0),(0x4bf1478,0x43510ec),(0x4bf13a0,0x434f9f0)]:Q(cell,pc)
  for a,n in DISTANCE_CODE:W(a,read(a,n))
  # The ratio helper reads this denominator default before overwriting it for
  # nonzero XZ segments. For a zero XZ segment, numerator0 selects endpoint A
  # before any denominator comparison/division, independently of this value.
  Q(0x4bf8158,arrival+0x100);Q(arrival+0x108,fraction_default&0xffffffffffffffff)
 log=stubs;point=stubs+16;W(log,bytes.fromhex('c0035fd6'));W(point,bytes.fromhex('c0035fd6'));Q(0x4a4e9c8,log);Q(0x4b523f8,point)
 trace=[];segment=[];projection=[]
 def hook(c,a,n,_):
  if a==point:c.reg_write(UC_ARM64_REG_X0,actor+0x300)
  if route_distance and a==0x4350ff0:
   segment.extend([list(struct.unpack('<iii',u.mem_read(c.reg_read(r),12)))for r in [UC_ARM64_REG_X0,UC_ARM64_REG_X1,UC_ARM64_REG_X2]])
  if route_distance and a==0x2d0a67c:
   projection.extend(struct.unpack('<iii',struct.pack('<QI',c.reg_read(UC_ARM64_REG_X0),c.reg_read(UC_ARM64_REG_W1))))
  if diagnose and a in [0x35933a4,0x3593404,0x3593458,0x3593494,0x35934a8,0x35934b8,0x35934c0,0x3593548]:
   trace.append(dict(pc=hex(a),registers={str(i):c.reg_read(UC_ARM64_REG_X0+i)for i in [0,8,9,10,23,24,25,26,27,28]}))
 u.hook_add(UC_HOOK_CODE,hook)
 for reg,v in [(UC_ARM64_REG_X0,agent),(UC_ARM64_REG_SP,stack+0xff0),(UC_ARM64_REG_LR,stop)]:u.reg_write(reg,v)
 try:
  u.emu_start(0x373915c if route_distance else 0x3739124,stop,count=5000)
  assert u.reg_read(UC_ARM64_REG_PC)==stop
 except Exception as e:raise RuntimeError(f'native waypoint pc={u.reg_read(UC_ARM64_REG_PC):x}')from e
 x0=u.reg_read(UC_ARM64_REG_X0);x1=u.reg_read(UC_ARM64_REG_X1)
 output=struct.unpack('<iii',u.mem_read(ctrl+0x228,12)if route_distance else struct.pack('<QI',x0,x1&0xffffffff));selected=struct.unpack('<Q',u.mem_read(ctrl+0x210,8))[0]
 before=struct.unpack('<Q',u.mem_read(ctrl+0x210,8))[0]
 for reg,v in [(UC_ARM64_REG_X0,ctrl),(UC_ARM64_REG_SP,stack+0xff0),(UC_ARM64_REG_LR,stop)]:u.reg_write(reg,v)
 u.emu_start(0x3593d24,stop,count=32)
 assert before==struct.unpack('<Q',u.mem_read(ctrl+0x210,8))[0]
 result=dict(position=position,points=points,index=index,baseSpeedRaw=speed,defaultArrivalSquared=default_squared,output=list(output),selectedIndex=nodes.index(selected),waypointValid=bool(u.reg_read(UC_ARM64_REG_W0)),routeFinished=bool(u.mem_read(ctrl+0x525,1)[0]),referenceCounts=[struct.unpack('<I',u.mem_read(n+8,4))[0]for n in nodes])
 if route_distance:
  assert len(segment)==3 and len(projection)==3
  result.update(distanceRaw=struct.unpack('<i',struct.pack('<I',x0&0xffffffff))[0],projection=projection,previous=segment[0],current=segment[1],measuredPosition=segment[2],defaultProjectionDenominator=fraction_default)
 if diagnose:result['trace']=trace
 return result
if __name__=='__main__':
 import json
 for p in [[0,0,0],[-1499,0,0],[-1500,0,0],[-1501,0,0],[500,0,500]]:print(json.dumps(fixture(p,[[0,0,0],[10000,0,0]])))
