#!/usr/bin/env python3
"""Recover the normal lane selector's current-attack-route filter and inputs."""
from pathlib import Path
import hashlib,json,struct,sys,itertools
ROOT=Path(__file__).resolve().parents[2];REF=Path('/Users/teodev/Developer/hok-reference')
sys.path[:0]=[str(ROOT/'tools/extraction'),str(REF/'recovered')]
from angela_death_static import read,cs,p as binary
from native_source_thunk import source_relocations,ELF
from native_minion_nearest_fixture import fixture,LINE_CODE
from native_jungle_bt_sequence_fixture import machine
from unicorn import UC_HOOK_CODE
from unicorn.arm64_const import *
sha=lambda b:hashlib.sha256(b).hexdigest()
assert sha(binary.read_bytes())=='6af82b5f4baaf6cf86140dd25f5cfceb943c2ab9b81af5569da53abb2f481d40'
paths=['native-minion-behavior/profile.json','native-minion-behavior/nearest.json','native-entities/structure-combat.json','native-entities/structure-profile.json','native-entities/wave-profile.json','native-entities/wave-scheduler/spawn-semantics.json']
deps=[dict(url='/reference/'+s,sha256=sha((ROOT/'public/reference'/s).read_bytes()))for s in paths]
behavior,nearest,combat,placements,waves,spawn=[json.loads((ROOT/'public/reference'/s).read_bytes())for s in paths]
metadataPath=REF/'recovered/global-metadata-o0.dat';metadata=metadataPath.read_bytes();strings=struct.unpack_from('<I',metadata,24)[0];types=struct.unpack_from('<I',metadata,160)[0];fields=struct.unpack_from('<I',metadata,96)[0]
typeRow=struct.unpack_from('<8I8i8H2I',metadata,types+13261*88);fieldIndex=69505;nameIndex=struct.unpack_from('<I',metadata,fields+fieldIndex*12)[0];fieldName=metadata[strings+nameIndex:metadata.index(0,strings+nameIndex)].decode();assert fieldName=='iAktRouteID'
captureDir=REF/'recovered/organ-source-table-1028-c';capture=json.loads((captureDir/'organ-table.json').read_bytes());assert capture['status']=='observed'and capture['allUsedAnchorsStable']
start=(captureDir/'organ-registered-offsets.bin').read_bytes();end=(captureDir/'organ-registered-offsets-end.bin').read_bytes();assert start==end
registeredOffset=struct.unpack_from('<i',start,(fieldIndex-typeRow[8])*4)[0];assert registeredOffset==0x70;routeOffset=registeredOffset-8;assert routeOffset==0x68
registered=next(f for f in capture['registeredOffsets']['fields']if f['name']==fieldName);assert registered['rawOffset']==routeOffset and registered['registeredOffset']==registeredOffset
entity=json.loads((REF/'recovered/entity-tdr-rows.json').read_bytes())['ResOrganCfgInfo'];tablePath=REF/'volume-0'/f"{entity['sourceKey']}.bin";table=tablePath.read_bytes();assert sha(table)==entity['sourceSha256']==combat['provenance']['organTable']['sha256'];assert entity['recordSize']==280
structures={}
for p in placements['profiles']:
 if p['kind']not in['tower','base']:continue
 matches=[(i,r)for i,r in enumerate(entity['rows'])if(r['iCfgID'],r['iDifficultyLevel'])==(p['cfgId'],p['difficulty'])];assert len(matches)==1
 i,r=matches[0];raw=table[152+i*280:152+(i+1)*280];route=struct.unpack_from('<i',raw,routeOffset)[0];assert route==r[fieldName]
 key=str(p['cfgId']);record=dict(difficulty=p['difficulty'],attackRouteId=route,organType=raw[0x7c],rowIndex=i,rowOffset=152+i*280,rowSha256=sha(raw),rowBytesHex=raw.hex(),placementIds=[])
 if key not in structures:structures[key]=record
 assert structures[key]['rowBytesHex']==raw.hex();structures[key]['placementIds'].append(p['id'])
