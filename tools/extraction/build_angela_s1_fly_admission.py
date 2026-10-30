#!/usr/bin/env python3
"""Bind original five S1 fly tracks to the ordinary default14200 skin filter.
Only retained artifacts and receipt-checked passive bytes; no target invocation.
"""
from pathlib import Path
import json, hashlib, struct
from capstone import Cs, CS_ARCH_ARM64, CS_MODE_LITTLE_ENDIAN
from elftools.elf.elffile import ELFFile

root=Path(__file__).resolve().parents[2]
reference=Path('/Users/teodev/Developer/hok-reference')
cache=reference/'recovered/angela-projectile-visual'
sha=lambda b:hashlib.sha256(b).hexdigest()
def load(p):return json.loads(p.read_text())
def linked(path):return {'url':'/'+str(path.relative_to(root/'public')),'sha256':sha(path.read_bytes())}
graphPath=root/'public/reference/native-combat/skill-damage-types.json'
trajectoryPath=root/'public/reference/native-combat/angela-s1-trajectory.json'
velocityPath=root/'public/reference/native-combat/angela-s1-velocity-gate.json'
dimensionPath=root/'public/reference/native-projectiles/dimension-hero-admission.json'
subsetPath=root/'public/reference/native-projectiles/skin-track-subset.json'
manifestPath=root/'public/assets/native/projectiles/angela-s1/manifest.json'
graph=load(graphPath);trajectory=load(trajectoryPath);velocity=load(velocityPath)
library=reference/'recovered/gamecore-live-executable/libGameCore-live-code.so'
blob=library.read_bytes()
with library.open('rb')as f:segments=[dict(s.header)for s in ELFFile(f).iter_segments()if s['p_type']=='PT_LOAD']
def source(a,n):
 s=next(s for s in segments if s['p_vaddr']<=a<a+n<=s['p_vaddr']+s['p_filesz'])
 o=s['p_offset']+a-s['p_vaddr'];return blob[o:o+n]
cs=Cs(CS_ARCH_ARM64,CS_MODE_LITTLE_ENDIAN);captures=[]
for name,a,n in [('filter-skin-helper',0x2c57a30,0x318),('filter-skin-call-order',0x2c565d8,0x118),('filter-skin-defaults',0x3da1fdc,0x120),('filter-skin-membership-code',0x3603df0,80)]:
 p=cache/(name+'.bin');b=p.read_bytes();j=load(p.with_suffix('.bin.json'))
 assert len(b)==n and sha(b)==j['sha256']and int(j['address'],16)==0x72faec6000+a and j['pid']==3236
 assert b==source(a,n)
 captures.append({'name':name,'rva':hex(a),'sha256':sha(b),'bytesHex':b.hex(),'runtimeEqualsRetainedLiveCode':True,'receipt':j,'assembly':[f'{i.address:x}: {i.mnemonic} {i.op_str}'for i in cs.disasm(b,a)]})
slot=cache/'filter-skin-membership-slot.bin';slotBytes=slot.read_bytes();slotReceipt=load(slot.with_suffix('.bin.json'))
assert sha(slotBytes)==slotReceipt['sha256']and int(slotReceipt['address'],16)==0x72faec6000+0x4b306d8
assert struct.unpack('<Q',slotBytes)[0]==0x72faec6000+0x3603df0
tail=velocity['captures']['velocity-filter-tail-stage-slots'];tailBytes=bytes.fromhex(tail['bytesHex'])
assert struct.unpack_from('<Q',tailBytes,0x70)[0]==0x72faec6000+0x2c57a30
assert struct.unpack_from('<Q',tailBytes,0x80)[0]==0x72faec6000+0x2c57d48
properties={p['name']:p for p in velocity['registeredSchema']['properties']}
assert {k:properties[k]['nativeFieldOffset']for k in ['bSelectSkinID','skinIDs','bSelectAvatarID','bSkinAvatarUseOr','HeroMainProperty']}=={'bSelectSkinID':0x127,'skinIDs':0x68,'bSelectAvatarID':0x128,'bSkinAvatarUseOr':0x129,'HeroMainProperty':0xe0}
rows=[]
logical='prefab_skill_effects/hero_skill_effects/142_caiwenji/meilin_fly_spell01'
for i,child in enumerate(trajectory['source']['children'],1):
 p=next(p for p in graph['programs']if p['key']==child['key'])
 assert p['sourceSha256']==sha((reference/'volume-0'/(p['key']+'.bin')).read_bytes())
 fly=next(t for t in p['tracks']if t['eventClass']=='AGE::TriggerParticle'and any(q['name']=='resourceName'and q['value']==logical for e in t['events']for q in e['properties']))
 assert fly['index']=={1:4,2:8,3:7,4:8,5:8}[i]
 assert fly['enabled']and fly['kind']==11 and fly['skinOrAvatarIds']==[14211]and fly['flags']==0
 e=fly['events'][0];ep={q['name']:q['value']for q in e['properties']}
 assert (e['startMs'],e['durationMs'],ep['targetId'],ep['applyActionSpeedToParticle'])==(200,700,2,False)
 producer=None
 if i==1:assert fly['conditions']==[]
 else:
  t=next(t for t in p['tracks']if t['index']==fly['conditions'][0]['id'])
  assert t['index']==(2 if i==3 else 3)and fly['conditions']==[{'id':t['index'],'value':False}]
  assert t['eventClass']=='AGE::FilterTargetType'and t['enabled']and t['kind']==0 and t['conditions']==[]
  e=t['events'][0];assert (e['startMs'],e['durationMs'])==(0,0)
  assert {q['name']:q['value']for q in e['properties']}=={'targetId':0,'bSelectSkinID':True,'skinIDs':[14206,14210]}
  producer={'track':t,'default14200Result':False,'reason':'Skin-list miss clears result; omitted avatar OR flag false selects OR of miss flags; later restore disabled by omitted HeroMainProperty=0.'}
 rows.append({'branch':i,'programKey':p['key'],'logicalPath':p['logicalPath'],'sourceSha256':p['sourceSha256'],'flyTrack':fly,'conditionProducer':producer,'default14200Kind11Allowed':True,'default14200ConditionsSatisfied':True,'default14200FlyAdmitted':True})
