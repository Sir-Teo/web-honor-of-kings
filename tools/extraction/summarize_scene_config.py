#!/usr/bin/env python3
"""Compose source Unity TRS ancestry and retain source scene gameplay references."""
import argparse,json,math
from pathlib import Path
def identity():return [[float(i==j) for j in range(4)]for i in range(4)]
def multiply(a,b):return [[sum(a[i][k]*b[k][j]for k in range(4))for j in range(4)]for i in range(4)]
p=argparse.ArgumentParser();p.add_argument('input',type=Path);p.add_argument('output',type=Path);a=p.parse_args();raw=json.loads(a.input.read_text());out=[]
for scene in raw['scenes']:
 gos={x['path_id']:x for x in scene['gameObjects']};ts={x['path_id']:x for x in scene['transforms']};bygo={x['data']['m_GameObject']['m_PathID']:x for x in scene['transforms']};ms={x['path_id']:x for x in scene['monoBehaviours']};cache={}
 def world(pid,stack=()):
  if pid in cache:return cache[pid]
  assert pid not in stack, 'Transform cycle'
  d=ts[pid]['data'];q=d['m_LocalRotation'];x,y,z,w=[q[k]for k in ['x','y','z','w']];assert abs(x*x+y*y+z*z+w*w-1)<1e-4
  rot=[[1-2*(y*y+z*z),2*(x*y-z*w),2*(x*z+y*w)],[2*(x*y+z*w),1-2*(x*x+z*z),2*(y*z-x*w)],[2*(x*z-y*w),2*(y*z+x*w),1-2*(x*x+y*y)]]
  local=identity();scale=[d['m_LocalScale'][k]for k in ['x','y','z']]
  for i in range(3):
   for j in range(3):local[i][j]=rot[i][j]*scale[j]
   local[i][3]=d['m_LocalPosition'][['x','y','z'][i]]
  parent=d['m_Father']['m_PathID'];result=multiply(world(parent,stack+(pid,)),local) if parent!='0'else local;cache[pid]=result;return result
 def spatial(goid):
  g=gos[goid];t=bygo[goid];mat=world(t['path_id']);chain=[];pid=t['path_id']
  while pid!='0':
   tt=ts[pid];chain.append(gos[tt['data']['m_GameObject']['m_PathID']]['data']['m_Name']);pid=tt['data']['m_Father']['m_PathID']
  return {'gameObjectPathID':goid,'transformPathID':t['path_id'],'name':g['data']['m_Name'],'localPosition':t['data']['m_LocalPosition'],'worldPosition':dict(zip(['x','y','z'],[mat[i][3]for i in range(3)])),'worldMatrixColumnVector':mat,'ancestryNames':chain,'activeSelf':g['data']['m_IsActive']}
 def mono(m):return {'file_key':m['file_key'],'path_id':m['path_id'],'script':m['scriptName'],'spatial':spatial(m['data']['m_GameObject']['m_PathID']),'data':m['data']}
 def locref(ref):
  pid=ref['m_PathID']
  if pid=='0':return None
  if pid in gos:return spatial(pid)
  if pid in ts:return spatial(ts[pid]['data']['m_GameObject']['m_PathID'])
  if pid in ms:return spatial(ms[pid]['data']['m_GameObject']['m_PathID'])
  raise ValueError('Unresolved scene location '+str(ref))
 report={'rootSourceKey':scene['rootSourceKey'],'sourceFiles':scene['sourceFiles'],'mobaCamera':[],'reviveRegions':[],'actorConfigs':[],'spawnConfigs':[],'waypointPaths':[],'cameraBoundaries':[],'navMeshCuts':[],'geoPolygons':[],'grass':[],'sceneConfig':[],'colliders':[]}
 for m in scene['monoBehaviours']:
  typ=m['scriptName'];d=m['data']
  if typ=='Moba_Camera':report['mobaCamera'].append(mono(m))
  elif typ=='ReviveRegion':
   entry=mono(m);entry['resolvedBornPlaces']=[locref(x)for x in d['BornPlaceObjList']];entry['resolvedExtraBornPlaces']=[locref(x)for x in d['ExtraBornPlaceObjList']];entry['resolvedBornCenter']=locref(d['BornCenterPoint']);report['reviveRegions'].append(entry)
  elif typ=='ActorConfig':report['actorConfigs'].append(mono(m))
  elif typ in ['CommonSpawnGroup','CommonSpawnPoint','SimpleSpawner']:report['spawnConfigs'].append(mono(m))
  elif typ=='WaypointsHolder':
   entry=mono(m);entry['resolvedWaypoints']=[locref(x)for x in d['MyWaypoints']];report['waypointPaths'].append(entry)
  elif typ=='Moba_Camera_Boundary':
   entry=mono(m);entry['resolvedInnerBoundary']=locref(d['innerBoundary']);report['cameraBoundaries'].append(entry)
  elif typ=='NavMeshCutWrapper':report['navMeshCuts'].append(mono(m))
  elif typ=='GeoPolygon':
   entry=mono(m);entry['resolvedVertices']=[locref(x)for x in d['VertexList']];report['geoPolygons'].append(entry)
  elif typ=='LevelGrassWrapper':report['grass'].append(mono(m))
  elif typ in ['LevelSceneConfig','MapWrapper']:report['sceneConfig'].append(mono(m))
 for collider in scene.get('colliders',[]):
  report['colliders'].append({**collider,'spatial':spatial(collider['data']['m_GameObject']['m_PathID'])})
 out.append(report)
a.output.parent.mkdir(parents=True,exist_ok=True);a.output.write_text(json.dumps({'authority':'shipped scene serialization + derived Unity TRS world transforms','coordinateConvention':'Native Unity coordinates, no browser reflection applied; matrices multiply column vectors.','runtimeLimits':['Serialized defaults and points only; current native runtime overrides not observed.','Zoom settings are not identified as Euclidean follow distance.','NavMeshCut polygons are dynamic obstacle data, not a recovered complete walkable navmesh.'],'scenes':out},indent=2)+'\n')
for s in out:
 print(s['rootSourceKey'])
 for m in s['mobaCamera']:print('camera',m['path_id'],m['data']['settings'])
 for m in s['reviveRegions']:print('revive camp',m['data']['CampType'],'region',m['spatial']['worldPosition'],'center',m['resolvedBornCenter']['worldPosition'],'births',[p['worldPosition']for p in m['resolvedBornPlaces']])
