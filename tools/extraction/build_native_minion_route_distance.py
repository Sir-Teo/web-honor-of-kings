#!/usr/bin/env python3
"""Original route-distance wrapper, mutable waypoint selection and projection."""
from pathlib import Path
import hashlib,json,math,struct,sys
ROOT=Path(__file__).resolve().parents[2];REF=Path('/Users/teodev/Developer/hok-reference')
sys.path[:0]=[str(ROOT/'tools/extraction'),str(REF/'recovered')]
from angela_death_static import read,cs,p as binary
from native_source_thunk import source_relocations,resolve,ELF
from native_minion_waypoint_fixture import fixture,CODE,DISTANCE_CODE,DISTANCE_WRAPPER_CELL
sha=lambda b:hashlib.sha256(b).hexdigest()
assert sha(binary.read_bytes())=='6af82b5f4baaf6cf86140dd25f5cfceb943c2ab9b81af5569da53abb2f481d40'
paths=['native-minion-behavior/profile.json','native-minion-behavior/waypoints.json','native-combat/movement-arithmetic.json']
behavior,waypoints,_movement=[json.loads((ROOT/'public/reference'/s).read_bytes())for s in paths]
name='GetDistanceByRouteWay';pc=0x3730af4;wrapper=0x373915c
table=struct.unpack('<256I',(ROOT/'public/reference/native-jungle-combat/xml-method-crc-table.bin').read_bytes())
v=0xffffffff;b=name.encode()
for c in b+bytes([len(b)]):v=table[(v^c)&255]^(v>>8)
raw=read(pc-0x60,0x70);constant=None;page=None;joined=None
for i in cs.disasm(raw,pc-0x60):
 if i.mnemonic=='adrp'and i.op_str.startswith('x1, #'):page=int(i.op_str.split('#')[1],0)
 if i.mnemonic=='add'and i.op_str.startswith('x1, x1, #')and page is not None:
  a=page+int(i.op_str.split('#')[1],0)
  if 0x2000000<=a<0x4800000:joined=a
 if i.op_str.startswith('w1, #'):
  imm=int(i.op_str.split('#')[1].split(',')[0],0)
  if i.mnemonic=='mov':constant=imm
  elif i.mnemonic=='movk'and constant is not None:constant=(constant&65535)|(imm<<16)
 if i.address==pc:break
assert constant==v and joined==wrapper
assert all(any(name+'()'in m['expression']for m in p['methodExpressions'])for p in behavior['programs'].values())
binding=dict(hash=v,constantRva=hex(pc),registrationRva=hex(pc-0x60),registrationBytesHex=raw.hex(),sourceThunk=resolve(wrapper))
relocs=source_relocations();cells=[DISTANCE_WRAPPER_CELL,0x4b2aa50,0x4acb0a8,0x4bf1470,0x4bf1478,0x4bf13a0]
dispatch={hex(c):hex(relocs[c][1])for c in cells};assert dispatch[hex(DISTANCE_WRAPPER_CELL)]=='0x2d0a5a4'
i32=lambda v:(v+2**31)%2**32-2**31
i64=lambda v:(v+2**63)%2**64-2**63
def divide(a,b):return abs(a)//abs(b)*(1 if(a<0)==(b<0)else-1)
def projection(p,a,b):
 dx,dz=i32(b[0]-a[0]),i32(b[2]-a[2]);px,pz=i32(p[0]-a[0]),i32(p[2]-a[2]);n=i64(px*dx+pz*dz)
 if n<=0:return a.copy()
 d=i64(dx*dx+dz*dz)
 if n>=d:return b.copy()
 out=[]
 for x,y in zip(a,b):
  product=i64(n*i32(y-x));sign=1 if(product<0)==(d<0)else-1
  out.append(i32(x+divide(i64(product+sign*divide(d,2)),d)))
 return out
fixtures=[]
def add(position,points,index=0,speed=3000,default_squared=99999,fraction_default=1):
 f=fixture(position,points,index,speed,default_squared,route_distance=True,fraction_default=fraction_default)
 assert f['current']==f['output']==points[f['selectedIndex']]
 assert f['previous']==points[max(0,f['selectedIndex']-1)]
 assert f['measuredPosition']==position
 projected=projection(position,f['previous'],f['current']);assert f['projection']==projected,f
 squared=i64(sum(i32(x-y)**2 for x,y in zip(position,projected)));distance=i32(math.isqrt(squared))if squared>0 else 0
 assert f['distanceRaw']==distance,f
 fixtures.append(f);return f
for old in waypoints['fixtures']:
 f=add(old['position'],old['points'],old['index'],old['baseSpeedRaw'],old['defaultArrivalSquared'])
 assert f['selectedIndex']==old['selectedIndex']and f['referenceCounts']==old['referenceCounts']