assert len(structures)==12 and sum(len(s['placementIds'])for s in structures.values())==20
routes={team:{lane:p['routeId']for lane,p in lanes.items()}for team,lanes in waves['profiles'].items()};assert routes=={'blue':{'top':4,'mid':5,'bottom':6},'red':{'top':1,'mid':2,'bottom':3}}
assert spawn['reflectedFields']['RouteID']==0xa8
relocs=source_relocations();dispatch={hex(k):hex(relocs[k][1])for k in [0x4ad9148,0x4ad9158,0x4ad9168,0x4bb78b8]};assert dispatch=={'0x4ad9148':'0x2e0e22c','0x4ad9158':'0x2e0e888','0x4ad9168':'0x2e0ecfc','0x4bb78b8':'0x3dd1484'}
# Whole original ObjAgent wrapper, with declared singleton/query boundaries.
u,W,Q,I=machine();agent,owner,actor,selector,null,stack,stop,stubs=[0x19000000+i*4096 for i in range(8)]
for a in [agent,owner,actor,selector,null,stack,stop,stubs]:W(a,bytes(4096))
Q(agent+0x108,owner);Q(owner+0x10,actor);I(actor+0xc,7);I(actor+0x34,31);I(actor+8,10)
Q(0x49b0068,null);Q(null,null+0x100);callbacks={};calls=[]
for name,cell in [('profile',0x4a4e9e8),('profile',0x4a4e9c8),('profile',0x4a4ea10),('singleton',0x4a40e60),('query',0x4ad9148)]:
 a=stubs+len(callbacks)*16;Q(cell,a);W(a,bytes.fromhex('c0035fd6'));callbacks[a]=name
W(0x2d16b44,read(0x2d16b44,0x1d0))
def hook(c,a,n,_):
 name=callbacks.get(a)
 if name=='profile':c.reg_write(UC_ARM64_REG_W0,0)
 if name=='singleton':c.reg_write(UC_ARM64_REG_X0,selector)
 if name=='query':
  calls.append(dict(radius=c.reg_read(UC_ARM64_REG_W2),abandon=c.reg_read(UC_ARM64_REG_W3),allowedJungleSubtype=c.reg_read(UC_ARM64_REG_W4),currentLine=c.reg_read(UC_ARM64_REG_W5),excludedOrganType=c.reg_read(UC_ARM64_REG_W6),retainedTargetShortcut=c.reg_read(UC_ARM64_REG_W7)));W(c.reg_read(UC_ARM64_REG_X8),bytes(24))
u.hook_add(UC_HOOK_CODE,hook)
for reg,v in [(UC_ARM64_REG_X0,agent),(UC_ARM64_REG_W1,8500),(UC_ARM64_REG_W2,77),(UC_ARM64_REG_W3,25),(UC_ARM64_REG_W4,1),(UC_ARM64_REG_W5,0),(UC_ARM64_REG_SP,stack+0xff0),(UC_ARM64_REG_LR,stop)]:u.reg_write(reg,v)
u.emu_start(0x2d16b44,stop,count=1000);assert calls==[dict(radius=8500,abandon=77,allowedJungleSubtype=25,currentLine=1,excludedOrganType=0,retainedTargetShortcut=0)];assert u.reg_read(UC_ARM64_REG_W0)==0
fixtures=[]
for old in nearest['fixtures']:
 f=fixture(old['radius'],old['candidates'],old['abandon'],attack_line=4);assert f['selected']==old['selected'];fixtures.append(f)
for radius in [7000,8500]:
 for route,targetRoute,kind in itertools.product(range(7),range(7),[0,1,2]):
  f=fixture(radius,[dict(id=10,actorType=kind,attackLine=targetRoute,dx=radius-1)],attack_line=route)
  allowed=kind!=2 or route==0 or targetRoute==0 or route==targetRoute
  assert f['selected']==(10 if allowed else 0);fixtures.append(f)
 for kwargs in [dict(controller_kind=0),dict(controller_kind=2),dict(current_line=False),dict(excluded_organ_type=1),dict(excluded_organ_type=2)]:
  candidates=[dict(id=10,actorType=2,attackLine=5,organType=1,dx=1000),dict(id=11,actorType=2,attackLine=0,organType=2,dx=2000)]
  f=fixture(radius,candidates,attack_line=4,**kwargs);assert f['selected']==(10 if kwargs.get('controller_kind')in[0,2]or kwargs.get('current_line')is False else 11 if kwargs.get('excluded_organ_type')==1 else 0);fixtures.append(f)
