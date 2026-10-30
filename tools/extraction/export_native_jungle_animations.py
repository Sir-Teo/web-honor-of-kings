#!/usr/bin/env python3
"""All exact Animation/Animator/controller references, raw/source curves and prepared sample tracks."""
from pathlib import Path
import argparse,json,hashlib,sys,struct,math,inspect,zlib
import UnityPy
from inventory_unity_volume import enable_volume_variant,load_packaged_type_trees,attach_packaged_type_trees
from export_native_heroes import guid_key,browser_safe
from export_native_animations import decode_legacy,WIDTH,ATTR
sha=lambda p:hashlib.sha256(p.read_bytes()).hexdigest()
f32=lambda x:struct.unpack('<f',struct.pack('<f',x))[0]
# Keep original sample codec separate; source-native packed stride includes a trailing word.
codec=inspect.getsource(decode_legacy).replace('def decode_legacy(', 'def decode_jungle_legacy(').replace("if b['typeID']!=4:raise ValueError('Unsupported non-Transform generic binding')","if b['typeID']not in[4,137] or b['isPPtrCurve']:raise ValueError('Unsupported generic binding')").replace('words_per_frame=(bits_per_frame+15)//16','words_per_frame=bits_per_frame//16+1')
codecScope=dict(decode_legacy.__globals__);exec(codec,codecScope);decode_jungle_legacy=codecScope['decode_jungle_legacy']

