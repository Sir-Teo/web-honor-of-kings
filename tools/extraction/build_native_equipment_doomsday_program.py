#!/usr/bin/env python3
"""Exact Doomsday item/root/child records and complete typed AGE programs."""
from pathlib import Path
import ast,hashlib,json,math,struct
from decode_age_actions import header,namehash
ROOT=Path(__file__).resolve().parents[2];REF=ROOT.parent/'hok-reference';sha=lambda b:hashlib.sha256(b).hexdigest()
parser=ROOT/'tools/extraction/build_native_skill_damage_profile.py'
for name in ['key','value']:
 node=next(n for n in ast.parse(parser.read_text()).body if isinstance(n,ast.FunctionDef)and n.name==name);exec(compile(ast.Module(body=[node],type_ignores=[]),str(parser),'exec'),globals())
p=ROOT/'public/reference/native-equipment/profile.json';catalog=json.loads(p.read_bytes());item=next(r for r in catalog['rows']if r['id']==1126)
effects=[e['value']for e in item['effects']['nonzeroElements']if e['value']['dwID']];assert [(e['dwID'],e['wUniquePassiveGroup'])for e in effects]==[(911260,11261),(911263,11262)]
matches=[(r['id'],e['value']['dwID'],e['value']['wUniquePassiveGroup'])for r in catalog['rows']if r['matchesDefaultCategoryListAdmission']for e in r['effects']['nonzeroElements']if e['value']['wUniquePassiveGroup']in [11261,11262]];assert matches==[(1126,911260,11261),(1126,911263,11262)]
rows=json.loads((REF/'recovered/boot-effect-rows.json').read_bytes())['ResSkillCombineCfgInfo']['rows'];raw=(REF/'volume-0/d87f9dff4a929959.bin').read_bytes();assert sha(raw)=='7c9d730f7404faa8c88a44f9f92863c576bf3883c4d5ed06485c1950091c3052'
schemas={};schemaPaths=[REF/'android-runtime'/folder/'schemas.json'for folder in ['age-native-schemas','age-damage-schemas']]
for path in schemaPaths:
 for s in json.loads(path.read_bytes())['classes']:schemas[s['eventTypeHash']]=s
selected=[];programs={}
for cid,fn,params,growth in [(911260,33,[911261,1]+[0]*17,[0]*19),(911263,33,[911262,1]+[0]*17,[0]*19),(911261,0,[11,7]+[0]*17,[0]*19),(911262,0,[10,800000]+[0]*17,[0,57143]+[0]*17)]:
 i,r=next((i,r)for i,r in enumerate(rows)if r['iCfgID']==cid);b=raw[152+i*1048:152+(i+1)*1048];f=next(f for f in r['astSkillFuncInfo_bytes']['elements']if f['nSkillFuncType']==fn)
 assert [v['iParam']for v in f['astSkillFuncParam_bytes']['elements']]==params;assert [v['iParam']for v in f['astSkillFuncGroup_bytes']['elements']]==growth;assert not any(v['iParam']for v in f['astSkillFuncExtraParam_bytes']['elements'])
 assert all(v['nSkillFuncType']==-1 for v in r['astSkillFuncInfo_bytes']['elements'][1:]);assert b[0x5c]==0
 logical=r['strIdPrefab']['text'];k=key('/RawAssets/Shared/'+logical+'.bytes');fields={n:r[n]for n in ['bAgeImmeExcute','bAgeImmeStop','bOverlayRule','iOverlayMax','iDuration','bGrowthType','bDynamicUpdateRule','bEffectType','bClearRule','bEffectSubType']}
 selected.append(dict(combineId=cid,functionType=fn,parameters=params,growth=growth,fields=fields,sourceRow=i,byteOffset=152+i*1048,rowBytesHex=b.hex(),rowSha256=sha(b),prefab=logical,programKey=k,fadeRowByte5c=0))
 if k in programs:continue
 program=(REF/'volume-0'/(k+'.bin')).read_bytes();h=header(program);assert h['complete'];tracks=[]
 for t in h['tracks']:
  s=schemas[t['typeHash']];assert namehash(s['eventClass'])==int(t['typeHash'],16);events=[]
  for e in t['events']:
   props=[]
   for q in e['properties']:
    payload=bytes.fromhex(q['rawHex']);f=s['properties'][q['propertyIndex']];props.append(dict(index=q['propertyIndex'],sourceByteOffset=q['byteOffset'],rawHex=q['rawHex'],name=f['name'],nativeType=f['nativeValueTypeName'],nativeFieldOffset=f['nativeFieldOffset'],value={'reference':q.get('referenceName')}if payload[0]else value(f['nativeValueTypeName'],payload[1:])))
   events.append(dict(startMs=e['startRaw'],durationMs=e['durationRaw'],properties=props))
  tracks.append(dict(index=t['index'],eventClass=s['eventClass'],typeHash=t['typeHash'],enabled=t['enabled'],kind=t['kind'],flags=t['flags'],conditions=t['conditions'],events=events))
 programs[k]=dict(logicalPath=logical,key=k,sha256=sha(program),bytes=len(program),bytesHex=program.hex(),declaredDurationMs=h['durationRaw'],tracks=tracks)
