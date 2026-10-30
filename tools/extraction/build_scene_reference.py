#!/usr/bin/env python3
"""Export compact browser-safe camera/spawn facts from retained scene evidence."""
import argparse,hashlib,json
from pathlib import Path
p=argparse.ArgumentParser();p.add_argument('summary',type=Path);p.add_argument('cameras',type=Path);p.add_argument('output',type=Path);p.add_argument('--design-dom',type=Path);p.add_argument('--artist-assets',type=Path);a=p.parse_args();summary=json.loads(a.summary.read_text());allcameras=json.loads(a.cameras.read_text());scene=next(x for x in summary['scenes']if x['rootSourceKey']=='a52159d957e9f607');moba=scene['mobaCamera'][0];camid=moba['data']['requirements']['camera']['m_PathID'];camera=next(x for x in allcameras['cameras']if x['source']['file_key']==scene['rootSourceKey']and x['source']['path_id']==camid)
def spatial(s):return {k:s[k]for k in ['name','gameObjectPathID','transformPathID','worldPosition','ancestryNames']}
camps=[]
for region in sorted(scene['reviveRegions'],key=lambda x:x['data']['CampType']):
 camp=region['data']['CampType'];crystal=next(x for x in scene['actorConfigs']if x['data']['CmpType']==camp and x['spatial']['name'].startswith('Crystal_'))
 camps.append({'campType':camp,'reviveRegionComponentPathID':region['path_id'],'reviveRegion':spatial(region['spatial']),'bornPlaces':[spatial(x)for x in region['resolvedBornPlaces']],'extraBornPlaces':[spatial(x)for x in region['resolvedExtraBornPlaces']],'bornCenter':spatial(region['resolvedBornCenter']),'crystal':{**spatial(crystal['spatial']),'actorConfigComponentPathID':crystal['path_id'],'actorConfigID':crystal['data']['ConfigID']}})
active=next(x for x in scene['cameraBoundaries']if x['data']['isActive']);inner=active['resolvedInnerBoundary'];collider=next(x for x in scene['colliders']if x['data']['m_GameObject']['m_PathID']==inner['gameObjectPathID']and x['type']=='BoxCollider');mat=inner['worldMatrixColumnVector'];box=collider['data'];points=[]
for x in[-.5,.5]:
 for y in[-.5,.5]:
  for z in[-.5,.5]:
   local=[box['m_Center'][k]+t*box['m_Size'][k]for k,t in zip(['x','y','z'],[x,y,z])]+[1];points.append([sum(mat[i][j]*local[j]for j in range(4))for i in range(3)])