manifest=load(manifestPath);prefab=next(p for p in manifest['prefabs']if p['registry']['suffix']=='_LOD4')
particle=next(o for o in prefab['objects']if o['type']=='ParticleSystem');initial=particle['data']['InitialModule']
assert initial['startColor']['minMaxState']==0 and initial['startSize']['minMaxState']==0 and initial['size3D']is False
authored={'manifest':linked(manifestPath),'prefabRegistry':prefab['registry'],'particleIdentity':{'fileKey':particle['fileKey'],'pathId':particle['pathId']},'startColor':initial['startColor']['maxColor'],'startColorMode':0,'startSize':initial['startSize']['scalar'],'startSizeMode':0,'size3D':False,'transforms':[o for o in prefab['objects']if o['type']=='Transform'],'qualification':'Authored input values only. Does not derive particle ColorModule/gradient/simulation state, stream generation, billboard stretch, cutout triangulation or AGE object scale application.'}
proof={'schemaVersion':1,'authority':'Exact original12.1.1.6 AGE tracks and packaged prefab plus native FilterTargetType consumer/defaults; receipt-checked passive code, no target calls/writes/UI','scope':'Valid ordinary context142/default localSkin0 and unchanged literal properties; default14200 all-five base fly admission. Not observed active cast or selected runtime LOD.','source':{'graph':linked(graphPath),'trajectory':linked(trajectoryPath),'velocityFilterBinding':linked(velocityPath),'ordinaryKind11':linked(subsetPath),'dimensionBranchExclusion':linked(dimensionPath)},'context':{'actorId':142,'localSkin':0,'effectiveKey':14200,'selection':'Explicit original default-skin reconstruction context; no current tutorial actor142 claim'},'branches':rows,'native':{'originalLibrarySha256':sha((reference/'recovered/libGameCore-valid.so').read_bytes()),'derivedLiveCodeSha256':sha(blob),'skinHelper':'2c57a30','membershipSlot':'4b306d8','membershipTarget':'3603df0','membershipSlotReceipt':slotReceipt,'membershipSlotBytesHex':slotBytes.hex(),'properties':[properties[k]for k in ['bSelectSkinID','skinIDs','bSelectAvatarID','bSkinAvatarUseOr','HeroMainProperty']],'polarity':['2c57a50..a98: bSelectSkinID+127 and nonempty list+68 gate lookup.','2c57b7c..bac: actor context+50 →4a52dd0→235ea04/410aae8 effective key; index lookup3603df0 returns−1 for no member; cmn−1/cset EQ gives w21=miss.','2c57cb0 initializes w20=0 when omitted bSelectAvatarID+128=false.','2c57cec..d44: omitted bSkinAvatarUseOr+129=false chooses OR(w21,w20); any miss branches2c57d08 and clears component+2e. True flag instead requires both misses (AND).','2c55b94..ba4 calls4ac6f10→skin helper before later optional stages. The later nonzero-capable assignments2c55bec/2c55cdc/2c55d44/2c55de4 require bImmediateRevive115/bOnlySelf113/bOnlySelfAndSelfCallMonster114, all omitted zero.2c563b4 ANDs existing result and cannot restore it. Category helper2c571ec requires bFilterOrgan10e and actor type2, absent here. The separate initializer2c56724 precedes aggregate and is not a post-skin restore. Tail2c56648 calls4ac6f20→2c57d48; omitted HeroMainProperty+e0=0 skips sole remaining restoring assignment2c57de0. Other result stores in retained aggregate/helper region only clear.','Template3da20b8 zeroes q0,3da20c4 x8=this+113,3da20d4 clears113..132, including128/129; captured default quad atd4 includes e0=0.','Tick/result publication remains exact shared velocity FilterTargetType binding; no generic kind9/11 semantics substituted for this filter.'],'tailSlotsReceipt':tail['receipt'],'tailSlotsBytesHex':tail['bytesHex'],'captures':captures},'lod4AuthoredInputs':authored,'fixtures':[{'effectiveKey':k,'skinIDs':[14206,14210],'membershipIndex':([14206,14210].index(k)if k in [14206,14210]else -1),'skinMiss':k not in [14206,14210],'avatarMiss':False,'bSkinAvatarUseOr':False,'clearsResult':k not in [14206,14210]}for k in [14200,14206,14210,14211]],'limits':['All-five admission covers these serialized conditions and kind11 list only, not actor/object lifetime, resource-loading success, target validity, LOD selection or successful hit.','Action actor0 is an assumed valid ordinary hero142/default0 context. Type4 summon/disguise redirection branches remain excluded.','Native template/property-reference overrides and hooks can change predicate inputs.','Current patched runtime was used only for passive code equality/slots; original AGE/prefab resources remain12.1.1.6.','LOD4 authored start values are not a particle lifecycle/gradient/mesh implementation. No app source modified.']}
out=root/'public/reference/native-projectiles/angela-s1-fly-admission.json';out.write_text(json.dumps(proof,indent=2)+'\n');print(out,sha(out.read_bytes()))