for candidates in itertools.permutations([dict(id=10,actorType=2,attackLine=5,dx=1000),dict(id=11,actorType=2,attackLine=4,dx=3000),dict(id=12,actorType=2,attackLine=0,dx=3000),dict(id=13,actorType=0,dx=4000)]):
 f=fixture(8500,list(candidates),attack_line=4);assert f['selected']==next(c['id']for c in candidates if c['id']in[11,12]);fixtures.append(f)
assert len(fixtures)==444
code=[]
for a,n in [*LINE_CODE,(0x2d16b44,0x1d0),(0x2e0e22c,0x65c),(0x3dce078,0x40)]:
 raw=read(a,n);code.append(dict(rva=hex(a),length=n,bytesHex=raw.hex(),sha256=sha(raw),instructions=[dict(rva=hex(i.address),op=i.mnemonic,args=i.op_str)for i in cs.disasm(raw,a)]))
result=dict(schemaVersion=1,binarySha256=sha(binary.read_bytes()),relocationImageSha256=sha(ELF.read_bytes()),authority='Whole original primary nearest initializer/callback, controller-kind helper, structure row getter, handle copier and same-cell subtraction under prepared eligibility. Whole ObjAgent wrapper replayed with singleton/query stubs. Selected original spawn-route copy block replayed; no live app invocation.',dependencies=deps,
 field=dict(name=fieldName,typeDefinitionIndex=13261,metadataFieldIndex=fieldIndex,metadataTypeFieldStart=typeRow[8],metadataNameBytesHex=fieldName.encode().hex(),metadataFieldBytesHex=metadata[fields+fieldIndex*12:fields+(fieldIndex+1)*12].hex(),rawOffset=routeOffset,registeredOffset=registeredOffset,metadataSha256=sha(metadata),registeredBytesHex=start.hex(),registeredSha256=sha(start),capturePath=str(captureDir),startReceipt=json.loads((captureDir/'organ-registered-offsets.bin.json').read_bytes()),endReceipt=json.loads((captureDir/'organ-registered-offsets-end.bin.json').read_bytes()),historicalWholeSourceTableEquality=capture['sourceStaticTable']),
 structureTable=dict(key=entity['sourceKey'],sha256=sha(table),recordSize=280,recordStart=152),structures=structures,waveRoutes=routes,dispatch=dispatch,wrapperCalls=calls,fixtures=fixtures,code=code,
 contract=dict(filter='Only when currentLine byte234 is true, source is a valid ActorType1 with controller virtualF8 returning1, candidate has a valid Organ controller/config, and both route values are nonzero: reject if source controller1f0 differs from candidate ResOrganCfgInfo.iAktRouteID68. Target route0 and source route0 bypass route matching. Non-organ candidates are unaffected.',
 sourceRoute='Selected native spawn copy2cc1b9c..1bac reads owner.b8 SoldierRegion.RouteIDa8 and writes admitted spawned controller1f0. Each fixture executes this exact four-instruction block before the whole selector.',
 scope='Authored normal-tree primary call(range,abandonedId,25,true,false). Original wrapper sets excluded organ type0 and retained-target shortcutfalse. Native broadphase, effective sight, attackability/visibility and full BT cadence remain separate.',
 stubs=['Profiling no-op','Declared source controller-kind producer returns fixture input (ordinary1)','No camp-relation override table','Declared attackability and receiver booleans','Prepared same-cell actor position producers'],
 game='23 normal keys retain their raw-sight prepared input and stable Game unit order. World spawning supplies the authored region route ID. Known selected structure rows supply exact source iAktRouteID. Unknown route/config inputs keep preceding eligibility; siege selection remains separate.'),
 limits=['No native full-query broadphase execution: whole initializer/callback/ranking kernel uses prepared ordered candidates. Whole query code and relocation dispatch are retained as static facts.','Controller virtualF8 result1 is a declared ordinary input, not an exhaustive concrete-class factory proof.','No full native target retention/replacement, effective sight installation/modifiers, current mode override/route reassignment or native scheduling claim.','Native abandoned IDs, special jungle subtype25, summoned actors and additional caller organ-type exclusions remain outside current Game policy.','Historical registered offsets/source-table equality authenticate that captured source revision, not a current process instance.'])
out=ROOT/'public/reference/native-minion-behavior/current-line.json';data=(json.dumps(result,indent=2)+'\n').encode();changed=not out.exists()or out.read_bytes()!=data
if changed:out.write_bytes(data)
print(json.dumps(dict(sha256=sha(data),fixtures=len(fixtures),structures=len(structures),routes=routes,written=int(changed))))
