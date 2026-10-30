#!/usr/bin/env python3
"""Preserve exact selected ActorInfo→behaviac XML programs, without an AI adapter."""
from pathlib import Path
import hashlib,json,struct,sys,collections,xml.etree.ElementTree as ET
ROOT=Path(__file__).resolve().parents[2]; REF=Path('/Users/teodev/Developer/hok-reference')
sys.path.insert(0,str(REF/'recovered'))
from angela_death_static import read,cs
from native_source_thunk import resolve,source_relocations
sha=lambda b:hashlib.sha256(b).hexdigest()
def key(path):
 b=path.lower().replace('\\','/').encode();f=0x5bd1e995;r=0xab9423a7
 for c in b:f=((f*33)^c)&0xffffffff
 for c in reversed(b):r=((r*33)^c)&0xffffffff
 return struct.pack('<II',f,r).hex()
def ast(e):
 d=dict(tag=e.tag,attributes=dict(e.attrib),children=[ast(c)for c in e])
 if e.text and e.text.strip():d['text']=e.text
 return d
cfgPath=ROOT/'public/reference/native-jungle-config/configured-actors.json';cfg=json.loads(cfgPath.read_bytes())
outdir=ROOT/'public/reference/native-jungle-combat';xmlout=outdir/'behaviors';xmlout.mkdir(parents=True,exist_ok=True)
actors={};programs={}
for identity,c in cfg['profiles'].items():
 p=ROOT/'public/reference/native-jungle-config'/f"{c['actorInfoKey']}.xml"
 if not p.exists():
  actors[identity]=dict(cfgId=c['cfgId'],difficulty=c['difficulty'],admitted=False,reason='ActorInfo literal unresolved; no substitute');continue
 assert sha(p.read_bytes())==c['configuredShape']['actorInfoSha256']
 xml=ET.fromstring(p.read_bytes()); entries=list(xml.iter('BtResourcePath'));assert len(entries)==1
 path=entries[0].text;logical='/RawAssets/Shared/BtExported/'+path+'.xml';k=key(logical);b=(REF/'volume-0'/f'{k}.bin').read_bytes();tree=ET.fromstring(b)
 assert tree.attrib==dict(name=path,agenttype='behaviac::ObjAgent',version='5')
 actors[identity]=dict(cfgId=c['cfgId'],difficulty=c['difficulty'],actorInfoKey=c['actorInfoKey'],actorInfoSha256=sha(p.read_bytes()),btResourcePath=path,programKey=k,skillIds=c['skillIds'],admitted=True)
 if k in programs:continue
 (xmlout/f'{k}.xml').write_bytes(b)
 nodes=list(tree.iter('node'));ids=[n.attrib['id']for n in nodes];assert len(ids)==len(set(ids))
 methods=[]
 for n in nodes:
  for prop in n.findall('property'):
   for field,value in prop.attrib.items():
    if 'Self.behaviac::ObjAgent::' in value and '(' in value:methods.append(dict(nodeId=n.attrib['id'],nodeClass=n.attrib['class'],property=field,expression=value))
 programs[k]=dict(key=k,logicalPath=logical,sourceSha256=sha(b),sourceBytes=len(b),url=f'/reference/native-jungle-combat/behaviors/{k}.xml',nodeCount=len(nodes),classCounts=dict(collections.Counter(n.attrib['class']for n in nodes)),parameters=[dict(x.attrib)for x in tree.findall('./pars/par')],methodExpressions=methods,tree=ast(tree))
assert len(programs)==5 and sum(a['admitted']for a in actors.values())==25
slices=[]
for label,a,n in [('manager-init-prefix-format',0x264d004,0x180),('resource-loader',0x264d2b4,0x3a0),('path-concat',0x264d8b0,0x1e0),('agent-resource-consumer',0x27d0e9c,0x118)]:
 b=read(a,n);slices.append(dict(label=label,rva=hex(a),bytesHex=b.hex(),sha256=sha(b),instructions=[dict(rva=hex(i.address),mnemonic=i.mnemonic,operands=i.op_str)for i in cs.disasm(b,a)]))
literals=[]
for a,n,expected in [(0x1094cc5,11,b'BtExported\0'),(0x10dd71d,5,b'.xml\0')]:
 b=read(a,n);assert b==expected;literals.append(dict(rva=hex(a),bytesHex=b.hex(),sha256=sha(b)))
depPaths=[cfgPath,ROOT/'public/reference/native-combat/actor-agent-resource-role.json',ROOT/'public/reference/native-jungle-combat/attack-programs.json']
proof=dict(schemaVersion=1,sourceVersion='12.1.1.6',authority='Exact ActorInfo BtResourcePath joins and complete ordered authored behaviac XML trees; no selected native AI execution or cadence adapter.',dependencies=[dict(path='/'+str(p.relative_to(ROOT/'public')),sha256=sha(p.read_bytes()))for p in depPaths],actors=actors,programs=programs,loader=dict(prefix='BtExported',format=1,extension='.xml',initializationConditional=True,slices=slices,literals=literals,sourceThunkJoins=[resolve(a)for a in [0x2cfd010,0x2cfd184]],slots={'0x4a78298':'0x264cfec','0x4a783b0':'0x264d2b4','0x4a78368':'0x264d18c','0x4a78378':'0x264d1fc','0x4a78440':'0x264e0ec','0x4b248b8':'0x35152b4'}),admission=dict(authoredTreeAndConfiguredJoins=True,currentNativeTreeSelected=False,nativeCompositeScheduling=False,objAgentMethodBindings=False,attackCadenceAdapter=False),limits=['Prefix/format source initialization is retained; current manager globals and later overrides were not observed.','Resource key uses established Shared raw-asset namespace; exact XML behavior name/agent identity is checked.','Node ordering/properties/attachments are preserved, not executed by this profile; source names alone do not prove native BT kernel semantics.','IsUseSkillCompleted waits are authored conditions, not a fixed timer. IsSkillCDReady and zero skill CD do not alone prove repeated attack cadence.','Stochastic branches, pursuit/endurance/target conditions and ResultOption values remain in the exact tree.','Missing16410 ActorInfo remains unresolved; no generic AI substitution.'])
for cell,target in proof['loader']['slots'].items():
 assert source_relocations()[int(cell,16)]==(1027,int(target,16))
out=outdir/'behaviors.json';out.write_text(json.dumps(proof,indent=2)+'\n')
compact=dict(proofSha256=sha(out.read_bytes()),actors=actors,programs={k:{f:p[f]for f in ['key','logicalPath','sourceSha256','sourceBytes','url','nodeCount','classCounts']}for k,p in programs.items()},admission=proof['admission'])
(ROOT/'src/native-jungle-behavior-profile.ts').write_text('// Generated by build_native_jungle_behaviors.py; authored source only. No AI scheduler.\nexport const NATIVE_JUNGLE_BEHAVIOR_PROFILE = '+json.dumps(compact,separators=(',',':'))+' as const;\n')
print(sha(out.read_bytes()),len(actors),len(programs))
