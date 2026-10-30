#!/usr/bin/env python3
"""Export browser-safe named AGE records and conservative phase constants.
Runtime pointers are omitted; source hashes, gates and unresolved clocks remain.
"""
import argparse,hashlib,json
from pathlib import Path
p=argparse.ArgumentParser();p.add_argument('--named-graph',type=Path,required=True);p.add_argument('--schemas',type=Path,required=True);p.add_argument('--output-directory',type=Path,required=True);a=p.parse_args();g=json.loads(a.named_graph.read_text());s=json.loads(a.schemas.read_text());assert g['nativeSchemaSha256']==hashlib.sha256(a.schemas.read_bytes()).hexdigest();bykey={q['fileKey']:q for q in g['programs']}
def props(e):return {q['name']:q['value']for q in e['properties']}
def gate(t,program):
 tracks=program['program']['tracks'];conditions=[]
 for q in t['conditions']:
  index=q['id'];src=tracks[index]if 0<=index<len(tracks)else None;conditions.append({'conditionId':index,'enable':q['value'],'sourceTrackIndex':index if src else None,'sourceType':src['nativeEventClass']if src else None,'sourceEvents':[{'startMs':e['startRaw'],'durationMs':e['durationRaw'],'values':props(e)}for e in src['events']]if src else None})
 return {'orConditions':bool(t['flags']&1),'conditionLogic':t.get('conditionLogic'),'conditions':conditions}
programs=[]
for q in g['programs']:
 h=q['program'];ts=[]
 for t in h['tracks']:
  ts.append({'index':t['index'],'type':t['nativeEventClass'],'kind':t['kind'],'enabled':t['enabled'],'gates':gate(t,q),'skinOrAvatarIds':t.get('skinOrAvatarIds'),'execOnActionCompleted':bool(t['flag9']),'execOnForceStopped':bool(t['flagsAB']&1),'execOnBreakStopped':bool(t['flagsAB']&2),'extendFlagRaw':t['rawIndex'],'events':[{'index':e['index'],'sourceByteOffset':e['byteOffset'],'startMs':e['startRaw'],'durationMs':e['durationRaw'],'values':props(e)}for e in t['events']]})
 programs.append({'key':q['fileKey'],'logicalPath':q['logicalPath'],'sourceSha256':q['sha256'],'declaredLengthMs':h['durationRaw'],'headerFlagsRaw':h['flags'],'loop':bool(h['flags']&1),'objectParameters':h['parameters'],'referenceParameters':h['referenceParameters'],'tracks':ts})
provenance={'apkVersion':'12.1.1.6','runtimeAssetsQualification':'Startup merged a 12.1.1.7 asset diff; extracted programs are retained APK-source records.','namedGraphSha256':hashlib.sha256(a.named_graph.read_bytes()).hexdigest(),'schemaSha256':g['nativeSchemaSha256'],'nativeIpcCommand':250,'eventTimes':'milliseconds relative to the owning action clock'}
limits=['Omitted serialized properties retain unknown native defaults; absence is not false/zero.','Child dispatch latency, action speed, cancellation, filters and skin gates can change observed behavior.','Source object spawn is not proof of visible flight or damage onset.','Integer distance/velocity units and effect-combine semantics require separate code evidence.']
ref={'schemaVersion':1,'provenance':provenance,'roots':g['roots'],'programs':programs,'classes':[{'eventClass':c['eventClass'],'templateClass':c['templateClass'],'properties':[{'index':f['propertyIndex'],'name':f['name'],'type':f['nativeValueTypeName']}for f in c['properties']]}for c in s['classes']],'limits':limits}
timing={}
for root in g['roots']:
 q=bykey[root['fileKey']];locks=[];spawns=[]
 for t in q['program']['tracks']:
  if t['kind']!=0 or not t['enabled']:continue
  for e in t['events']:
   v=props(e);proof={'programKey':q['fileKey'],'programSha256':q['sha256'],'trackIndex':t['index'],'eventIndex':e['index'],'eventByteOffset':e['byteOffset']}
   if t['nativeEventClass']=='AGE::ForbidAbilityDuration'and v.get('forbidMove')is True:locks.append({'startMs':e['startRaw'],'durationMs':e['durationRaw'],'gates':gate(t,q),'proof':proof})
   if t['nativeEventClass']=='AGE::SpawnBulletTick':
    child=next((z for z in g['references']if z['sourceKey']==q['fileKey']and z['track']==t['index']and z['event']==e['index']and z['packagedAgeProgramExists']),None)
    spawns.append({'startMs':e['startRaw'],'childProgramKey':child['targetKey']if child else None,'values':v,'gates':gate(t,q),'proof':proof,'parentToChildDispatchDelayMs':None})
 timing[str(root['skillId'])]={'rootProgramKey':q['fileKey'],'rootProgramSha256':q['sha256'],'movementForbidWindows':locks,'bulletSpawnEvents':spawns}
angela=timing['14210'];motion=[]
for spawn in angela['bulletSpawnEvents']:
 child=bykey[spawn['childProgramKey']]
 for t in child['program']['tracks']:
  if t['nativeEventClass']!='AGE::MoveBulletDuration'or not t['enabled']:continue
  for e in t['events']:motion.append({'childProgramKey':child['fileKey'],'childProgramSha256':child['sha256'],'parentSpawnEventMs':spawn['startMs'],'trackIndex':t['index'],'kind':t['kind'],'skinOrAvatarIds':t.get('skinOrAvatarIds'),'startMs':e['startRaw'],'durationMs':e['durationRaw'],'values':props(e),'gates':gate(t,child),'eventByteOffset':e['byteOffset']})
assert len(angela['bulletSpawnEvents'])==5 and all(x['startMs']==0 for x in angela['bulletSpawnEvents']);assert len(motion)==15 and {x['startMs']for x in motion}=={200};angela.update(childMotionDelayMs=200,childMotionWindows=motion,absoluteInputToFlightDelayMs=None,parentToChildDispatchDelayMs=None)
t={'schemaVersion':1,'provenance':provenance,'skills':timing,'limits':limits+['Angela S1 child motion onset is 200 ms for both common velocity branches and the captured skin branch; this is not a proved input-to-visible-flight delay.']};a.output_directory.mkdir(parents=True,exist_ok=True)
for name,obj in [('actions.json',ref),('timing.json',t)]:
 (a.output_directory/name).write_text(json.dumps(obj,separators=(',',':'),ensure_ascii=False,allow_nan=False)+'\n')
(a.output_directory/'timing.mjs').write_text('// Generated source phase data; unresolved clocks stay null.\nexport const nativeSkillTiming = '+json.dumps(t,separators=(',',':'),ensure_ascii=False,allow_nan=False)+';\n');print(json.dumps({'programs':len(programs),'classes':len(s['classes']),'namedProperties':g['decodedPropertyCount'],'angelaS1MotionBranches':len(motion),'output':str(a.output_directory)}))
