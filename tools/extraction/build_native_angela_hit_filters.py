#!/usr/bin/env python3
"""Bind selected S1 organ-exclusion polarity to native consumers and passive initialized data."""
from pathlib import Path
import hashlib,json,struct
from elftools.elf.elffile import ELFFile
from capstone import Cs,CS_ARCH_ARM64,CS_MODE_LITTLE_ENDIAN
root=Path(__file__).resolve().parents[2];ref=Path('/Users/teodev/Developer/hok-reference');rec=ref/'recovered';live=ref/'android-runtime';base=0x72faec6000
sha=lambda b:hashlib.sha256(b).hexdigest()
def load(p):return json.loads(p.read_text())
sourcePath=root/'public/reference/native-combat/angela-s1-repeat.json';source=load(sourcePath);binary=rec/'libGameCore-valid.so';b=binary.read_bytes();f=binary.open('rb');elf=ELFFile(f);segments=[dict(s.header)for s in elf.iter_segments()if s['p_type']=='PT_LOAD'];cs=Cs(CS_ARCH_ARM64,CS_MODE_LITTLE_ENDIAN)
def raw(a,n):
 s=next(s for s in segments if s['p_vaddr']<=a and a+n<=s['p_vaddr']+s['p_filesz']);o=a-s['p_vaddr']+s['p_offset'];return o,b[o:o+n]
def code(name,a,n):
 o,d=raw(a,n);return{'name':name,'rva':hex(a),'sourceFileOffset':hex(o),'byteLength':n,'bytesHex':d.hex(),'bytesSha256':sha(d),'assembly':[f'{i.address:x}: {i.mnemonic} {i.op_str}'for i in cs.disasm(d,a)]}
captures={}
for n in ['actor-kind-jump-table','template-default-q3','category-slot','slots','category-code','dispatch-skip-code','filter-cascade-code','dictionary-clear-slot','dictionary-clear-code-correct']:
 p=live/f'angela-hit-filter-{n}.bin';d=p.read_bytes();j=load(p.with_suffix('.bin.json'));assert len(d)==j['length']and sha(d)==j['sha256']and j['pid']==3236;captures[n]={'receipt':j,'bytesHex':d.hex()}
for n,a in [('category-code',0x2f4c2c0),('dispatch-skip-code',0x2f499cc),('filter-cascade-code',0x2f4b534)]:
 d=bytes.fromhex(captures[n]['bytesHex']);assert int(captures[n]['receipt']['address'],16)==base+a and d==raw(a,len(d))[1]
