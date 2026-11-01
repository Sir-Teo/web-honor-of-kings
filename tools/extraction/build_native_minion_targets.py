#!/usr/bin/env python3
"""Author normal-minion target admission and replacement consumer evidence."""
from pathlib import Path
import hashlib,itertools,json,sys
ROOT=Path(__file__).resolve().parents[2];REF=Path('/Users/teodev/Developer/hok-reference')
sys.path[:0]=[str(ROOT/'tools/extraction'),str(REF/'recovered')]
from angela_death_static import read,cs,p as binary
from native_source_thunk import source_relocations,ELF
from native_minion_target_fixture import fixture,CODE
sha=lambda b:hashlib.sha256(b).hexdigest()
assert sha(binary.read_bytes())=='6af82b5f4baaf6cf86140dd25f5cfceb943c2ab9b81af5569da53abb2f481d40'
paths=['native-minion-behavior/profile.json','native-minion-behavior/current-line.json']
behavior,line=[json.loads((ROOT/'public/reference'/s).read_bytes())for s in paths]
bindings={k:behavior['methodBindings'][k]for k in ['IsTargetCanBeAttacked','GetNewTargetByPriorityAtkCurLine']}
assert bindings['IsTargetCanBeAttacked']['sourceThunk']['leafRva']=='0x2d18b14'
assert bindings['GetNewTargetByPriorityAtkCurLine']['sourceThunk']['leafRva']=='0x2d0da68'
cells=[0x4b3ae60,0x49f21c0,0x4b3ab60,0x4bb78b8,0x4ab6f18]
relocs=source_relocations();dispatch={hex(c):hex(relocs[c][1])for c in cells}
assert dispatch=={'0x4b3ae60':'0x36fbae8','0x49f21c0':'0x36f1a30','0x4b3ab60':'0x36f1450','0x4bb78b8':'0x3dd1484','0x4ab6f18':'0x2b16a94'}
fixtures=[]
def expected(f):
 current=f['current']
 if f['method']=='admission':return int(bool(current['id'])and current.get('present',True)and current.get('valid',True)and current.get('receiver',True)and current.get('attackable',True))
 if current and(not current.get('present',True)or not current.get('valid',True)or current.get('actorType',0)==1):return current['id']
 buckets=[None,None,None];best=[f['radius']**2]*3
 for c in f['candidates']:
  kind=c.get('actorType',0)
  if c.get('camp',2)==1 or not c.get('attackable',True)or not c.get('receiver',True):continue
  if kind==1 and c.get('monsterType',1)==2:continue
  if kind==4 and not c.get('callActorVisible',True):continue
  if kind==2 and f['controllerKind']==1 and f['attackLine']and c.get('attackLine',0)and f['attackLine']!=c['attackLine']:continue
  bucket=0 if kind==1 else 1 if kind==2 else 2;distance=c.get('dx',0)**2+c.get('dz',0)**2
  if distance<best[bucket]:best[bucket]=distance;buckets[bucket]=c['id']
 return next((v for v in buckets if v is not None),current['id']if current else 0)
def add(*args,**kwargs):
 f=fixture(*args,**kwargs);assert f['selected']==expected(f),f
 assert all(q==dict(radius=f['radius'],primary=1,secondary=2)for q in f['queryCalls'])
 fixtures.append(f)
for radius in [7000,8500]:
 for kind,axis,sign,delta in itertools.product([0,1,2],[0,2],[-1,1],[-1,0,1]):
  c=dict(id=10,actorType=kind,y=23456);c['dx'if axis==0 else'dz']=sign*(radius+delta);add(radius,[c])
 for order in itertools.permutations([dict(id=10,actorType=0,dx=1),dict(id=11,actorType=2,dx=1000),dict(id=12,actorType=1,dx=6000),dict(id=13,actorType=1,dz=6000)]):add(radius,list(order))
 for kind,key,value in itertools.product([0,1,2],['attackable','receiver','camp'],[False]):
  add(radius,[dict(id=10,actorType=kind,dx=1000,**{key:1 if key=='camp'else value})])
 for c in [dict(id=10,actorType=1,monsterType=2,soldierType=25),dict(id=10,actorType=1,monsterType=2,soldierType=3),dict(id=10,actorType=4,callActorVisible=False),dict(id=10,actorType=4,callActorVisible=True)]:add(radius,[dict(dx=1000,**c)])
 for source,target in itertools.product(range(7),range(7)):add(radius,[dict(id=10,actorType=2,attackLine=target,dx=1000)],attack_line=source)
 for kind in [0,2]:add(radius,[dict(id=10,actorType=2,attackLine=5,dx=1000)],controller_kind=kind)
 for currentType,candidates in itertools.product([0,1,2,4],[[],[dict(id=10,actorType=0,dx=1)],[dict(id=10,actorType=2,dx=1000)],[dict(id=10,actorType=1,dx=radius-1)],[dict(id=10,actorType=1,dx=radius)]]):add(radius,candidates,dict(id=99,actorType=currentType))
 for current in [dict(id=0,present=False),dict(id=99,present=False),dict(id=99,valid=False)]:add(radius,[dict(id=10,actorType=1,dx=1)],current)
