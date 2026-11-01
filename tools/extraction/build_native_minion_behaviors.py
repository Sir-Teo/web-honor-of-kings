#!/usr/bin/env python3
"""Bind all selected lane ActorInfo resources to complete authored behaviac trees.

Offline source joins and original frame-gate fixtures; no live target or AI adapter.
"""
from pathlib import Path
import collections,hashlib,json,struct,sys,xml.etree.ElementTree as ET
from unicorn import Uc,UC_ARCH_ARM64,UC_MODE_ARM
from unicorn.arm64_const import UC_ARM64_REG_X0,UC_ARM64_REG_W0,UC_ARM64_REG_W1,UC_ARM64_REG_LR
ROOT=Path(__file__).resolve().parents[2];REF=Path('/Users/teodev/Developer/hok-reference')
sys.path[:0]=[str(ROOT/'tools/extraction'),str(REF/'recovered')]
from angela_death_static import read,cs,p as binary
from native_source_thunk import resolve,source_relocations,ELF
sha=lambda b:hashlib.sha256(b).hexdigest()
written=0
def write_if_changed(path,b):
 global written
 if path.exists()and path.read_bytes()==b:return
 path.write_bytes(b);written+=1
assert sha(binary.read_bytes())=='6af82b5f4baaf6cf86140dd25f5cfceb943c2ab9b81af5569da53abb2f481d40'
def asset_key(path):
 b=path.lower().replace('\\','/').encode();f=0x5bd1e995;r=0xab9423a7
 for c in b:f=((f*33)^c)&0xffffffff
 for c in reversed(b):r=((r*33)^c)&0xffffffff
 return struct.pack('<II',f,r).hex()
def ast(e):
 return dict(tag=e.tag,attributes=dict(e.attrib),children=[ast(c)for c in e])
folder=ROOT/'public/reference/native-minion-behavior';folder.mkdir(exist_ok=True)
metricPath=ROOT/'public/reference/native-combat/attack-metric-profile.json';metrics=json.loads(metricPath.read_bytes())
statPath=ROOT/'public/reference/native-entities/minion-stat-profile.json';stats=json.loads(statPath.read_bytes())
monster=(REF/'volume-0'/(stats['source']['key']+'.bin')).read_bytes();assert sha(monster)==stats['source']['sha256']
actors={};programs={};dependencies={}
for key,m in metrics['minions'].items():
 infoPath=ROOT/'public'/m['actorInfo']['path'].lstrip('/');infoBytes=infoPath.read_bytes();assert sha(infoBytes)==m['actorInfo']['sha256']
 dependencies[m['actorInfo']['path']]=sha(infoBytes)
 entries=list(ET.fromstring(infoBytes).iter('BtResourcePath'));assert len(entries)==1
 path=entries[0].text;logical='/RawAssets/Shared/BtExported/'+path+'.xml';asset=asset_key(logical)
 b=(REF/'volume-0'/(asset+'.bin')).read_bytes();tree=ET.fromstring(b)
 assert tree.attrib==dict(name=path,agenttype='behaviac::ObjAgent',version='5')
 kind='normal'if path=='WrapperAI/Soldier/BTSoldierNormal_ChangeAtkSpd'else'siege'if path=='WrapperAI/Soldier/BTSoldierSiege_ChangeAtkSpd'else None
 assert kind
 s=stats['units'][key];index=s['sourceRowIndex'];raw=monster[152+index*624:152+(index+1)*624]
 assert struct.unpack_from('<2i',raw)==(m['cfgId'],m['difficulty'])
 assert struct.unpack_from('<i',raw,28)[0]==s['raw']['iSightR']
 actors[key]=dict(cfgId=m['cfgId'],difficulty=m['difficulty'],actorInfoUrl=m['actorInfo']['path'],actorInfoSha256=sha(infoBytes),programKey=asset,kind=kind,
  rawSightRadius=s['raw']['iSightR'],sourceRowIndex=index,sourceRowBytesHex=raw.hex(),sourceRowSha256=sha(raw))
 if asset in programs:continue
 write_if_changed(folder/(asset+'.xml'),b)
 nodes=list(tree.iter('node'));assert len(nodes)==len({n.attrib['id']for n in nodes})
 methods=[]
 for n in nodes:
  for prop in n.findall('property'):
   for field,value in prop.attrib.items():
    if 'Self.behaviac::ObjAgent::'in value and '('in value:methods.append(dict(nodeId=n.attrib['id'],nodeClass=n.attrib['class'],property=field,expression=value))
 programs[asset]=dict(logicalPath=logical,url='/reference/native-minion-behavior/'+asset+'.xml',sourceSha256=sha(b),sourceBytes=len(b),nodeCount=len(nodes),classCounts=dict(collections.Counter(n.attrib['class']for n in nodes)),methodExpressions=methods,tree=ast(tree))