assert list(programs)==['97a78526e5667a8a','945ab16ea6221ca0'];child=programs['945ab16ea6221ca0'];assert len(child['tracks'])==4
assert [(q['name'],q['value'])for q in child['tracks'][0]['events'][0]['properties']]==[('targetId',1),('bFilterOrgan',True)]
assert all(t['conditions']==[dict(id=0,value=True)]for t in child['tracks'][1:]);assert not child['tracks'][3]['events'][0]['properties']
assert child['tracks'][1]['events'][0]['properties'][0]['value']==1
aux=(REF/'volume-0/2d0b780ddf900601.bin').read_bytes();assert sha(aux)=='b81c2ecd4fef499db9c3e374caa3ec4dbff6c3a62155734bde65b59ffa92d88b';auxRows=[]
for cid in [911261,911262]:
 matches=[o for o in range(152,len(aux),84)if struct.unpack_from('<I',aux,o)[0]==cid];assert len(matches)==int(cid==911261)
 auxRows.append(dict(combineId=cid,present=bool(matches),**(dict(byteOffset=matches[0],rowBytesHex=aux[matches[0]:matches[0]+84].hex(),rowSha256=sha(aux[matches[0]:matches[0]+84]))if matches else{})))
proof=dict(schemaVersion=1,authority='Exact selected Doomsday item/combine/auxiliary records and complete typed AGE programs. Static source; no target calls.',dependencies=[dict(path=str(p.relative_to(ROOT)),sha256=sha(p.read_bytes()))],item=dict(id=1126,name=item['name'],effects=effects,soleDefaultGroupOwner=True),sourceTable=dict(key='d87f9dff4a929959',sha256=sha(raw)),rows=selected,programs=list(programs.values()),auxiliary=dict(key='2d0b780ddf900601',sha256=sha(aux),rows=auxRows),schemaInputs=[dict(path=str(p),sha256=sha(p.read_bytes()))for p in schemaPaths],contract=dict(roots='Two nonzero unique groups, mask1. First root immediateExecute1, second0; both Stop0, rule4/max1/duration−1.',children='Both raw rows contain physical0 only. Shared program first requests absent magical1; omitted-type lastInstant requires separately proven constructor default0. Filter truth/lookup/clock admission belong to receiver proof.',timing='Child duration0 is not a shop-time HP update. Raw program declares200ms; Instant start0 requires a positive Action pass. Particle presentation and global insertion order remain separate.'),limits=['No root/child execution inferred from row presence. Handler entry, recursion suppression, amounts, packet defaults and target adjustment are independently proved.','Complete native equipment counts, callback remapping, optional flags, particles and global Action scheduling remain unjoined.'])
out=ROOT/'public/reference/native-equipment/doomsday-program.json';out.write_text(json.dumps(proof,indent=2)+'\n');print(json.dumps(dict(proof=str(out),sha256=sha(out.read_bytes()),rows=len(selected),programs=len(programs))))