def main():
 p=argparse.ArgumentParser();p.add_argument('--volume',type=Path,default=Path('/Users/teodev/Developer/hok-reference/volume-0'));p.add_argument('--inventory',type=Path,required=True);p.add_argument('--destination',type=Path,default=Path('public/assets/native/jungle'));a=p.parse_args();inv=json.loads(a.inventory.read_bytes());enable_volume_variant();trees=load_packaged_type_trees(a.volume/'7e9a5d098c1ae3fa.bin');cache={};summaries=[]
 def load(k):
  if k not in cache:
   env=UnityPy.load(str(a.volume/(k+'.bin')));attach_packaged_type_trees(env,trees);cache[k]=next(iter(env.files.values()))
  return cache[k]
 def resolve(f,r):
  if not int(r['m_PathID']):return None,None
  ff=load(guid_key(f.externals[int(r['m_FileID'])-1].guid))if r['m_FileID']else f
  return ff,ff.objects[int(r['m_PathID'])]
 def key(f):return next(k for k,v in cache.items()if v is f)
 # Reuse the original source-curve exporter body without any of its top-level hero writes.
 sourceScript=Path(__file__).with_name('export_native_source_animations.py').read_text();start=sourceScript.index('  selfClip=bool');end=sourceScript.index('  (dest/filename).write_text',start);sourceBody='\n'.join(line[2:]for line in sourceScript[start:end].splitlines()).replace("assert all(b['typeID']==4 for b in rawBindings)","assert all(b['typeID']in[4,137]and not b['isPPtrCurve']for b in rawBindings)")
 for model in inv['models']:
  folder=a.destination/'models'/model['id']/'animations';folder.mkdir(parents=True,exist_ok=True);clips={};components=[];controllers=[];avatars={};errors=[]
  def collect_controller(f,o,seen=None):
   seen=set()if seen is None else seen;identity=(key(f),o.path_id)
   if identity in seen:return []
   seen.add(identity);d=o.read_typetree();controllers.append(dict(fileKey=key(f),pathId=str(o.path_id),type=o.type.name,sourceSha256=sha(a.volume/(key(f)+'.bin')),data=browser_safe(d)));refs=[]
   if o.type.name=='AnimatorController':refs.extend((f,r)for r in d['m_AnimationClips'])
   elif o.type.name=='AnimatorOverrideController':
    bf,bo=resolve(f,d['m_Controller']);refs.extend(collect_controller(bf,bo,seen))
    for entry in d['m_Clips']:
     for name in['m_OriginalClip','m_OverrideClip']:
      if int(entry[name]['m_PathID']):refs.append((f,entry[name]))
   else:raise ValueError('Unsupported exact controller '+o.type.name)
   return refs
  for index,comp in enumerate(model['animationComponents']):
   f=load(comp['fileKey']);o=f.objects[int(comp['pathId'])];d=o.read_typetree();assert browser_safe(d)==comp['data'];componentId=comp['fileKey']+':'+comp['pathId'];paths=None;avatarSource=None;refs=[]
   if comp['type']=='Animation':
    refs.extend((f,r)for r in d['m_Animations'])
    if int(d.get('m_Animation',{}).get('m_PathID',0)):refs.append((f,d['m_Animation']))
   else:
    af,ao=resolve(f,d['m_Avatar'])
    if ao is not None:
     ad=ao.read_typetree();paths=dict(ad['m_TOS']);avatarSource=dict(fileKey=key(af),pathId=str(ao.path_id),sha256=sha(a.volume/(key(af)+'.bin')));avatars[componentId]=dict(source=avatarSource,pathMap=paths,data=browser_safe(ad))
    cf,co=resolve(f,d['m_Controller'])
    if co is not None:refs.extend(collect_controller(cf,co))
   root=next(n for n in model['nodes']if n['gameObjectFileKey']==comp['gameObjectFileKey']and n['gameObjectPathId']==comp['gameObjectPathId'])
   hierarchyJoins=[]
   if paths is not None:
    assert all(zlib.crc32(path.encode())&0xffffffff==int(hashValue)for hashValue,path in paths.items()),'Avatar hash algorithm corroboration differs'
    nodesByPathId={n['pathId']:n for n in model['nodes']};derived={}
    def relativePath(n):
     if n['pathId']==root['pathId']and n['fileKey']==root['fileKey']:return ''
     parent=str(n['transform']['m_Father']['m_PathID'])
     if parent=='0':return None
     prefix=relativePath(nodesByPathId[parent]);return (prefix+'/'if prefix else'')+n['name']if prefix is not None else None
    for n in model['nodes']:
     path=relativePath(n)
     if path is None:continue
     h=zlib.crc32(path.encode())&0xffffffff
     if h in derived:assert derived[h]['path']==path,'Ambiguous hierarchy hash collision'
     derived[h]=dict(hash=h,path=path,transformFileKey=n['fileKey'],transformPathId=n['pathId'])
    for h,join in derived.items():
     if h not in paths:paths[h]=join['path'];hierarchyJoins.append(join)
     else:assert paths[h]==join['path'],'Avatar/hierarchy path hash disagreement'
    avatars[componentId]['additionalHierarchyCrc32Paths']=hierarchyJoins
   component=dict(id=componentId,type=comp['type'],source=dict(fileKey=comp['fileKey'],pathId=comp['pathId'],sha256=sha(a.volume/(comp['fileKey']+'.bin'))),rootTransform=dict(fileKey=root['fileKey'],pathId=root['pathId']),data=browser_safe(d),clipIds=[])
   for ff,r in refs:
    af,ao=resolve(ff,r)
    if ao is None:continue
    ident=key(af)+':'+str(ao.path_id);component['clipIds'].append(ident)
    if ident in clips:
     clips[ident]['componentIds'].append(componentId);continue
    data=ao.read_typetree();assert ao.type.name=='AnimationClip';name=data['m_Name'];safe=''.join(c if c.isalnum()or c in '-_'else'_'for c in name);stem=safe+'-'+key(af)+'-'+str(ao.path_id).replace('-','n');rawfile=stem+'.raw.json';(folder/rawfile).write_text(json.dumps(browser_safe(data),separators=(',',':'),default=str)+'\n');source=dict(file_key=key(af),path_id=str(ao.path_id),sha256=sha(a.volume/(key(af)+'.bin')));entry=dict(id=ident,name=name,source=source,raw_file=rawfile,rawSha256=sha(folder/rawfile),componentIds=[componentId],legacy=data['m_Legacy'])
    try:
     decoded=decode_jungle_legacy(data,paths);filename=stem+'.json';(folder/filename).write_text(json.dumps(decoded,separators=(',',':'),allow_nan=False)+'\n');entry.update(file=filename,sha256=sha(folder/filename),duration=decoded['duration'],trackCount=len(decoded['tracks']),validation=decoded['validation'])
    except Exception as ex:entry['decodeError']=type(ex).__name__+':'+str(ex);errors.append(dict(clipId=ident,stage='sampled',error=entry['decodeError']))
    try:
     hero=model['id'];original=dict(name=name,raw_file=rawfile);old=folder;avatarsTemp={hero:dict(paths=paths,source=avatarSource)};scope=dict(manifest={'limits':['Original local channels; no reflection/normalization/retargeting.','Source dense endpoints, no30Hz interpolation in this artifact; native controller/mixer application remains separate.']},d=data,key=source['file_key'],source=source,hero=hero,original=original,old=old,avatars=avatarsTemp,sha=sha,f32=f32,struct=struct,math=math,WIDTH=WIDTH,ATTR=ATTR);exec(sourceBody,scope);curves=scope['data'];curveFile=stem+'.curves.json';(folder/curveFile).write_text(json.dumps(curves,separators=(',',':'),allow_nan=False)+'\n');entry.update(sourceCurveFile=curveFile,sourceCurveSha256=sha(folder/curveFile),sourceCurveValidation=curves['validation'])
    except Exception as ex:entry['sourceCurveError']=type(ex).__name__+':'+str(ex);errors.append(dict(clipId=ident,stage='sourceCurve',error=entry['sourceCurveError']))
    clips[ident]=entry
   component['clipIds']=list(dict.fromkeys(component['clipIds']));components.append(component)
  result=dict(schemaVersion=1,modelId=model['id'],components=components,controllers=controllers,avatars=avatars,clips=list(clips.values()),errors=errors,limits=['All exact component/controller clip references retained; source controller arbitration/layers/transitions are not reconstructed.','Sample tracks are packaged sample-rate pose exports; original source curves/raw typetrees are separately retained when decoded.','Property/effect tracks and unresolved bindings remain explicit; no similarly named retargeting.'])
  (folder/'manifest.json').write_text(json.dumps(result,indent=2)+'\n');summaries.append(dict(modelId=model['id'],components=len(components),clips=len(clips),sampled=sum('file'in c for c in clips.values()),sourceCurves=sum('sourceCurveFile'in c for c in clips.values()),errors=errors));print(model['rootName'],'clips',len(clips),'sampled',summaries[-1]['sampled'],'source',summaries[-1]['sourceCurves'],'errors',errors,flush=True)
 (a.destination/'animation-export.json').write_text(json.dumps(summaries,indent=2)+'\n')
 from deduplicate_native_jungle_clips import deduplicate
 deduplicate(a.destination)
if __name__=='__main__':main()