for present,valid,receiver,attackable in itertools.product([False,True],repeat=4):
 for identity in [0,99]:add(7000,[],dict(id=identity,present=present,valid=valid,receiver=receiver,attackable=attackable),method='admission')
code=[]
for a,n in CODE+[(0x2b16a94,0x2a4)]:
 raw=read(a,n);code.append(dict(rva=hex(a),length=n,bytesHex=raw.hex(),sha256=sha(raw),instructions=[dict(rva=hex(i.address),op=i.mnemonic,args=i.op_str)for i in cs.disasm(raw,a)]))
result=dict(schemaVersion=1,binarySha256=sha(binary.read_bytes()),relocationImageSha256=sha(ELF.read_bytes()),
 authority='Whole original admission wrapper, replacement wrapper, priority query, callback thunk/consumer, handle copier and same-cell subtraction execute offline. Spatial enumeration and admission producers are declared stubs; no live target invocation.',
 dependencies=[dict(url='/reference/'+s,sha256=sha((ROOT/'public/reference'/s).read_bytes()))for s in paths],methodBindings=bindings,dispatch=dispatch,code=code,fixtures=fixtures,
 contract=dict(admission='ID0, missing/stale actor handle, false controller virtual200 receiver or false shared attackability returns false and requests controller clear. A valid admitted target returns true without a sight/distance/category test in this wrapper. Controller clear and underlying producer implementations are not replayed.',
 replacement='Missing/stale current handle or current ActorType1 returns the input ID without querying. Other valid current types query primary category1 then secondary category2 then fallback; an empty result retains the input ID. This wrapper alone neither validates full attackability nor clears invalid IDs.',
 query='Whole36fbae8 prepares three independent signed32-radius-squared distances and handles, invokes the prepared spatial producer, then returns first valid primary/secondary/fallback handle in that order. Selected original destruction/reference-count paths execute with prepared nonfinal actor references.',
 consumer='Whole36f1450 filters matching camp, shared attackability, hidden ActorType4, all ActorType1 jungle monsterType2, mismatched nonzero attack routes for ordinary controller-kind1, then controller virtual200. Each category ranks raw XZ squared centers with strict less-than; equal radius and later ties are excluded. Y is ignored in the prepared common frame.',
 authored='Normal XML increments chooseTargetCount on an admitted CanUpdateCurFrame(3) visit and checks >5 before replacement, then resets it. This is not six rendered frames or a seconds timer. Existing attack root completion, BT resumptions and route/pursuit abandonment still require integration.',
 stubs=['Profiling no-op with tracing disabled','Actor ID lookup returns a prepared generation7 or declared invalid handle','World/singleton/region setup supplies the prepared same-cell context','Ordered spatial enumeration supplies exact callback ABI captured from the original query; the spatial worker itself is retained static code, not executed','Packed-position producers return prepared same-cell points','Controller-kind virtualF8 returns the declared ordinary input','Shared attackability and controller virtual200 return declared booleans','Controller-clear callback records the request without executing the underlying selection cleanup']),
 limits=['No Game target-retention or replacement-cadence change is made by this source authoring.','This normal replacement consumer uses direct actor-category comparisons, independent of the unresolved initialized siege category jump table.','Underlying attackability/visibility/current property installation, broadphase order, cross-cell transforms and complete controller clear are not claimed.','Native BT state/resumptions, route-distance/pursuit abandonment, full movement/abort ownership and CanUpdateCurFrame caller field population/reset remain separate.','Source wrapper return of an input ID does not prove that ID is a currently attackable target.'])
path=ROOT/'public/reference/native-minion-behavior/targets.json';data=(json.dumps(result,indent=2)+'\n').encode();changed=not path.exists()or path.read_bytes()!=data
if changed:path.write_bytes(data)
print(json.dumps(dict(sha256=sha(data),bytes=len(data),fixtures=len(fixtures),admission=sum(f['method']=='admission'for f in fixtures),written=int(changed))))
