#!/usr/bin/env python3
"""Resolve serialized SoldierRegion anchors and routes, without scheduler inference."""
import argparse,hashlib,json,math
from pathlib import Path
ROOT=Path(__file__).resolve().parents[2]
def sha(p):return hashlib.sha256(p.read_bytes()).hexdigest()
def identity():return [[float(i==j)for j in range(4)]for i in range(4)]
def mul(a,b):return [[sum(a[i][k]*b[k][j]for k in range(4))for j in range(4)]for i in range(4)]
def make(source,root):
 raw=json.loads(source.read_text());profile_path=root/'public/reference/native-entities/minion-profile.json';profile=json.loads(profile_path.read_text());scene=next(s for s in raw['scenes']if s['rootSourceKey']=='a52159d957e9f607');gos={x['path_id']:x for x in scene['gameObjects']};ts={x['path_id']:x for x in scene['transforms']};ms={x['path_id']:x for x in scene['monoBehaviours']};bygo={x['data']['m_GameObject']['m_PathID']:x for x in ts.values()};cache={}
 def world(pid,stack=()):
  if pid in cache:return cache[pid]
  assert pid not in stack;d=ts[pid]['data'];q=d['m_LocalRotation'];x,y,z,w=[q[k]for k in ['x','y','z','w']];assert abs(x*x+y*y+z*z+w*w-1)<1e-4
  rot=[[1-2*(y*y+z*z),2*(x*y-z*w),2*(x*z+y*w)],[2*(x*y+z*w),1-2*(x*x+z*z),2*(y*z-x*w)],[2*(x*z-y*w),2*(y*z+x*w),1-2*(x*x+y*y)]];local=identity()
  for i,axis in enumerate(['x','y','z']):
   for j,scale_axis in enumerate(['x','y','z']):local[i][j]=rot[i][j]*d['m_LocalScale'][scale_axis]
   local[i][3]=d['m_LocalPosition'][axis]
  parent=d['m_Father']['m_PathID'];cache[pid]=mul(world(parent,stack+(pid,)),local)if parent!='0'else local;return cache[pid]
 def spatial(goid):
  g=gos[goid];t=bygo[goid];matrix=world(t['path_id']);chain=[];pid=t['path_id']
  while pid!='0':
   tr=ts[pid];go=gos[tr['data']['m_GameObject']['m_PathID']];chain.append({'fileKey':tr['file_key'],'transformPathId':pid,'gameObjectPathId':go['path_id'],'name':go['data']['m_Name'],'activeSelf':go['data']['m_IsActive'],'localPosition':tr['data']['m_LocalPosition'],'localRotation':tr['data']['m_LocalRotation'],'localScale':tr['data']['m_LocalScale']});pid=tr['data']['m_Father']['m_PathID']
  return {'fileKey':g['file_key'],'gameObjectPathId':goid,'transformPathId':t['path_id'],'name':g['data']['m_Name'],'worldPosition':dict(zip(['x','y','z'],[matrix[i][3]for i in range(3)])),'worldMatrixColumnVector':matrix,'activeInSerializedHierarchy':all(n['activeSelf']for n in chain),'transformAncestry':chain}
 def resolve(ref):
  pid=ref['m_PathID'];assert ref['m_FileID']==2
  goid=pid if pid in gos else(ts[pid]['data']['m_GameObject']['m_PathID']if pid in ts else ms[pid]['data']['m_GameObject']['m_PathID']);return {**spatial(goid),'sourceReference':ref,'referenceTargetType':'GameObject'if pid in gos else('Transform'if pid in ts else ms[pid]['scriptName'])}
 entries=[]
 for wave in profile['initialSerializedWaves']:
  m=ms[wave['regionComponentPathId']];assert m['scriptName']=='SoldierRegion';d=m['data'];assert(d['CampType'],d['WaveID'],d['RouteID'])==(wave['camp'],wave['waveId'],wave['routeId']);anchor=spatial(d['m_GameObject']['m_PathID']);route=resolve(d['AttackRoute']);holders=[x for x in ms.values()if x['scriptName']=='WaypointsHolder'and x['data']['m_GameObject']['m_PathID']==route['gameObjectPathId']];assert len(holders)==1;holder=holders[0];target=resolve(d['finalTarget']);actors=[x for x in ms.values()if x['scriptName']=='ActorConfig'and x['data']['m_GameObject']['m_PathID']==target['gameObjectPathId']]
  entries.append({'team':wave['team'],'lane':wave['lane'],'initialSerializedWave':wave,'regionComponent':{'fileKey':m['file_key'],'pathId':m['path_id'],'data':d},'serializedSpawnAnchor':anchor,'attackRoute':{'reference':d['AttackRoute'],'spatial':route,'waypointsHolder':{'fileKey':holder['file_key'],'pathId':holder['path_id'],'data':holder['data']},'points':[resolve(p)for p in holder['data']['MyWaypoints']]},'finalTarget':{'reference':d['finalTarget'],'spatial':target,'actorConfigs':actors}})
 assert len(entries)==6
 result={'schemaVersion':1,'authority':'Exact shipped scene SoldierRegion/Transform/WaypointsHolder serialization joined to source TDR initial waves','coordinateConvention':'Native Unity Y-up, unreflected. Column-vector world matrix = parentWorld * localTRS. No VInt conversion applied.','inputs':{'sceneConfig':{'path':str(source),'sha256':sha(source)},'minionProfile':{'path':profile_path.relative_to(root).as_posix(),'sha256':sha(profile_path)}},'sourceFiles':scene['sourceFiles'],'sceneRootSourceKey':scene['rootSourceKey'],'entries':entries,'limits':['Authored serialized scene and initial wave branch; current native selected mode/difficulty/overrides are separate.','SoldierRegion transform is an authored anchor, not proof of each individual birth position or formation offset. All six specifyBornPosArr arrays are empty.','Raw counts, bornPositionIndex, startWaitTick10000, intervalTick33000 and repeatNum8 are retained without deriving scheduler time units or spawn behavior.','Route waypoint order is serialized order; traversal/interpolation and final target runtime logic are not inferred.']};out=root/'public/reference/native-entities/initial-minion-spawns.json';out.write_text(json.dumps(result,indent=2)+'\n')
 for e in entries:print(e['team'],e['lane'],e['serializedSpawnAnchor']['worldPosition'],'points',len(e['attackRoute']['points']),'counts',e['initialSerializedWave']['rawCounts'])
if __name__=='__main__':
 p=argparse.ArgumentParser();p.add_argument('source',type=Path);p.add_argument('--root',type=Path,default=ROOT);a=p.parse_args();make(a.source.resolve(),a.root.resolve())
