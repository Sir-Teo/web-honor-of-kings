#!/usr/bin/env python3
"""Recover ordinary finite waypoint advancement with whole original getters."""
from pathlib import Path
import hashlib,json,struct,sys,itertools
ROOT=Path(__file__).resolve().parents[2];REF=Path('/Users/teodev/Developer/hok-reference')
sys.path[:0]=[str(ROOT/'tools/extraction'),str(REF/'recovered')]
from angela_death_static import read,cs,p as binary
from native_source_thunk import source_relocations,resolve,ELF
from native_minion_waypoint_fixture import fixture,CODE
sha=lambda b:hashlib.sha256(b).hexdigest()
assert sha(binary.read_bytes())=='6af82b5f4baaf6cf86140dd25f5cfceb943c2ab9b81af5569da53abb2f481d40'
paths=['native-minion-behavior/profile.json','native-entities/wave-profile.json','native-entities/minion-stat-profile.json','native-combat/initial-movement-speed.json','native-entities/wave-scheduler/proof.json']
source=[json.loads((ROOT/'public/reference'/s).read_bytes())for s in paths];behavior,waves,stats,_speedProof,waveProof=source
crc=struct.unpack('<256I',(ROOT/'public/reference/native-jungle-combat/xml-method-crc-table.bin').read_bytes())
def hashname(name):
 b=name.encode();v=0xffffffff
 for c in b+bytes([len(b)]):v=crc[(v^c)&255]^(v>>8)
 return v
bindings={}
for name,pc,target in [('GetRouteCurWaypointPos',0x3730a1c,0x3739124),('IsCurWaypointValid',0x3732a0c,0x3739528)]:
 raw=read(pc-0x60,0x70);ix=list(cs.disasm(raw,pc-0x60));v=None;page=None;wrapper=None
 for i in ix:
  if i.mnemonic=='adrp'and i.op_str.startswith('x1, #'):page=int(i.op_str.split('#')[1],0)
  if i.mnemonic=='add'and i.op_str.startswith('x1, x1, #')and page is not None:
   address=page+int(i.op_str.split('#')[1],0)
   if 0x2000000<=address<0x4800000:wrapper=address
  if i.op_str.startswith('w1, #'):
   imm=int(i.op_str.split('#')[1].split(',')[0],0)
   if i.mnemonic=='mov':v=imm
   elif i.mnemonic=='movk'and v is not None:v=(v&65535)|(imm<<16)
  if i.address==pc:break
 assert wrapper==target and v==hashname(name)
 for program in behavior['programs'].values():assert any(name+'()'in m['expression']for m in program['methodExpressions'])
 bindings[name]=dict(hash=v,constantRva=hex(pc),registrationRva=hex(pc-0x60),registrationBytesHex=raw.hex(),wrapperRva=hex(target),sourceThunk=resolve(target))
