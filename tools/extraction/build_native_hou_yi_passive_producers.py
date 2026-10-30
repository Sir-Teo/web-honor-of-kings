"""Exact source main/side/extra SELF mapping; no S1 function55 installation claim."""
import json,struct
from build_native_hou_yi_s2_slow import ROOT,REF,sha,data
from decode_age_actions import header

def key(s):
 a=0x5bd1e995;c=0xab9423a7;b=s.lower().replace('\\','/').encode()
 for v in b:a=((a*33)^v)&0xffffffff
 for v in reversed(b):c=((c*33)^v)&0xffffffff
 return struct.pack('<II',a,c).hex()
def main():
 graphPath=ROOT/'public/reference/native-combat/skill-damage-types.json';graph=json.loads(graphPath.read_text());schemas=json.loads((REF/'android-runtime/age-damage-schemas/schemas.json').read_text());ss={s['eventTypeHash']:s for s in schemas['classes']};programs={p['logicalPath'].lower():p for p in graph['programs']};extras=[]
 def resolve(path):
  low=path.lower()
  if low in programs:return programs[low]
  canonical='/rawassets/shared/'+low+'.bytes';k=key(canonical);raw=(REF/'volume-0'/f'{k}.bin').read_bytes();h=header(raw);assert h['complete'];tracks=[]
  for t in h['tracks']:
   sc=ss[t['typeHash']];names={p['propertyIndex']:p for p in sc['properties']};events=[]
   for e in t['events']:
    props=[]
    for p in e['properties']:
     schema=names[p['propertyIndex']];v=bytes.fromhex(p['rawHex']);typ=schema['nativeValueTypeName'];value=p.get('lengthPrefixedUtf8Candidate')
     if p['isReference']:value={'reference':p['referenceName']}
     elif value is None and typ in ['int32','uint32']:value=struct.unpack('<i'if typ=='int32'else'<I',v[1:])[0]
     elif value is None and typ=='bool':value=bool(v[1])
     props.append({'name':schema['name'],'propertyIndex':p['propertyIndex'],'nativeType':typ,'value':value,'rawHex':p['rawHex']})
    events.append({'startMs':e['startRaw'],'durationMs':e['durationRaw'],'properties':props})
   tracks.append({'index':t['index'],'eventClass':sc['eventClass'],'enabled':t['enabled'],'kind':t['kind'],'conditions':t['conditions'],'events':events})
  p={'logicalPath':path,'canonicalRawPath':canonical,'key':k,'sourceSha256':sha(raw),'declaredDurationMs':h['durationRaw'],'tracks':tracks};programs[low]=p;extras.append(p);return p
 def hitMapping(path):
  p=resolve(path);hits=[];spawn=[]
  for t in p['tracks']:
   if not t['enabled']or t['kind']!=0:continue
   for e in t['events']:
    props={q['name']:q['value']for q in e['properties']}
    if t['eventClass']in['AGE::HitTriggerTick','AGE::HitTriggerDuration']:hits.append({'track':t['index'],'eventClass':t['eventClass'],'conditions':t['conditions'],'startMs':e['startMs'],'selfCombineIDs':[props.get('SelfSkillCombineID_'+str(i),0)for i in[1,2,3]]})
    if t['eventClass']=='AGE::SpawnBulletTick' and props.get('ActionName'):spawn.append(props['ActionName'])
  return {'logicalPath':p['logicalPath'],'key':p['key'],'sourceSha256':p['sourceSha256'],'acceptedHitTracks':hits,'spawnActionNames':spawn}
 prefix='prefab_characters/prefab_hero/169_HouYi/skill/';leafNames=['a1b1','a1b11','a1b12','a1b13','a4b0','a4b01','a4b02','a4b03','a4b11','a4b12'];rows=[hitMapping(prefix+n)for n in leafNames]
 for fan in ['a4b11s','a4b12s']:
  f=hitMapping(prefix+fan);rows.append(f)
  rows.extend(hitMapping(p)for p in f['spawnActionNames'])
 def ids(n):return [x for t in next(r for r in rows if r['logicalPath'].lower().endswith('/'+n))['acceptedHitTracks']for x in t['selfCombineIDs']if x]
 assert ids('a1b1')==[169920,169910] and ids('a1b11')==[169910,169920]
 assert all(ids(n)==[169920,169910]for n in ['a4b0','a4b01']);assert all(ids(n)==[169910]for n in ['a4b02','a4b03'])
 extraNames=['a4b11','a4b12']+['a4b'+a+'s'+b for a in ['11','12']for b in ['1','2','3']];assert all(ids(n)==[]for n in extraNames)
 profile={'ordinary-main':[169920,169910],'strengthened-main':[169910,169920],'strengthened-side':[],'s1-normal-main':[169920,169910],'s1-strengthened-main':[169920,169910],'s1-strengthened-side':[169910],'s1-extra':[]}
 deps=[]
 for n in ['skill-damage-types.json','hou-yi-passive-dispatch.json']:
  p=ROOT/'public/reference/native-combat'/n;deps.append({'url':'/reference/native-combat/'+n,'sha256':sha(p.read_bytes())})
 proof={'schemaVersion':1,'codeVersion':'12.1.1.6','scope':'Exact accepted-hit producerSELForder under explicitlyselectedordinary/S1A4families; no automaticS1active→16903installationclaim','dependencies':deps,'profile':profile,'producers':rows,'extraPrograms':extras,'sourceBranch':{'S1root':'SourceS1local0Self169100; exactfunction55slotinstallerandS1active-to-A4selectedrootadmissionremainoutsideprofile.','A4main':'A4rootmainSpawnBullet local200 usesActionA4B0,StrengthenA4B00. A4B00spawnsA4B01/02/03.','A4extras':'A4rootHitTriggerDurationtargetquerylocal200 usesarraysA4B11/A4B12 andstrengthenarraysA4B11s/A4B12s; eachstrengthenedextrafanoutchildhasnoSELF. Exacttargetquery/admissionremainsseparate.','omittedSelfDefault':'HitTriggerTickctor28eab64 stpzero at68 clearsSELF1/2/3; sourceomissionis0,notan assumedmatchingmainmechanic.','specialExclusion':'A1B2/A1B21/22/23andA4B2HitTriggerDurationtracksdisabled; A4B21/22/23 specialroutesareseparate andnotmappedhere.'},'code':[{'rva':hex(0x28eab18),'sha256':sha(data(0x28eab18,0x58)),'bytesHex':data(0x28eab18,0x58).hex()}],'limits':['Gamecanexplicitlymapitschosenfallbackmain/side/extraprojectilestotheseproducercontractswithoutclaimingnativeS1function55routingorvolleytargetstrategy.','AcceptedMoveBulletconditions/HitDurationqueryeligibilityandexternaloverridesmustbeadmittedbeforeusingSELFlist.','Noallgenericarroworbuttonpressstackaward.','StrengthenedS1sidescheck/refresh169910without169920ASrefresh; theyarenotblanketno-ops.']}
 p=ROOT/'public/reference/native-combat/hou-yi-passive-producers.json';p.write_text(json.dumps(proof,indent=2)+'\n');h=sha(p.read_bytes());(ROOT/'src/native-hou-yi-passive-producer-profile.ts').write_text('// Generated exact accepted-hit SELF mapping.\nexport const NATIVE_HOU_YI_PASSIVE_PRODUCER_PROOF = '+json.dumps({'url':'/reference/native-combat/hou-yi-passive-producers.json','sha256':h})+' as const;\nexport const NATIVE_HOU_YI_PASSIVE_PRODUCERS = '+json.dumps(profile)+' as const;\n');print(h)
if __name__=='__main__':main()
