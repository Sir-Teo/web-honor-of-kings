#!/usr/bin/env python3
"""Selected Eternity Blade item, combine records and complete AGE programs."""
from pathlib import Path
import ast,hashlib,json,math,struct,sys
ROOT=Path(__file__).resolve().parents[2];REF=ROOT.parent/'hok-reference'
from decode_age_actions import header,namehash
sha=lambda b:hashlib.sha256(b).hexdigest()
parser=ROOT/'tools/extraction/build_native_skill_damage_profile.py'
for name in ['key','value']:
 node=next(n for n in ast.parse(parser.read_text()).body if isinstance(n,ast.FunctionDef)and n.name==name)
 exec(compile(ast.Module(body=[node],type_ignores=[]),str(parser),'exec'),globals())
profile_path=ROOT/'public/reference/native-equipment/profile.json';profile=json.loads(profile_path.read_bytes())
item=next(r for r in profile['rows']if r['id']==1133)
effects=[e['value']for e in item['effects']['nonzeroElements']if e['value']['dwID']]
assert [(e['dwID'],e['wUniquePassiveGroup'])for e in effects]==[(911330,11330),(911332,11332)]
assert all(e['value']['dwID']!=911331 for r in profile['rows']if r['matchesDefaultCategoryListAdmission']for e in r['effects']['nonzeroElements'])
rows=json.loads((REF/'recovered/boot-effect-rows.json').read_bytes())['ResSkillCombineCfgInfo']['rows']
table=(REF/'volume-0/d87f9dff4a929959.bin').read_bytes();assert sha(table)=='7c9d730f7404faa8c88a44f9f92863c576bf3883c4d5ed06485c1950091c3052'
schemas={};schema_paths=[REF/'android-runtime'/folder/'schemas.json'for folder in ['age-native-schemas','age-damage-schemas']]
for path in schema_paths:
 for schema in json.loads(path.read_bytes())['classes']:schemas[schema['eventTypeHash']]=schema
selected=[]
for cid,fn,params,expected_key in [(911330,57,[0,2000]+[0]*17,'73764ddbc12b4db8'),(911332,101,[0,6,12,5000,3000]+[0]*14,'71f07b6c43497795')]:
 index,row=next((i,r)for i,r in enumerate(rows)if r['iCfgID']==cid)
 raw_row=table[152+index*1048:152+(index+1)*1048];f=next(f for f in row['astSkillFuncInfo_bytes']['elements']if f['nSkillFuncType']==fn)
 assert [p['iParam']for p in f['astSkillFuncParam_bytes']['elements']]==params
 assert not any(p['iParam']for name in ['astSkillFuncGroup_bytes','astSkillFuncExtraParam_bytes']for p in f[name]['elements'])
 fields={name:row[name]for name in ['bOverlayRule','iOverlayMax','iDuration','bAgeImmeExcute','bAgeImmeStop','bDynamicUpdateRule','bGrowthType']}
 assert fields==dict(bOverlayRule=4,iOverlayMax=1,iDuration=-1,bAgeImmeExcute=0,bAgeImmeStop=0,bDynamicUpdateRule=0,bGrowthType=0)
 logical=row['strIdPrefab']['text'];k=key('/RawAssets/Shared/'+logical+'.bytes');assert k==expected_key
 program=(REF/'volume-0'/(k+'.bin')).read_bytes();h=header(program);assert h['complete']and h['durationRaw']==2000
 tracks=[]
 for t in h['tracks']:
  schema=schemas[t['typeHash']];assert namehash(schema['eventClass'])==int(t['typeHash'],16)
  assert t['enabled']and t['kind']==0 and not t['conditions']
  events=[]
  for e in t['events']:
   props=[]
   for p in e['properties']:
    b=bytes.fromhex(p['rawHex']);field=schema['properties'][p['propertyIndex']]
    props.append(dict(index=p['propertyIndex'],sourceByteOffset=p['byteOffset'],rawHex=p['rawHex'],name=field['name'],nativeType=field['nativeValueTypeName'],nativeFieldOffset=field['nativeFieldOffset'],value={'reference':p.get('referenceName')}if b[0]else value(field['nativeValueTypeName'],b[1:])))
   events.append(dict(startMs=e['startRaw'],durationMs=e['durationRaw'],properties=props))
  tracks.append(dict(index=t['index'],eventClass=schema['eventClass'],typeHash=t['typeHash'],enabled=t['enabled'],kind=t['kind'],conditions=t['conditions'],flags=t['flags'],events=events))
 assert tracks[-1]['eventClass']=='AGE::SkillFuncDuration'and tracks[-1]['events'][0]['properties'][0]['value']==fn
 selected.append(dict(combineId=cid,functionType=fn,parameters=params,fields=fields,sourceRow=index,byteOffset=152+index*1048,rowSha256=sha(raw_row),rowBytesHex=raw_row.hex(),prefab=logical,program=dict(key=k,sha256=sha(program),bytes=len(program),bytesHex=program.hex(),tracks=tracks)))
assert [t['eventClass']for t in selected[0]['program']['tracks']]==['AGE::RemoveBuffTick','AGE::TriggerParticle','AGE::SkillFuncDuration']
assert [(p['name'],p['value'])for p in selected[0]['program']['tracks'][0]['events'][0]['properties']]==[('targetId',0),('buffIds',[911331])]
assert len(selected[1]['program']['tracks'])==1
proof=dict(schemaVersion=1,authority='Exact admitted item1133, source table79 rows and complete typed AGE programs; static source, no target calls.',dependencies=[dict(path=str(profile_path.relative_to(ROOT)),sha256=sha(profile_path.read_bytes()))],table=dict(key='d87f9dff4a929959',sha256=sha(table),headerBytes=152,recordBytes=1048),item=dict(id=1133,name=item['name'],effects=effects),selectedRows=selected,absentLegacyDirectEffect=dict(combineId=911331,admittedDefaultCatalogRows=sum(r['matchesDefaultCategoryListAdmission']for r in profile['rows']),directReferences=0),schemaInputs=[dict(path=str(p),sha256=sha(p.read_bytes()))for p in schema_paths],contract=dict(source='Both source effects use nonzero unique groups11330/11332, rule4/max1, duration−1, deferred Execute/Stop0. Typed program last tracks install57 and101; native handlers/amounts remain separate proofs.',legacy='Main Tick requests removal of911331 from Actor0. No default admitted item directly installs911331; browser integration explicitly supplies its absence. This bounded direct-reference result does not prove arbitrary native producer absence.',ordering='Programs have no conditions. Browser Action-manager/transaction ordering and self-owner/cleared flags are separate explicit inputs; source row presence does not imply synchronous purchase-time execution.'),limits=['No current actor state, complete equipment-count gating, global Action ordering, mutating observers, particle presentation or other catalog variants inferred.','Parameter conversion arithmetic/caps and exact modifier field belong to independent entry/getter proofs.','No native execution, new collection or Game edits.'])
out=ROOT/'public/reference/native-equipment/eternity-program.json';out.write_text(json.dumps(proof,indent=2)+'\n');print(json.dumps(dict(proof=str(out),sha256=sha(out.read_bytes()),programs=len(selected))))
