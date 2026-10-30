"""Selected ultimate hurt rows and original readmission/filter/Tick fixtures."""
from pathlib import Path
import json,hashlib
from build_native_arthur_primary_readmission import fixture as admission_fixture
import native_arthur_s1_charged_fixtures as category
from build_native_hou_yi_passive_zero_startup import fixture as zero_fixture
root=Path(__file__).resolve().parents[2];sha=lambda b:hashlib.sha256(b).hexdigest();folder=root/'public/reference/native-combat'
base=json.loads((folder/'arthur-16630.json').read_text());assert sha((folder/'arthur-16630.json').read_bytes())=='548a64dbe8adef03de0698f16d97f3f349b67eb302f138fe6bbe9dd69bed18f4'
# Whole category aggregate, same flags as source U1E1/U1E2; operator literal0 / constructor default3.
s=category.s.replace('W(t+0xc4,5)','W(t+0xc4,0 if family=="baseControl" else 3)')
# The category flags are identical; use two separate compiled variants, not invented categories.
fs=[]
for cid,operator in [(166300,0),(166310,3)]:
 ns=dict(category.ns);exec(category.s.replace('W(t+0xc4,5)',f'W(t+0xc4,{operator})'),ns)
 for name,ty,cfg,advanced in [('hero',0,166,False),('ordinary-minion',1,1670,False),('advanced-monster',1,52600,True),('organ',2,46,False)]:
  x=ns['fixture']('baseControl',ty,cfg,advanced);fs.append({'combineId':cid,'operatorType':operator,'category':name,'result':x['selectedStagesResult']})
assert [f['result']for f in fs]==[False,True,False,False]*2
rows=[];programs=[];controls=[]
for cid in [166300,166310]:
 row=next(x for x in base['rows']if x['id']==cid);r=row['row'];g=next(g for g in base['programs']if g['logicalPath']==r['strIdPrefab']['text']);programs.append(g)
 assert r['bOverlayRule']==3 and r['iOverlayMax']==1 and r['bOverlayType']==0 and r['bOverlayMaxGrowType']==0 and not r['bIsDisableStopActionWhenOverlayReplace'] and not r['bAgeImmeExcute'] and not r['bAgeImmeStop'] and r['iDuration']==0 and g['declaredDurationMs']==1000
 rows.append({'combineId':cid,'rowSha256':row['rowSha256'],'rule':3,'max':1,'overlayType':0,'rawDuration':0,'declaredMs':1000,'immediateExecute':False,'immediateStop':False})
 for specs in [[],[{'combineId':cid}],[{'combineId':cid},{'combineId':cid}],[{'combineId':cid,'actionValid':False}],[{'combineId':166310 if cid==166300 else 166300}]]:controls.append(admission_fixture(cid,specs))
assert all(f['admitted']and f['incomingOverlay']==1 for f in controls)
assert [e['index']for e in controls[2]['events']if e['operation']=='stopOld']==[1,0]
proof={'schemaVersion':1,'authority':'Retained exact ultimate rows/programs plus original whole ARM64 admission/getter/max/bulk, category aggregate and complete Tick runner offline execution. No target calls or writes.','rows':rows,'programs':programs,'admissionFixtures':controls,'categoryFixtures':fs,'zeroTickFixtures':[zero_fixture(False,t,actionLength=1000)for t in [0,1,1000]],'dependencies':[{'url':'/reference/native-combat/'+n+'.json','sha256':sha((folder/(n+'.json')).read_bytes())}for n in ['arthur-16630','arthur-primary-readmission','arthur-s1-charged','arthur-silence','hou-yi-passive-zero-startup']],'limits':['Filter fixtures admit ordinary valid same source/candidate handles, native category/static row, no external overrides, special-call/type4 excluded. Categories are not inferred from display names.','Admission executes original rule3/max1 with empty caster filter; actual stop callbacks/manager ordering remain caller-owned. Replacement does not reverse an already emitted damage request.','Source ordinary control duration1000 and three literal forbid flags are requests before recipient resistance/modifiers/skill filtering. Animation/audio/render omitted.','Unit-rate action/request clocks, normal startup D720false, valid allocation and no receiver overrides are explicit browser composition policies.']}
p=folder/'arthur-ultimate-hurts.json';p.write_text(json.dumps(proof,indent=2)+'\n');(root/'src/native-arthur-ultimate-hurts-profile.ts').write_text('export const NATIVE_ARTHUR_ULTIMATE_HURTS_SOURCE='+json.dumps({'url':'/reference/native-combat/arthur-ultimate-hurts.json','sha256':sha(p.read_bytes())})+' as const;\n');print(sha(p.read_bytes()))