relocs=source_relocations();cells=[0x4acecc8,0x4b2aa30,0x4acb098,0x4b4a728,0x4bdadb0,0x4b43060,0x4a02f80,0x4b2aa60]
dispatch={hex(c):hex(relocs[c][1])for c in cells if c in relocs}
assert dispatch['0x4acecc8']=='0x2d09c58'and dispatch['0x4b2aa30']=='0x3592f28'and dispatch['0x4acb098']=='0x2cb7c18'and dispatch['0x4b4a728']=='0x3802584'and dispatch['0x4bdadb0']=='0x40d46cc'
literalPath=ROOT/'public/reference/native-entities/wave-scheduler/spawn-default-literal.bin';literal=literalPath.read_bytes();assert sha(literal)==waveProof['spawnDefaultLiteral']['sha256'];assert struct.unpack_from('<i',literal)[0]==99999
assert relocs[0x4a02f80][1]==0x4323600
from native_jungle_bt_sequence_fixture import machine
from unicorn.arm64_const import UC_ARM64_REG_X0
u,W,Q,I=machine();obj=0x1a000000;W(obj,bytes(4096));W(0x102c760,literal);W(0x102cc50,bytes(16));W(0x10f4000,bytes(8));W(0x4323600,read(0x4323600,0x30));u.reg_write(UC_ARM64_REG_X0,obj);u.emu_start(0x4323600,0x4323630,count=12)
assert bytes(u.mem_read(obj,16))==literal
arrivalDefault=dict(value=struct.unpack('<i',u.mem_read(obj,4))[0],literalUrl='/reference/native-entities/wave-scheduler/spawn-default-literal.bin',literalSha256=sha(literal),literalBytesHex=literal.hex(),receipt=waveProof['spawnDefaultLiteral']['passiveReadReceipt'],constructorRva='0x4323600',constructorPrefixLength=0x30,descriptorRva='0x4a02f80',scope='Original constructor prefix copies the whole captured first16-byte literal. Other nonselected constructor-prefix literals are prepared zeroes. Current singleton overrides are not observed.')
fixtures=[]
def add(position,points,index=0,speed=3000,default_squared=99999):
 f=fixture(position,points,index,speed,default_squared)
 if index<len(points)-1:
  a,b=points[index:index+2]
  d=lambda p,q:(p[0]-q[0])**2+(p[2]-q[2])**2
  n,c=d(position,b),d(position,a);half=abs(speed)//2
  progress=n<d(a,b)or n<c or c<half*half
  advance=(2 if index+2<len(points)and n<=default_squared else 1)if progress else int(c<=default_squared)
 else:advance=0
 assert f['selectedIndex']==index+int(advance),f
 assert f['output']==points[index+int(advance)]and f['waypointValid']
 assert f['referenceCounts']==[100+(1 if i==index+advance else -1 if i==index else 0)if advance else 100 for i in range(len(points))]
 fixtures.append(f)
