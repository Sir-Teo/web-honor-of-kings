#!/usr/bin/env python3
"""Host-only recovery addendum to the selected ARM64 resolver oracle against retained finite raw mesh arrays.
Native code executes exclusively in Unicorn synthetic memory. Container-storage
and profiling hooks are host models; no native target/runtime interaction exists.
"""
from pathlib import Path
import sys,struct,json,collections
sys.path.insert(0,'/Users/teodev/Developer/hok-reference/recovered');from angela_death_static import read,e
from unicorn import *
from unicorn.arm64_const import *
R=Path('/Users/teodev/Developer/hok-reference/recovered/native-navigation');pre='solo-primary-nodes-1028-k-b-'
rel={x['r_offset']:x['r_addend']for s in e.iter_sections()if s.name=='.rela.dyn'for x in s.iter_relocations()};byPage=collections.defaultdict(list)
for k,v in rel.items():byPage[k&~4095].append((k,v))

def create_oracle():
 u=Uc(UC_ARCH_ARM64,UC_MODE_ARM);mapped=set();calls=[];last=[];steps=[0];segmentSeen=set();finalStage=[False]
 def load(pg):
  if pg in mapped:return
  assert 0x100000<=pg<0x5000000,hex(pg)
  u.mem_map(pg,4096);mapped.add(pg)
  try:b=read(pg,4096)
  except Exception:b=bytes(4096)
  u.mem_write(pg,b)
  for k,v in byPage[pg]:u.mem_write(k,struct.pack('<Q',v))
 def invalid(u,access,addr,size,value,user):
  try:load(addr&~4095);return True
  except Exception:pass;return False
 u.hook_add(UC_HOOK_MEM_UNMAPPED,invalid)
 BASE=0x100000000;u.mem_map(BASE,0x1000000);STACK=BASE+0xf00000;STOP=BASE+0xff0000
 q=lambda a:struct.unpack('<Q',bytes(u.mem_read(a,8)))[0]
 w=lambda a:struct.unpack('<I',bytes(u.mem_read(a,4)))[0]
 def putq(a,v):u.mem_write(a,struct.pack('<Q',v))
 def putw(a,v):u.mem_write(a,struct.pack('<I',v&0xffffffff))
 def reg(i):return u.reg_read(UC_ARM64_REG_X0+i)
 def ret(value=None):
  if value is not None:u.reg_write(UC_ARM64_REG_X0,value)
  u.reg_write(UC_ARM64_REG_PC,u.reg_read(UC_ARM64_REG_LR))
 M=BASE+0x10000;N=BASE+0x20000;V=BASE+0x40000;MR=BASE+0x50000;INST=BASE+0x60000;IR=BASE+0x61000;ENT=BASE+0x62000;STATE=BASE+0x63000;SR=BASE+0x64000;CACHE=BASE+0x65000;FANS=BASE+0x70000;VISITED=BASE+0x80000;OUT=BASE+0x90000;NR=BASE+0x91000
 for dest,name in [(M,'mesh-head'),(N,'nodes'),(V,'vertices')]:u.mem_write(dest,(R/(pre+name+'.bin')).read_bytes())
 putq(M+0x10,V);putq(M+0x158,N);putq(M+0x190,0);TRANS=BASE+0xa4000;TV=BASE+0xa5000;u.mem_write(TRANS,Path('/Users/teodev/Developer/hok-reference/recovered/angela-passive-mark/solo-primary-nav-transform-1028-k-mesh-transform-head.bin').read_bytes());putq(TRANS,TV);putq(TV+0xb0,0x389b38c);putq(TV+0xb8,0x389b424);putq(TV+0xc0,0x389b534);putq(M+0x228,TRANS);putw(M+0x230,11);putq(M+0xb8,BASE+0xa3000);putw(BASE+0xa3000,0);putw(M+0xd4,1);putq(BASE+0xa0000,BASE+0xa1000);putw(BASE+0xa0000+0x1c,1);u.mem_write(BASE+0xa1000,bytes([0]));putq(MR,M);putw(MR+8,11);putq(NR,N)
 putw(INST+0x2c,1);putq(INST+0x10,BASE+0x66000);putw(BASE+0x66000,0);putq(BASE+0x66008,M);putw(BASE+0x66010,11);putq(IR,INST);putw(IR+8,1)
 putq(SR,STATE);putw(SR+8,1);putw(STATE+12,1)
 putq(CACHE,VISITED);putw(CACHE+0x18,256);putw(CACHE+0x1c,0);putq(CACHE+0x20,FANS);putw(CACHE+0x38,256);putw(CACHE+0x3c,0)
 # Native container headers are synthetic scratch only. Preserve append/find ordering exactly.
 def hook(u,address,size,user):
  if finalStage[0] and address==0x23874fc:
   u.reg_write(UC_ARM64_REG_PC,STOP);u.emu_stop();return
  steps[0]+=1
  last.append(address)
  if len(last)>100:last.pop(0)
  if address==0x40fc9c4:ret(SCR);return
  if address==0x43535d8:ret();return
  if address in [0x35d92f8,0x35d934c]:putw(reg(0)+0x1c,0);ret();return
  if address==0x35d93d8:assert reg(1)<4096;ret();return
  if address==0x35da808:
   vec=reg(0);count=w(vec+0x1c);assert count<4096;u.mem_write(q(vec)+count*12,bytes(u.mem_read(reg(1),12)));putw(vec+0x1c,count+1);ret();return
  if address==0x35d94a8:
   vec=reg(0);idx=reg(1);count=w(vec+0x1c);assert idx<count
   if idx+1<count:u.mem_write(q(vec)+idx*12,bytes(u.mem_read(q(vec)+(idx+1)*12,(count-idx-1)*12)))
   putw(vec+0x1c,count-1);ret();return
  if address==0x35d91d0:
   a,b=reg(0),reg(1)
   if a!=b:
    aa=bytes(u.mem_read(a,32));bb=bytes(u.mem_read(b,32));u.mem_write(a,bb);u.mem_write(b,aa);putw(b+0x1c,0)
   ret();return
  if address==0x4546920:
   dest,src,n=reg(0),reg(1),reg(2);assert n<0x100000;u.mem_write(dest,bytes(u.mem_read(src,n)));ret(dest);return
  if address==0x4546930:
   dest,value,n=reg(0),reg(1)&255,reg(2);assert n<0x100000;u.mem_write(dest,bytes([value])*n);ret(dest);return
  if address in [0x355296c,0x3cdfa1c,0x35d96bc]:
   vec=reg(0);count=w(vec+0x1c);n=reg(1);stride={0x355296c:32,0x3cdfa1c:4,0x35d96bc:12}[address];assert count+n<=4096;u.mem_write(q(vec)+count*stride,bytes(n*stride));putw(vec+0x1c,count+n);ret();return
  if address==0x223e8e8:ret(WORLD);return
  if address==0x3cdf620:segmentSeen.clear();putw(reg(0)+0x1c,0);ret();return
  if address==0x3cdf7e4:ret(0 if w(reg(1))in segmentSeen else 0xffffffff);return
  if address==0x3cdfe48:segmentSeen.add(w(reg(1)));ret(0);return
  if address in [0x232dc5c,0x232deb0,0x232de28]:ret(0);return
  if address==0x238acc8:ret(CACHE);return
  if address==0x35bfdcc:putw(reg(0)+0x1c,0);ret();return
  if address==0x35bfee4:
   vec=reg(0);n=w(vec+0x1c);assert n<256;u.mem_write(q(vec)+n*56,bytes(u.mem_read(reg(1),56)));putw(vec+0x1c,n+1);ret();return
  if address==0x35bd8f8:
   vec=reg(0);key=q(reg(1));n=w(vec+0x1c);values=[q(q(vec)+i*8)for i in range(n)];ret(values.index(key)if key in values else 0xffffffff);return
  if address==0x3533ed0:
   vec=reg(0);key=q(reg(1));n=w(vec+0x1c);values=[q(q(vec)+i*8)for i in range(n)];ret(values.index(key)if key in values else 0xffffffff);return
  if address==0x353443c:
   vec=reg(0);n=w(vec+0x1c);u.mem_write(q(vec)+n,bytes(u.mem_read(reg(1),1)));putw(vec+0x1c,n+1);ret();return
  if address in [0x23877a0,0x23878c0,0x238686c,0x4346f1c,0x434712c,0x43471f4,0x2385cc4,0x35b4984,0x2386094]:calls.append(hex(address))
 u.hook_add(UC_HOOK_CODE,hook)
 
 verts=list(struct.iter_unpack('<iii',(R/(pre+'vertices.bin')).read_bytes()))
 def execute(entry,args,stackArgs=()):
  for i,v in enumerate(args):u.reg_write(UC_ARM64_REG_X0+i,v&0xffffffffffffffff)
  u.reg_write(UC_ARM64_REG_SP,STACK);u.reg_write(UC_ARM64_REG_LR,STOP)
  for i in range(12):putq(STACK+i*8,0)
  for i,v in enumerate(stackArgs):putq(STACK+i*8,v&0xffffffffffffffff)
  try:u.emu_start(entry,STOP,count=20000000)
  except Exception as exc:raise RuntimeError(str(exc)+' pc='+hex(u.reg_read(UC_ARM64_REG_PC))+' last='+','.join(hex(a)for a in last[-20:]))from exc
  if u.reg_read(UC_ARM64_REG_PC)!=STOP:raise RuntimeError('Host instruction budget exhausted')
 pack=lambda p:(p[0]&0xffffffff)|((p[1]&0xffffffff)<<32)
 def run_case(nodeIndex,delta,startAtVertex=None,stateBytes=None,startOverride=None,entryHint=-1):
  assert 0<=nodeIndex<len((R/(pre+'nodes.bin')).read_bytes())//68
  indices=struct.unpack('<3I',bytes(u.mem_read(N+nodeIndex*68,12)));points=[verts[i]for i in indices]
  start=list(startOverride)if startOverride is not None else(list(points[startAtVertex])if startAtVertex is not None else[sum(p[j]for p in points)//3 for j in range(3)])
  end=[(start[i]+delta[i]+2**31)%2**32-2**31 for i in range(3)]
  u.mem_write(OUT,bytes(0x38));u.mem_write(STATE,bytes(0x60));putw(STATE+12,1)
  if stateBytes is None:execute(0x2287e10,[STATE])
  else:
   assert len(stateBytes)==0x60;u.mem_write(STATE,stateBytes)
  initialState=bytes(u.mem_read(STATE,0x60))
 # Prepared normalized command is an explicit fixture input derived from requested displacement.
  command=BASE+0xb0000;u.mem_write(command,struct.pack('<3iBB',*delta,0,1));execute(0x4334eb8,[command,1000]);execute(0x2287e78,[STATE,command]);execute(0x2287f5c,[STATE])
  stateBefore=bytes(u.mem_read(STATE,0x60));putq(NR,N+nodeIndex*68);putw(CACHE+0x1c,0);putw(CACHE+0x3c,0);putq(BASE+0xa0000,BASE+0xa1000);putw(BASE+0xa0000+0x1c,1);u.mem_write(BASE+0xa1000,bytes([0]));calls.clear();steps[0]=0
  args=[OUT,IR,MR,BASE+0xa0000,NR,entryHint&0xffffffff,pack(start),start[2]&0xffffffff]
  stackArgs=[pack(end),end[2]&0xffffffff,SR,129,0,0,0,ENT]
  execute(0x23878c0,args,stackArgs);raw=bytes(u.mem_read(OUT,0x38));stateAfterResolve=bytes(u.mem_read(STATE,0x60));execute(0x2287f64,[STATE]);stateAfter=bytes(u.mem_read(STATE,0x60))
  return {'initialNode':nodeIndex,'initialStateHex':initialState.hex(),'startAtVertex':startAtVertex,'startRawInt3':start,'requestedRawInt3':end,'stateBeforeHex':stateBefore.hex(),'resolvedRawInt3':list(struct.unpack_from('<3i',raw)),'outputHex':raw.hex(),'stateAfterResolveHex':stateAfterResolve.hex(),'stateAfterHex':stateAfter.hex(),'calls':list(calls),'instructionCount':steps[0]}
 # Exact finite native candidate grid, relocated into host memory.
 gp=Path('/Users/teodev/Developer/hok-reference/recovered/angela-passive-mark/solo-primary-grid-1028-k-summary.json');grid=json.loads(gp.read_text());GRID=BASE+0x100000;VALUES=BASE+0x140000;QUERY=BASE+0x180000;cursor=VALUES
 u.mem_write(QUERY,bytes(0x60));putq(QUERY+0x10,GRID);putw(QUERY+0x2c,900)
 for off,value in zip([0x30,0x34,0x38,0x3c,0x40],[grid['columns'],grid['rows'],grid['cellSize'],grid['minimumX'],grid['minimumZ']]):putw(QUERY+off,value)
 putq(QUERY+0x48,M);putw(QUERY+0x50,11)
 for index,ids in enumerate(grid['cells']):
  addr=GRID+index*84;putw(addr,len(ids)|(1<<30));putq(addr+4,cursor)
  if ids:u.mem_write(cursor,struct.pack('<'+'I'*len(ids),*ids));cursor+=len(ids)*4
 def point_query(point,include=129,exclude=0):
  ptr=BASE+0xb1000;u.mem_write(ptr,struct.pack('<3i',*point));execute(0x3df4c64,[QUERY,ptr,include&0xffffffff,exclude&0xffffffff]);value=reg(0)
  if not value:return None
  assert N<=value<N+1323*68 and(value-N)%68==0;return(value-N)//68
 run_case.point_query=point_query
 def segment_query(start,end,include=129,exclude=0):
  p0=BASE+0xb2000;p1=BASE+0xb2100;edge=BASE+0xb2200;u.mem_write(p0,struct.pack('<3i',*start));u.mem_write(p1,struct.pack('<3i',*end));calls.clear();steps[0]=0
  execute(0x3df4dd8,[QUERY,p0,p1,edge,include&0xffffffff,exclude&0xffffffff]);value=reg(0);hint=struct.unpack('<i',bytes(u.mem_read(edge,4)))[0]
  if not value:return {'nodeIndex':None,'edgeHint':hint,'instructionCount':steps[0]}
  assert N<=value<N+1323*68 and(value-N)%68==0
  return {'nodeIndex':(value-N)//68,'edgeHint':hint,'instructionCount':steps[0]}
 def ring_repair(nodeIndex,point,inner=4,outer=8):
  pointPtr=BASE+0xb3000;putq(NR,N+nodeIndex*68);u.mem_write(pointPtr,struct.pack('<3i',*point));execute(0x2385f04,[NR,MR,pointPtr,pack(point),point[2]&0xffffffff,inner,outer]);ok=bool(reg(0)&1)
  return {'success':ok,'pointRawInt3':list(struct.unpack('<3i',bytes(u.mem_read(pointPtr,12))))}
 def rectangle_repair(nodeIndex,point,bounds=(-4,4,-4,4)):
  pointPtr=BASE+0xb3000;u.mem_write(pointPtr,struct.pack('<3i',*point));execute(0x4347540,[N+nodeIndex*68,MR,pointPtr,*bounds],[pack(point),point[2]&0xffffffff]);return {'success':bool(reg(0)&1),'pointRawInt3':list(struct.unpack('<3i',bytes(u.mem_read(pointPtr,12))))}
 run_case.rectangle_repair=rectangle_repair
 run_case.segment_query=segment_query;run_case.ring_repair=ring_repair
 # Fresh finite five-mesh scalar admission; off-arena candidates retain real identity-transform code.
 multiPrefix=Path('/Users/teodev/Developer/hok-reference/recovered/angela-passive-mark/solo-multimesh-admission-1028-m-');multi=json.loads(Path(str(multiPrefix)+'summary.json').read_text());WORLD=BASE+0x190000;NAV=BASE+0x191000;TABLE=BASE+0x192000;putq(WORLD+0x70,NAV);putw(WORLD+0x78,1);putw(NAV+12,1);putw(NAV+0xdc,0);putq(NAV+0x10,INST);putw(NAV+0x18,1);putq(INST+0x10,TABLE);putw(INST+0x2c,5);putq(M+0x190,QUERY)
 putw(INST+12,1);EOBJ=BASE+0x193000;putq(ENT,EOBJ);putw(ENT+8,1);putw(EOBJ+12,1);putw(EOBJ+0x1e0,129);u.mem_write(EOBJ+0xfa,bytes([1]));u.mem_write(EOBJ+0xf4,bytes([1]))
 for j,row in enumerate(multi['rows']):
  key=row['key'];mm=M if key==0 else BASE+0x1a0000+j*0x1000
  if key:
   u.mem_write(mm,Path(str(multiPrefix)+f'mesh{key}-head.bin').read_bytes())
   if key in [5,6]:
    tt=BASE+0x1b0000+j*0x1000;u.mem_write(tt,Path(str(multiPrefix)+f'mesh{key}-transform.bin').read_bytes());putq(tt,TV);putq(mm+0x228,tt)
  putw(TABLE+j*32,key);putq(TABLE+j*32+8,mm);putw(TABLE+j*32+16,row['generation'])
 def initial_query(start,end,include=129,region=0):
  p0=BASE+0xb4000;p1=BASE+0xb4100;nodeOut=BASE+0xb4200;edgeOut=BASE+0xb4300;startOut=BASE+0xb4400;endOut=BASE+0xb4500;u.mem_write(p0,struct.pack('<3iBB',*start,0,1));u.mem_write(p1,struct.pack('<3iBB',*end,0,1));putq(nodeOut,0);calls.clear();steps[0]=0
  execute(0x35b42bc,[INST,nodeOut,p0,p1,edgeOut,startOut,endOut,include],[region,int(region!=0),0]);node=q(nodeOut)
  if not node:return {'nodeIndex':None,'edgeHint':struct.unpack('<i',bytes(u.mem_read(edgeOut,4)))[0],'meshKey':None}
  meshRef=reg(0);mm=q(meshRef);key=next(row['key']for j,row in enumerate(multi['rows'])if q(TABLE+j*32+8)==mm);assert key==0
  return {'nodeIndex':(node-N)//68,'edgeHint':struct.unpack('<i',bytes(u.mem_read(edgeOut,4)))[0],'meshKey':key,'startRawInt3':list(struct.unpack('<3i',bytes(u.mem_read(startOut,12)))),'endRawInt3':list(struct.unpack('<3i',bytes(u.mem_read(endOut,12))))}
 def no_node_stage(start,end):
  assert initial_query(start,end)['nodeIndex']is None,'This replay boundary is the no-node branch only'
  p0=BASE+0xb6000;delta=BASE+0xb6100;u.mem_write(p0,struct.pack('<3iBB',*start,0,1));u.mem_write(delta,struct.pack('<3iBB',*[b-a for a,b in zip(start,end)],0,1));u.mem_write(OUT,bytes([0xa5])*0x38);state=bytes([0x5a])*0x60;u.mem_write(STATE,state)
  execute(0x2384060,[OUT,p0,delta,ENT,SR,0,0]);raw=bytes(u.mem_read(OUT,0x38));after=bytes(u.mem_read(STATE,0x60))
  return {'startRawInt3':start,'endRawInt3':end,'outputHex':raw.hex(),'stateUnchanged':after==state,'positionRawInt3':list(struct.unpack_from('<3i',raw)),'noNodeFlag35':raw[0x35]}
 run_case.no_node_stage=no_node_stage
 run_case.initial_query=initial_query
 def final_repair(nodeIndex,current,edgeStart,edgeEnd,signedTravel,failedCandidate):
  # Start at the final source repair label; preceding failed searches are an explicit boundary.
  putq(NR,N+nodeIndex*68);u.mem_write(OUT,struct.pack('<3iBB',*failedCandidate,0,1));calls.clear();steps[0]=0
  for off,value in [(0x110,edgeEnd),(0x120,edgeStart),(0x140,current)]:u.mem_write(STACK+off,struct.pack('<3i',*value))
  for r,v in [(19,OUT),(20,MR),(21,NR),(24,signedTravel&0xffffffff),(25,0x4bf0000)]:u.reg_write(UC_ARM64_REG_X0+r,v)
  finalStage[0]=True
  try:execute(0x23877a0,[])
  finally:finalStage[0]=False
  bounds=[struct.unpack('<i',bytes(u.mem_read(STACK+off,4)))[0]for off in [0xc0,0xa0,0xb0,0x90]]
  return {'pointRawInt3':list(struct.unpack('<3i',bytes(u.mem_read(OUT,12)))),'offsetBounds':bounds,'instructionCount':steps[0]}
 run_case.final_repair=final_repair
 SCR=BASE+0x300000
 def path_search(start,target,include=129,heuristic=2,camp=0,alternative=True):
  CTX=BASE+0x210000;RECS=BASE+0x220000;QUEUE=BASE+0x240000;QSTORE=BASE+0x250000;CORRIDOR=BASE+0x270000;POINTS=BASE+0x280000;REF=BASE+0x290000
  u.mem_write(CTX,bytes(0x180));u.mem_write(QUEUE,bytes(0x40));u.mem_write(QSTORE,bytes(4096*16));putw(CTX+8,1);putw(CTX+12,1);putq(CTX+0x50,M);putw(CTX+0x58,11);putq(CTX+0x68,QUEUE);putw(CTX+0x70,1);putw(QUEUE+12,1);putq(QUEUE+0x10,QSTORE);putw(QUEUE+0x28,4096);putq(CTX+0x80,RECS);putw(CTX+0x98,4096);putq(CTX+0xa0,CORRIDOR);putw(CTX+0xb8,4096);putq(CTX+0xc0,POINTS);putw(CTX+0xd8,4096);putw(CTX+0x14c,heuristic);putq(REF,CTX);putw(REF+8,1)
  u.mem_write(CTX+0x34,bytes([int(alternative)]));u.mem_write(SCR,bytes(0xa0))
  for j in range(5):putq(SCR+j*32,BASE+0x400000+j*0x10000);putw(SCR+j*32+0x18,4096)
  u.mem_write(CTX+0x10,struct.pack('<3i',*start));u.mem_write(CTX+0x1c,struct.pack('<3i',*target));calls.clear();steps[0]=0
  execute(0x3df28b0,[CTX,MR,include,camp]);execute(0x3df2d6c,[CTX,MR,include]);execute(0x3df33ac,[CTX]);status=w(CTX+0x30);count=w(CTX+0xbc);ids=list(struct.unpack('<'+'I'*count,bytes(u.mem_read(q(CTX+0xa0),count*4))))if count else[]
  records=[]
  for j in range(w(CTX+0x9c)):
   a=RECS+j*32;parent=q(a+8);flags=bytes(u.mem_read(a+0x1c,2))
   if flags!=bytes(2):records.append({'id':w(a),'parentId':None if parent==0 else w(parent),'g':w(a+0x10),'h':w(a+0x14),'edgeCost':w(a+0x18),'flags':flags.hex()})
  return {'state30':status,'pathLayerFlags':w(CTX+0x2c),'corridorNodeIds':ids,'expandedCount':w(CTX+0x48),'records':records,'instructionCount':steps[0]}
 run_case.path_search=path_search
 return run_case