assert len(actors)==31 and len(programs)==2 and collections.Counter(a['kind']for a in actors.values())==dict(normal=23,siege=8)
crcPath=ROOT/'public/reference/native-jungle-combat/xml-method-crc-table.bin';table=crcPath.read_bytes();assert sha(table)=='12f3e0576d447eb37b36d82ba0c1c5481b8f0d12fdc70347ce4a076b229d4c86';tab=struct.unpack('<256I',table)
def hashname(s):
 b=s.encode();v=0xffffffff
 for c in b+bytes([len(b)&255]):v=tab[(v^c)&255]^(v>>8)
 return v
selected=[('GetSightArea',0x3730df8,0x37391b0),('CanUpdateCurFrame',0x372da68,0x3738ba0),('IsTargetCanBeAttacked',0x3732bcc,0x3739558),('IsSkillMoveToTarget',0x3735210,0x373997c),('MoveToSkillTargetWithRange',0x372dfec,0x3738c30),('GetNewTargetByPriorityAtkCurLine',0x3736704,0x3739bc8),('GetNearestEnemyWithPriorityWithoutJungleMonster',0x3737220,0x3739d00),('GetNearestEnemyWithoutJungleMonsterAndCallActorWithoutActorWithAtkCurLine',0x3736a6c,0x3739c28),('GetNearestEnemyWithoutJungleMonsterAndCallActorWithoutActor',0x3736bb4,0x3739c4c),('IsUseSkillCompleted',0x37323a4,0x3739480)]
bindings={}
for name,pc,wrapper in selected:
 ix=list(cs.disasm(read(pc-0x48,0x54),pc-0x48));v=None;adrp=None;joined=None
 for i in ix:
  if i.mnemonic=='adrp'and i.op_str.startswith('x1, #'):adrp=int(i.op_str.split('#')[1],0)
  if i.mnemonic=='add'and i.op_str.startswith('x1, x1, #'):joined=adrp+int(i.op_str.split('#')[1],0)
  if i.op_str.startswith('w1, #'):
   imm=int(i.op_str.split('#')[1].split(',')[0],0)
   if i.mnemonic=='mov':v=imm
   elif i.mnemonic=='movk'and v is not None:v=(v&65535)|(imm<<16)
 assert v==hashname(name)and joined==wrapper,(name,hex(pc),v,joined)
 bindings[name]=dict(hash=v,registrationRva=hex(pc-0x48),registrationBytesHex=read(pc-0x48,0x54).hex(),sourceThunk=resolve(wrapper))
def section(label,a,n):
 b=read(a,n);return dict(label=label,rva=hex(a),bytesHex=b.hex(),sha256=sha(b),instructions=[dict(rva=hex(i.address),op=i.mnemonic,args=i.op_str)for i in cs.disasm(b,a)])