for y,z in [(0,9999),(0,10000),(0,10001),(10000,1),(10000,141),(10000,142),(-10000,-142)]:add([10000,y,z],[[0,0,0],[20000,0,0]],index=1)
add([10000,0,200],[[0,0,0],[10000,0,0],[10000,0,10000]])
add([-1500,0,-10000],[[0,0,0],[10000,0,0]])
add([3000,4000,0],[[0,0,0]])
for a,b,p in [([0,0,0],[2,1,0],[1,0,0]),([0,0,0],[2,-1,0],[1,0,0]),([2,1,0],[0,0,0],[1,0,0]),([2,-1,0],[0,0,0],[1,0,0]),([0,0,0],[3,7,4],[1,100,1]),([0,0,0],[3,-7,4],[1,-100,1])]:add(p,[a,b],index=1,speed=0)
for default in [0,1,-1,2**63-1]:
 for p in [[0,5000,0],[1,5000,1]]:add(p,[[0,1000,0],[0,2000,0]],index=1,fraction_default=default)
for p in [[-2147483648,2147483647,2147483647],[2147483647,-2147483648,-2147483648],[0,0,0]]:
 add(p,[[-2147483648,0,-2147483648],[2147483647,2147483647,2147483647]],index=1)
code=[]
for a,n in CODE+DISTANCE_CODE:
 raw=read(a,n);code.append(dict(rva=hex(a),length=n,bytesHex=raw.hex(),sha256=sha(raw),instructions=[dict(rva=hex(i.address),op=i.mnemonic,args=i.op_str)for i in cs.disasm(raw,a)]))
result=dict(schemaVersion=1,binarySha256=sha(binary.read_bytes()),relocationImageSha256=sha(ELF.read_bytes()),
 authority='Complete original registered route-distance wrapper/body, current waypoint getter, finite next/previous lookups, projection/fraction and square-root consumers execute offline. Profiling and packed-position producer are declared stubs; no live invocation.',
 dependencies=[dict(url='/reference/'+s,sha256=sha((ROOT/'public/reference'/s).read_bytes()))for s in paths],methodBinding=binding,dispatch=dispatch,code=code,fixtures=fixtures,
 contract=dict(order='GetRouteCurWaypointPos may advance up to two nodes first. The previous-node getter then uses the UPDATED index; at index0 or absent previous node it returns the cached current goal. The distance call therefore mutates waypoint state even during pursuit.',
 fraction='43510ec computes signed64 dot(P-A,B-A) and squared(B-A), using signed32 XZ subtractions only. Numerator<=0 selects A; numerator>=denominator selects B. Interior projection interpolates XYZ with source signed-nearest rounding, including int32/int64 wrap.',
 distance='2d0a5a4 subtracts projected XYZ from actor XYZ with signed32 wrap, sums signed64 squares and calls434f9f0. Signed sums below1 return0; otherwise floor square root is returned as int32.',
 boundary='Authored Greater10000 tests the integer floor distance. Equality survives. For a flat segment, perpendicular components(10000,141) floor to10000, while(10000,142) floor to10001; squared distance merely greater than100000000 is insufficient.',
 defaultProjectionDenominator='The fraction helper reads singleton4bf8158+8. Fixtures prepare varied values. Nonzero XZ denominator overwrites it; zero XZ produces numerator0 and returns A before using the denominator. No current singleton value is claimed.',
 stubs=['Profiling no-op','Actor packed-position producer returns the prepared common-cell point','Finite valid generation7 route/cache and ordinary movement base are prepared','Fraction singleton denominator is prepared; tested values do not affect the result'],
 scope='Prepared finite valid generation7 route/cache, common cell0, actor/point handles and ordinary movement base. Full BT scheduling, retention state and movement/abort policy remain separate.'),
 limits=['No persistent Game target or native BT scheduling change is made by this authoring.','The pure helper models the arithmetic tail; its caller must execute waypoint advancement before supplying the selected previous/current pair.','Current property/cache installation, cross-cell transforms, looping routes, native override state, full route reassignment and invalid-route factory paths remain separate.','Projection uses XZ to choose its fraction and interpolates XYZ; do not replace it with a nearest3D-segment projection.'])
path=ROOT/'public/reference/native-minion-behavior/route-distance.json';data=(json.dumps(result,indent=2)+'\n').encode();changed=not path.exists()or path.read_bytes()!=data
if changed:path.write_bytes(data)
print(json.dumps(dict(sha256=sha(data),bytes=len(data),fixtures=len(fixtures),written=int(changed))))