bounds={'min':dict(zip(['x','y','z'],[min(p[i]for p in points)for i in range(3)])),'max':dict(zip(['x','y','z'],[max(p[i]for p in points)for i in range(3)]))}
config={'schemaVersion':1,'authority':'shipped Unity scene serialization and composed source TRS transforms','coordinateConvention':'Native Unity Y-up coordinates. Browser reflection (-x,y,z) is a separate renderer operation.','source':{'sceneFileKey':scene['rootSourceKey'],'sceneSha256':scene['sourceFiles'][scene['rootSourceKey']]['sha256'],'secondarySceneFileKey':'1cd66375ce632345','secondarySceneSha256':next(x for x in summary['scenes']if x['rootSourceKey']=='1cd66375ce632345')['sourceFiles']['1cd66375ce632345']['sha256'],'sourceSummarySha256':hashlib.sha256(a.summary.read_bytes()).hexdigest(),'cameraDefaultsLedgerSha256':hashlib.sha256(a.cameras.read_bytes()).hexdigest(),'scriptIdentity':'Unique MonoScript path ID in retained object catalog; scripts referenced via virtual resourcesvolumecontext.'},'camera':{'mobaCameraComponentPathID':moba['path_id'],'cameraComponentPathID':camid,'settings':moba['data']['settings'],'serializedVerticalFovDegrees':camera['camera']['field of view'],'nearClip':camera['camera']['near clip plane'],'farClip':camera['camera']['far clip plane'],'serializedCameraTransformChain':camera['transform_chain'],'zoomInterpretation':'Raw zoom setting only. Follow-distance formula and runtime overrides unverified.','followDistance':None},'cameraInnerBoundary':{'controllerComponentPathID':active['path_id'],'serializedIsActive':active['data']['isActive'],'order':active['data']['order'],'innerObject':spatial(inner),'worldMatrixColumnVector':mat,'colliderComponentPathID':collider['path_id'],'colliderLocalSize':box['m_Size'],'colliderLocalCenter':box['m_Center'],'derivedWorldAABB':bounds,'meaning':'Serialized camera constraint volume, not a proven walkable-map bound.'},'camps':camps,'limits':['Serialized defaults are not a measured live camera configuration.','Native art-resource binding remains unresolved; no art scaling or gameplay-coordinate bridge is specified.','BornCenterPoint is elevated to y3.2; actual born-place transforms are at y0.','Camp IDs and actor names are preserved without assuming account-side runtime camp flipping.']}
if a.design_dom:
 dom=json.loads(a.design_dom.read_text());matches=[];mobaDom=[]
 def attributes(n):return {k:v.get('utf8',v.get('littleEndianInt32View',v['rawHex']))for k,v in n['attributes'].items()}
 def typed(n):
  attrs=attributes(n)
  return attrs['V']if 'V'in attrs else {ch['nodeName']:typed(ch)for ch in n['children']}
 def visit(n,path=()):
  attrs=attributes(n);path=path+(attrs['ON'],)if 'ON'in attrs else path
  if attrs.get('Type')=='Moba_Camera':mobaDom.append({'objectPath':'/'+('/'.join(path)),'nodeOffset':n['offset'],'rawSettings':typed(next(x for x in n['children']if x['nodeName']=='settings'))})
  if 'ON'in attrs and attrs['ON'].startswith('SpawnPoint') and len(path)>=3:
   camp=1 if path[-2]=='ReviveArea_Left'else 2 if path[-2]=='ReviveArea_Right'else None
   if camp:
    t=next(x for x in n['children']if x['nodeName']=='T');values=attributes(t)['P'];index=int(attrs['ON'].removeprefix('SpawnPoint'));expected=next(c for c in camps if c['campType']==camp)['bornPlaces'][index]['worldPosition'];delta=max(abs(values[i]/1000-expected[k])for i,k in enumerate(['x','y','z']));assert delta<.00051
    matches.append({'objectPath':'/'+('/'.join(path)),'nodeOffset':t['offset'],'rawP':values,'matchesPrefabWorldPositionDivisor':1000,'maxAbsoluteDifference':delta})
  for child in n['children']:visit(child,path)
 visit(dom['root']);assert len(matches)==10 and len(mobaDom)==1
 config['designDomCorroboration']={'decodedPayloadSha256':dom['sha256'],'nodeCount':dom['nodeCount'],'camera':mobaDom[0],'bornPlaceComparisons':matches,'transformInterpretation':'DOM P values agree with composed prefab WORLD positions after dividing by1000; do not compose these P values again as local translations.'}
 if a.artist_assets:
  records=json.loads(a.artist_assets.read_text());config['designDomCorroboration']['sourceAsset']=next(x for x in records if x['key']=='d4926a1e86cda453')
a.output.parent.mkdir(parents=True,exist_ok=True);a.output.write_text(json.dumps(config,indent=2)+'\n');print(json.dumps({'output':str(a.output),'bytes':a.output.stat().st_size,'fieldOfView':config['camera']['serializedVerticalFovDegrees'],'rotation':config['camera']['settings']['rotation']['defualtRotation'],'cameraBounds':bounds,'camps':[x['campType']for x in camps]},indent=2))