code=[section('complete-CanUpdateCurFrame',0x2d13d7c,0x28),section('complete-GetSightArea-wrapper',0x2cfe1ec,0x30),section('complete-controller-sight-getter',0x358adb0,0x20),section('monster-row-sight-to-static10',0x2a1c1cc,12)]
fixtures=[]
for current,previous in [(0,0),(2,0),(3,0),(4,0),(0,0xffffffff),(2,0xffffffff),(0xffffffff,0),(5,10)]:
 for period in [0,3,0xffffffff]:
  for flag in [0,1]:
   u=Uc(UC_ARCH_ARM64,UC_MODE_ARM);u.mem_map(0x2d13000,4096);u.mem_map(0x100000,4096);u.mem_write(0x2d13d7c,read(0x2d13d7c,0x28))
   u.mem_write(0x1000d8,struct.pack('<I',current));u.mem_write(0x1000e4,struct.pack('<I',previous));u.mem_write(0x100105,bytes([flag]))
   for reg,val in [(UC_ARM64_REG_X0,0x100000),(UC_ARM64_REG_W1,period),(UC_ARM64_REG_LR,0x100800)]:u.reg_write(reg,val)
   u.emu_start(0x2d13d7c,0x100800,count=16);result=bool(u.reg_read(UC_ARM64_REG_W0));after=u.mem_read(0x100105,1)[0]
   assert result==(((current-previous)&0xffffffff)>=period)and after==(1 if result else flag)
   fixtures.append(dict(currentD8=current,previousE4=previous,period=period,flag105Before=flag,result=result,flag105After=after))
relocations=source_relocations();slots={hex(a):hex(relocations[a][1])for a in [0x4b2a3a0,0x4ac4b48]};assert slots=={'0x4b2a3a0':'0x358adb0','0x4ac4b48':'0x2c2e208'}
for path in [metricPath,statPath,crcPath,ROOT/'public/reference/native-jungle-combat/ai-skill-methods.json',ROOT/'public/reference/native-jungle-combat/behaviors.json']:
 dependencies['/'+str(path.relative_to(ROOT/'public'))]=sha(path.read_bytes())
proof=dict(schemaVersion=1,binarySha256=sha(binary.read_bytes()),relocationImage=dict(path=str(ELF),sha256=sha(ELF.read_bytes())),authority='Exact31 ActorInfo joins, two complete authored trees, ten CRC/registration/thunk joins and48 complete original frame-gate fixtures. No active native AI or gameplay adapter.',
 dependencies=[dict(url=u,sha256=h)for u,h in sorted(dependencies.items())],actors=actors,programs=programs,methodBindings=bindings,code=code,slots=slots,frameGateFixtures=fixtures,
 contract=dict(frameGate='Unsigned32(D8-E4)>=period; true sets105=1, false retains it. Meaning/population/reset of these fields and selected caller periods remain unjoined.',sight='GetSightArea→controller reads ActorRoot188.property4e0 then getter2c2e208(flag1,0). Raw table iSightR+28→ActorStaticData10 is bound; complete property installation/current modifiers are not.',tree='Exact ordered XML includes normal retention/reselection, siege priority, approach/completion waits, route abandonment, control/death/game-over branches. XML names and result policies are declarations, not native consumer execution.'),
 limits=['No current actor/controller/tree selection, live class/method map or override state is observed.','TargetPriority_Organ numeric enum/priority worker, candidate filters, sorting, route distance, pursuit counters and full BT kernel scheduling remain unjoined.','Do not equate raw sight radius with current effective property without the remaining installation/modifier join.','Move predicates may include receiver/skill-specific branches; do not remove retreat or replace them from method names alone.','No Game/runtime module or shipping source asset contents are changed by this extractor.'])
out=folder/'profile.json';write_if_changed(out,(json.dumps(proof,indent=2)+'\n').encode());print(json.dumps(dict(sha256=sha(out.read_bytes()),actors=len(actors),programs=len(programs),nodes=[p['nodeCount']for p in programs.values()],methodBindings=len(bindings),frameGateFixtures=len(fixtures),written=written)))