speeds=[0,1,1200,2899,2900,2901,3000,4149,4150,4151,-3001]
assert sorted({r['raw']['iBaseSpeed']for r in stats['units'].values()})==[2900,4150]
for axis,speed,sign,y in itertools.product([0,2],speeds,[-1,1],[0,23456]):
 a=[10000,1700,-10000];b=a.copy();b[axis]+=sign*10000;b[1]=-700
 for delta in [-1,0,1]:
  p=a.copy();p[axis]-=sign*(abs(speed)//2+delta);p[1]=y;add(p,[a,b],speed=speed)
for dx,dz in [(1,0),(-1,0),(0,1),(0,-1),(1,1),(-1,1),(1,-1),(-1,-1)]:
 for x,z in [(-4000,0),(0,0),(1000,4000),(4000,7999),(4000,8000),(4000,8001),(4999,15000),(5000,15000),(5001,15000),(10000,10000),(15000,0),(30000,30000)]:
  # Rotate the prepared offsets and segment together; all arithmetic stays bounded.
  p=[10000+dx*x-dz*z,1234,-10000+dz*x+dx*z];a=[10000,99,-10000];b=[10000+dx*10000,-99,-10000+dz*10000]
  add(p,[a,b],speed=3000)
for team,lanes in waves['profiles'].items():
 for lane,profile in lanes.items():
  points=[[round(p['x']*1000),round(p['y']*1000),round(p['z']*1000)]for p in profile['routePoints']]
  for index in [0,len(points)//2,len(points)-2,len(points)-1]:
   for speed in [2900,4150]:add(points[index],points,index,speed)
for p in [[0,0,0],[5000,999,5000]]:
 for speed in [0,1200,2900]:add(p,[[0,0,0],[0,1000,0]],speed=speed)
for position,default in itertools.product([[0,0,0],[500,23456,0],[1000,0,0]],[0,1,250000,1000000]):add(position,[[0,0,0]],default_squared=default)
for p in [[0,0,0],[5000,0,0],[20000,0,20000]]:add(p,[[0,0,0],[10000,0,0],[10000,0,10000]])
for x in [499,500,501]:
 add([-x,23456,0],[[0,0,0],[10000,0,0]],speed=0,default_squared=250000)
 add([10000+x,23456,0],[[0,0,0],[10000,0,0],[20000,0,0]],default_squared=250000)
add([10000,0,0],[[0,0,0],[10000,0,0],[20000,0,0]])
add([0,0,0],[[0,0,0],[100,0,0],[200,0,0],[300,0,0]])
add([100,0,0],[[0,0,0],[100,0,0],[200,0,0],[300,0,0]],index=1)
for lanes in waves['profiles'].values():
 for profile in lanes.values():
  points=[[round(p['x']*1000),round(p['y']*1000),round(p['z']*1000)]for p in profile['routePoints']]
  for speed in [2900,4150]:add(points[1],points,speed=speed)
assert len(fixtures)==450
code=[]
for a,n in [*CODE,(0x4323600,0x30),(0x2d09d5c,0x30),(0x3739528,12)]:
 raw=read(a,n);code.append(dict(rva=hex(a),length=n,bytesHex=raw.hex(),sha256=sha(raw),instructions=[dict(rva=hex(i.address),op=i.mnemonic,args=i.op_str)for i in cs.disasm(raw,a)]))
result=dict(schemaVersion=1,binarySha256=sha(binary.read_bytes()),relocationImageSha256=sha(ELF.read_bytes()),authority='Whole original ObjAgent waypoint wrapper/getter, controller finite-route getter, next-node lookup, base-speed getter/decoder and waypoint validity getter under prepared current-node/cache/common-cell inputs. No live app invocation.',
 dependencies=[dict(url='/reference/'+p,sha256=sha((ROOT/'public/reference'/p).read_bytes()))for p in paths],methodBindings=bindings,dispatch=dispatch,arrivalDefault=arrivalDefault,code=code,fixtures=fixtures,
 contract=dict(advance='Valid current and next finite nodes, common XZ frame: first advance one node iff distance(position,next)^2 < distance(current,next)^2 OR distance(position,next)^2 < distance(position,current)^2 OR distance(position,current)^2 < truncTowardZero(baseSpeed/2)^2. These three comparisons are strict. The later cache-arrival branch then tests the goal after this first selection, and advances once more when distance(position,selectedGoal)^2 <= defaultArrivalSquared; its source constructor default is99999. Y is absent.',
 speed='Source3593458 follows ActorRoot140→3802584→40d46cc and decodes PlayerMovement baseC0, not a physical radius or linked/effectiveC4. Fixtures prepare C0 with source ROR19 encoding and execute the original ROR13 decoder.',
 route='Source current handle210 and cached goal228 are prepared at the supplied index. Actual2cb7c18 reads current node index30, finite route count5c and vector40. The two ordered stages can consume up to two nodes in one call. A missing-next lookup sets routeFinished525 while retaining the last cached goal.',
 terminal='The cached-goal proximity branch reads the default arrival-squared producer; source constructor input99999 is independently bound. Fixtures can override that input. The final finite node remains selected; Game does not model routeFinished525.',
 stubs=['Profiling no-op','Prepared same-cell actor packed-point producer'],prepared=['Valid generation7 route/current/next handles, nonzero reference counts, finite loop flagfalse','Current cached goal equals supplied current node','Cached default-arrival object uses the recorded constructor default unless fixture input overrides it; no current instance override observation'],
 game='Configured31 lane keys use this bounded predicate for their existing route arrays, once per admitted followLane decision. Game movement speed equals its admitted ordinary base under the existing no-linked-override profile. Movement-blocked actors do not consume a waypoint. Other strategy/cadence, source route/cache installation and cross-cell behavior stay separate.'),
 limits=['No full native BT visit/cadence, movement request/abort, route installation/reassignment or linked-speed profile claim.','Game uses finite arrays, its existing source-to-display bridge and integer input rounding; native pooled node identity/cache factory and all coordinate-cell transforms are not ported.','Raw Game battlefield squares remain exact in Number. Arbitrary signed32 subtraction/signed64 overflow is outside this bounded helper.','Game supplies source constructor default99999; current singleton overrides and looping/invalid-handle paths remain outside this profile. Last-node flag525 is not ported.','Retained source code is historical evidence; no current native process state or physical-phone trajectory benchmark is claimed.'])
out=ROOT/'public/reference/native-minion-behavior/waypoints.json';data=(json.dumps(result,indent=2)+'\n').encode();changed=not out.exists()or out.read_bytes()!=data
if changed:out.write_bytes(data)
print(json.dumps(dict(sha256=sha(data),fixtures=len(fixtures),written=int(changed))))