slots=bytes.fromhex(captures['slots']['bytesHex']);slotMap={hex(0x4ae5048+i):hex(struct.unpack_from('<Q',slots,i)[0]-base)for i in[0,0x20,0x30]};assert slotMap=={'0x4ae5048':'0x2f4b534','0x4ae5068':'0x2f4b7a0','0x4ae5078':'0x2f4c2c0'}
jump=bytes.fromhex(captures['actor-kind-jump-table']['bytesHex']);targets=[0x2f4c300+x*4 for x in struct.unpack('<12H',jump)];assert targets[:3]==[0x2f4c300,0x2f4c31c,0x2f4c338]
q3=bytes.fromhex(captures['template-default-q3']['bytesHex']);assert struct.unpack('<4i',q3)==(0,0,-1,5)
metaPath=rec/'global-metadata-o0.dat';meta=metaPath.read_bytes();so,_=struct.unpack_from('<II',meta,24);to,tl=struct.unpack_from('<II',meta,160);fo,_=struct.unpack_from('<II',meta,96);fd,fl=struct.unpack_from('<II',meta,64);do,_=struct.unpack_from('<II',meta,72)
def st(i):return meta[so+i:meta.index(0,so+i)].decode()
defs={struct.unpack_from('<i',meta,i)[0]:struct.unpack_from('<iii',meta,i)[1:]for i in range(fd,fd+fl,12)};enums=[]
for ti in range(tl//88):
 t=struct.unpack_from('<8I8i8H2I',meta,to+ti*88)
 if st(t[0])=='ActorTypeDef'and st(t[1])=='CoreDef':
  for i in range(t[8],t[8]+t[18]):
   if i in defs:
    di=do+defs[i][1];v=meta[di];assert v<128 and v%2==0;enums.append({'name':st(struct.unpack_from('<I',meta,fo+i*12)[0]),'value':v//2,'fieldIndex':i,'metadataConstantOffset':di,'encodedByte':v})
assert {x['name']:x['value']for x in enums if x['value']<=2}=={'ACTOR_TYPE_HERO':0,'ACTOR_TYPE_MONSTER':1,'ACTOR_TYPE_ORGAN':2}
tracks=[]
for child in source['source']['children']:
 for track in child['hitTracks']:
  event=track['events'][0];properties={p['name']:p['value']for p in event['properties']};indices={p['propertyIndex']for p in event['properties']};assert 76 not in indices;assert properties['bFileterOrgan']is True and properties['TargetSkillCombine_1']==142100 and 29 not in indices and 30 not in indices
  tracks.append({'childKey':child['key'],'childSourceSha256':child['sourceSha256'],'trackIndex':track['index'],'startMs':event['startMs'],'durationMs':event['durationMs'],'bFileterOrgan':True,'organFlagFieldOffset':'0x262','organFlagPropertyIndex':28,'omittedOrganMaskPropertyIndex':29,'omittedEnemyOrganExceptionPropertyIndex':30,'properties':properties})
assert len(tracks)==10
ranges=[code(*x)for x in[
 ('actor-category dispatch and hero/monster/organ cases',0x2f4c2c0,0x140),
 ('duration organ flag and subtype mask dispatch',0x2f4c500,0x38),
 ('organ mask negative bypass',0x2f4c5f0,0x30),
 ('organ fallback flag and enemy-organ exception',0x2f4c6b4,0x124),
 ('normal organ returns category exclusion true',0x2f4c844,0xb8),
 ('non-monster category success return',0x2f4c9d0,0x1c),
 ('category bool consumer skip',0x2f4bb18,0x38),
 ('filter cascade true propagation',0x2f4b534,0xe0),
 ('hit dispatcher rejects filter true',0x2f499cc,0x38),
 ('rejected hit dispatcher returns zero',0x2f49cf4,0x28),
 ('template default loads and clear interval',0x3512b24,0x18c),
 ('per-target collide-limit dictionary consumer',0x2f4ce60,0x140),
 ('accepted-hit per-target counter update',0x2f51820,0x110),
 ('normal Duration optional total-collision limit',0x2f51aa0,0x14),
 ('normal Duration optional total-limit continuation',0x2f51cfc,0x4c),
 ('component enter clears collision dictionaries',0x2f4786c,0x54),
]]
clearBytes=bytes.fromhex(captures['dictionary-clear-code-correct']['bytesHex'])[:24];assert int(captures['dictionary-clear-code-correct']['receipt']['address'],16)==base+0x2c355f8;assert struct.unpack('<Q',bytes.fromhex(captures['dictionary-clear-slot']['bytesHex']))[0]==base+0x2c355f8
runtimeCode=[{'name':'dictionary clear actual initialized code','rva':'0x2c355f8','bytesHex':clearBytes.hex(),'bytesSha256':sha(clearBytes),'assembly':[f'{i.address:x}: {i.mnemonic} {i.op_str}'for i in cs.disasm(clearBytes,0x2c355f8)]}]
proof={'schemaVersion':1,'authority':'Original native code/source AGE fields plus receipt-checked passive initialized data; no target calls or writes','codeVersion':'12.1.1.6','runtimeQualification':'Existing PID3236; startup assets may contain12.1.1.7diff. No native successful-hit scenario or active S1 cast observed.','source':{'url':'/reference/native-combat/angela-s1-repeat.json','sha256':sha(sourcePath.read_bytes()),'combineId':142100,'tracks':tracks},'nativeBinary':{'sha256':sha(b),'sourcePath':str(binary)},'metadata':{'sha256':sha(meta),'type':'CoreDef.ActorTypeDef','constants':enums},'slots':slotMap,'categoryJumpTable':{'runtimeAddress':captures['actor-kind-jump-table']['receipt']['address'],'kindToBranch':[hex(x)for x in targets],'qualification':'Static file table is encoded and is not used as the initialized runtime switch table.'},'normalOrganExclusion':{'excluded':True,'actorType':2,'field':'bFileterOrgan','fieldOffset':'0x262','propertyIndex':28,'polarity':'true means reject candidate before hit apply','mask':{'fieldOffset':'0x158','propertyIndex':29,'omittedInAllSelectedTracks':True,'constructorSourceQuadRuntimeRva':'0x102b970','capturedQuadWords':list(struct.unpack('<4i',q3)),'value':-1},'enemyOrganException':{'fieldOffset':'0x263','propertyIndex':30,'omittedInAllSelectedTracks':True,'constructorClear':'3512ca8 stores zero q0 at254..263','value':False},'derivation':['ActorRoot+58 type2 dispatches2f4c338→duration branch2f4c3e8.','Source bFileterOrgan=true takes mask path; captured constructor mask−1 takes2f4c60c→2f4c6b4.','Fallback Organ=true and omitted enemy-organ exceptionfalse retain w21=true.','Type2 is not monster1, so2f4c890→2f4c8f4→2f4c9e4 returns1.','Category consumer2f4bb30 propagates1; cascade2f4b554 returns1; hit dispatcher2f499e4 branches to2f49cf4 and returns0 before applying selected combine.']},'otherCategoryFindings':{'hero':'Type0 directly uses bFilterHero. First selected track excludes heroes; second does not set that flag.','monster':'Type1 uses bFileterMonter then additional subtype/config-specific predicates; full omitted-default/category resolution remains qualified.','call':'Type4 has actor flags and a distinct bFilterCallActor predicate; universal CALL policy not inferred.'},'collisionCounters':{'perTarget':'2f4ce60 reads component dictionary+1d0 by target ActorRoot+34 ID and rejects when existing count>=CollideMaxCount>=1. Selected limit1 thus prevents another accepted dispatch to the same target in that component until its count is cleared.','increment':'2f51868..80 increments existing per-target count;2f518fc..928 inserts count1 for a new target. This is accepted dispatch accounting, not observed HP damage success.','reset':'2f47880..898 clears that component dictionary on enter. It is not a proved global per-cast target set across all child actions/tracks.','total':'Omitted property76 attemplate1a0 defaults−1 and disables the separate component+330/+336 total-collision limiter. TriggerActorCount feeds a separate candidate budget at2f4e638. Full traversal/order/budget semantics remain open.'},'code':ranges,'runtimeCode':runtimeCode,'captures':captures,'limits':['Normal unchanged source Duration branch only; template/property overrides or native patch hooks remain separate.','Exclusion proof covers normal ACTOR_TYPE_ORGAN targets, not every target category or special organ/player proxy.','Two source tracks carry separate event records; their full trigger/collision dedupe interaction, instance sharing/lifetime and target traversal are not inferred from triggerId2 or counts32/1.','Per-target count means accepted native dispatch, not necessarily a positive HP change.','The first hand-calculated dictionary-clear read was at the wrong address and is excluded; only the receipt-validated corrected address base+2c355f8 is used.','No full projectile trajectory, full collision geometry, collision scheduling or all-category eligibility model is supplied.']}
out=root/'public/reference/native-combat/angela-s1-hit-filters.json';out.write_text(json.dumps(proof,indent=2)+'\n');h=sha(out.read_bytes());module=root/'src/native-angela-hit-filter-profile.ts';module.write_text('// Generated by tools/extraction/build_native_angela_hit_filters.py.\nexport const NATIVE_ANGELA_HIT_FILTER_PROFILE = '+json.dumps({'proofUrl':'/reference/native-combat/angela-s1-hit-filters.json','proofSha256':h,'skillId':14210,'combineId':142100,'normalOrganActorType':2,'excludeNormalOrgans':True,'scope':'Selected original S1 Duration tracks with captured constructor defaults; full native collision/filtering remains separate'},separators=(',',':'))+' as const;\n');print(out,h)
