#!/usr/bin/env python3
"""Apply already-proved normal-organ Duration consumer only to exact S2/S3 source producers."""
from pathlib import Path
import hashlib,json,collections
root=Path(__file__).resolve().parents[2];sha=lambda b:hashlib.sha256(b).hexdigest()
def load(p):return json.loads(p.read_text())
gp=root/'public/reference/native-combat/skill-damage-types.json';g=load(gp);cp=root/'public/reference/native-combat/angela-s1-hit-filters.json';consumer=load(cp)
assert sha(cp.read_bytes())=='ad1b7d05e7458163b5abd79d57702af97ebf55bb0cfb27162ecbe37c7b0af73b'
assert consumer['normalOrganExclusion']['excluded']and consumer['normalOrganExclusion']['mask']['value']==-1 and not consumer['normalOrganExclusion']['enemyOrganException']['value']
rows=[];aux=[];exceptions=[];paths=[]
for skill,combine,key,index in [(14220,142200,'a6a86f9654e2f1e6',17),(14230,142300,'f095c06a024f39f9',28)]:
 r=next(r for r in g['roots']if r['skillId']==skill);start='program:'+r['programKey'];queue=collections.deque([(start,[])]);seen=set();edges=[]
 while queue:
  n,path=queue.popleft()
  if n in seen:continue
  seen.add(n)
  if n=='combine:'+str(combine):paths.append({'skillId':skill,'combineId':combine,'edges':path})
  for e in g['edges']:
   if e['from']==n:edges.append(e);queue.append((e['to'],path+[e]))
 producers=[e for e in edges if e['to']=='combine:'+str(combine)];assert len(producers)==1 and producers[0]['proof']['programKey']==key and producers[0]['proof']['track']==index
 program=next(p for p in g['programs']if p['key']==key)
 for ti,kind in [(index,'selectedHurtProducer'),(index+1,'auxiliary142101')]:
  t=next(t for t in program['tracks']if t['index']==ti);assert t['eventClass']=='AGE::HitTriggerDuration'
  for e in t['events']:
   ps={q['name']:q['value']for q in e['properties']};inds={q['propertyIndex']for q in e['properties']};assert ps['bFileterOrgan']is True and 29 not in inds and 30 not in inds
   assert ps['TargetSkillCombine_1']==(combine if kind=='selectedHurtProducer' else 142101)
  row={'skillId':skill,'kind':kind,'programKey':key,'logicalPath':program['logicalPath'],'sourceSha256':program['sourceSha256'],'track':t,'excludeNormalOrgans':True,'organFlag':{'propertyIndex':28,'offset':'0x262','explicitValue':True},'omittedMask':{'propertyIndex':29,'value':-1},'omittedEnemyOrganException':{'propertyIndex':30,'value':False}}
  (rows if kind=='selectedHurtProducer'else aux).append(row)
 for p in g['programs']:
  if 'program:'+p['key']not in seen:continue
  for t in p['tracks']:
   if t['eventClass']in ['AGE::HitTriggerTick','AGE::HitTriggerDuration','AGE::BulletTriggerDuration']and not(p['key']==key and t['index']in[index,index+1]):exceptions.append({'skillId':skill,'programKey':p['key'],'logicalPath':p['logicalPath'],'sourceSha256':p['sourceSha256'],'track':t,'qualification':'Not a selected142200/142300 hurt producer; its broader collision/side-effect policy is not supplied by the Duration normal-organ proof.'})
assert len(rows)==2 and len(aux)==2 and len(paths)==2
out={'schemaVersion':1,'authority':'Exact retained source graph and the immutable native Duration organ-filter/default consumer proof; no native input/calls/writes','source':{'graphUrl':'/reference/native-combat/skill-damage-types.json','graphSha256':sha(gp.read_bytes()),'consumerUrl':'/reference/native-combat/angela-s1-hit-filters.json','consumerSha256':sha(cp.read_bytes())},'conclusion':{'allSelectedS2S3HurtProducersExcludeNormalOrgans':True,'allSelectedAuxiliary142101TracksExcludeNormalOrgans':True,'selectedHurtCombines':[142200,142300],'scope':'Selected ordinary unchanged HitTriggerDuration branches with captured constructor defaults. This is not a universal S2/S3 collision policy.'},'selectedHurtProducers':rows,'auxiliaryMarkTracks':aux,'reachability':paths,'otherReachableCollisionTracks':exceptions,'derivation':['These four source tracks explicitly set the same native property28 bFileterOrgan=true and omit properties29/30 as the immutable consumer proof.','The consumer proof joins normal ActorType2 through the actual category filter, negative default mask−1 and false enemy-organ exception, then into pre-apply rejection.','The retained source graph contains exactly one reachable HitCombine edge producing142200 fromS2 and exactly one producing142300 fromU1. Neither selected producer has an unfiltered duplicate in that graph.'],'limits':['No active successful native S2/S3 hit was observed. Native patch hooks and runtime property/config overrides remain separate.','S2 selected hurt track17 is conditional on BulletTriggerDuration track8. That earlier trigger and combine142291 have separate collision/impact semantics; this does not establish whether the traveling Cinder object can visually impact or stop at structures.','U1 HitTriggerTick track5 applies self combine142310 and has a separate Tick consumer; it is not a target hurt producer.','U1 kind9 track42 omits the organ flag but is bOnlyTriggerBullet=true, bOnlyTriggerSelfSpawnedBullet=true and has no142200/142300/142101 combine. It cannot be used as an unfiltered duplicate selected hurt producer.','Source graph configured reachability is a union of possible branches, not a runtime execution trace or a total packet count.','Ordinary normal organ actor type2 only. Monster subtypes, special organs/player proxies and auxiliary mark ownership remain qualified by their own consumers.']}
p=root/'public/reference/native-combat/angela-s23-eligibility.json';p.write_text(json.dumps(out,indent=2)+'\n');print(p,sha(p.read_bytes()))
