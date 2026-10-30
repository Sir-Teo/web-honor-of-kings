#!/usr/bin/env python3
"""Export additional source LOD4 roster assets; preserve existing three-hero paths."""
import argparse,hashlib,json,struct,re,zlib
from pathlib import Path
from functools import lru_cache
import UnityPy
from UnityPy.helpers.MeshHelper import MeshHandler
from UnityPy.export.Texture2DConverter import parse_image_data
from inventory_unity_volume import enable_volume_variant,load_packaged_type_trees,attach_packaged_type_trees
from export_native_heroes import guid_key,hash_bytes,browser_safe,export as export_skinned
from complete_native_hero_hierarchy import complete
from prepare_browser_rigs import prepare
from decode_native_roster_clip import decode_roster_clip
p=argparse.ArgumentParser();p.add_argument('--reference',type=Path,required=True);p.add_argument('--output',type=Path,default=Path('public/assets/native/full-roster'));a=p.parse_args();v=a.reference/'volume-0';out=a.output;out.mkdir(parents=True,exist_ok=True);rawproof=Path('public/reference/native-roster/model-availability.json').read_bytes();proof=json.loads(rawproof);inventory=json.load(open('public/reference/native-roster/full-inventory.json'));sha=lambda b:hashlib.sha256(b).hexdigest();enable_volume_variant();trees=load_packaged_type_trees(v/'7e9a5d098c1ae3fa.bin')
@lru_cache(maxsize=96)
def load(k):
 e=UnityPy.load(str(v/(k+'.bin')));attach_packaged_type_trees(e,trees);return next(iter(e.files.values()))
def resolve(k,r):
 if not r or not int(r.get('m_PathID',0)):return None
 f=load(k);nk=guid_key(f.externals[int(r['m_FileID'])-1].guid)if r['m_FileID']else k;return nk,load(nk).objects[int(r['m_PathID'])]
def source(k,o):return {'fileKey':k,'pathId':str(o.path_id),'type':o.type.name,'sha256':sha((v/(k+'.bin')).read_bytes())}
def safe(s):return re.sub(r'[^\w-]','_',s)
avatar_oracles=[]
for model in proof['models'].values():
 for entry in model['objects']:
  if entry['type']!='Avatar':continue
  k=entry['fileKey'];obj=load(k).objects[int(entry['pathId'])]
  for h,path in obj.read_typetree()['m_TOS']:
   assert zlib.crc32(path.encode())==h,'Source Avatar path hash is not CRC32'
   avatar_oracles.append({'avatar':source(k,obj),'hash':h,'path':path})
assert len(avatar_oracles)>=166
selected=[];records=[];primitives={} 
for root,m in proof['models'].items():
 hero=next((r for r in inventory['rows']if r['id']in m['heroConfigIds']and r['category']=='static-reference-eligible'),None)
 if hero is None or hero['id']in[142,166,169]:continue
 ident='hero-'+str(hero['id']);row={'id':ident,'nativeHeroId':hero['id'],'name':hero['name'],'aliasConfigIds':m['heroConfigIds'],'authoredLodSlots':sorted({lod['slot']for lod in hero['modelLodSlots']if lod.get('fileKey','')+':'+lod.get('pathId','')==root}),'allAliasAuthoredLodSlots':m['authoredLodSlots'],'root':root,'primitives':[],'clips':[],'animationErrors':[]};selected.append((row,m))
 for n,o in enumerate(x for x in m['objects']if x['type']=='SkinnedMeshRenderer'):
  k=o['fileKey'];obj=load(k).objects[int(o['pathId'])];d=obj.read_typetree();assert len(d['m_Materials'])==1,'Multiple material slots require explicit per-material output naming';pid=ident+'-skin-'+str(n);records.append({'id':pid,'key':k,'path_id':str(obj.path_id),'renderer':d});row['primitives'].append({'id':pid,'kind':'skinned','renderer':source(k,obj),'enabled':bool(d['m_Enabled'])})
assert len(selected)==18
export_skinned(v,out,records);complete(v,out/'native-materials.json')
# The reused rig converter's optional sibling manifest expects its older assets schema.
previous=(out/'manifest.json').read_bytes()if(out/'manifest.json').exists()else None
if previous is not None:(out/'manifest.json').unlink()
try:prepare(out/'native-materials.json',out)
finally:
 if previous is not None:(out/'manifest.json').write_bytes(previous)
materials=json.load(open(out/'native-materials.json'));rigs=json.load(open(out/'rig-manifest.json'));rigmap={r['hero']:r for r in rigs['rigs']}
for row,m in selected:
 base=row['id'];primary=next(h for h in materials['heroes']if h['hero']==row['primitives'][0]['id']);hierarchy=primary['hierarchy'];nodes={(n['file_key'],int(n['path_id'])):n for n in hierarchy.values()};bygo={int(n['transform']['m_GameObject']['m_PathID']):(k,pid)for(k,pid),n in nodes.items()}
 for pr in row['primitives']:
  r=rigmap[pr['id']];pr.update(rigUrl='/assets/native/full-roster/'+pr['id']+'.rig.json',objUrl='/assets/native/full-roster/'+pr['id']+'.obj',rigSha256=r['sha256'],validation={k:v for k,v in r.items()if k not in['path','sha256','hero']})
  h=next(h for h in materials['heroes']if h['hero']==pr['id']);pr['materials']=h['materials']
 # Static renderer/filter primitives (including authored shadow planes) stay separate.
 for n,entry in enumerate(x for x in m['objects']if x['type']=='MeshRenderer'):
  k=entry['fileKey'];ro=load(k).objects[int(entry['pathId'])];rd=ro.read_typetree();gk,go=resolve(k,rd['m_GameObject']);gd=go.read_typetree();filters=[]
  for c in gd['m_Component']:
   ck,co=resolve(gk,c['component'])
   if co.type.name=='MeshFilter':filters.append((ck,co))
  assert len(filters)==1;fk,fo=filters[0];mk,mo=resolve(fk,fo.read_typetree()['m_Mesh']);mesh=mo.parse_as_object();handler=MeshHandler(mesh);handler.process();pid=base+'-static-'+str(n);objdata=mesh.export().encode();(out/(pid+'.obj')).write_bytes(objdata);pr={'id':pid,'kind':'static','renderer':source(k,ro),'enabled':bool(rd['m_Enabled']),'mesh':source(mk,mo),'objUrl':'/assets/native/full-roster/'+pid+'.obj','objSha256':sha(objdata),'vertices':handler.m_VertexCount,'triangles':sum(len(t)for t in handler.get_triangles()),'transformId':str(bygo[int(go.path_id)][1]),'sourceSubmeshes':mo.read_typetree()['m_SubMeshes'],'materials':[]}
  for mi,ref in enumerate(rd['m_Materials']):
   ak,ao=resolve(k,ref);ad=ao.read_typetree();material={'source':source(ak,ao),'data':ad,'textures':[]}
   for name,env in ad['m_SavedProperties']['m_TexEnvs']:
    target=resolve(ak,env['m_Texture'])
    if not target:continue
    tk,to=target;td=to.read_typetree();s=td['m_StreamData'];sk=hash_bytes(('/'+s['path'].replace('\\','/').lower()).encode())if s['path']else None;raw=(v/(sk+'.bin')).read_bytes()if sk else td['image data'];start=int(s['offset'])if sk else 0;size=int(s['size'])if sk else len(raw);assert 0<=start<=start+size<=len(raw);image=parse_image_data(raw[start:start+size],td['m_Width'],td['m_Height'],td['m_TextureFormat'],(2022,3,0,0),13,None,True);filename=f'{pid}-material-{mi}-{safe(name)}.png';image.save(out/filename);material['textures'].append({'slot':name,'scale':env['m_Scale'],'offset':env['m_Offset'],'source':source(tk,to),'url':'/assets/native/full-roster/'+filename,'sha256':sha((out/filename).read_bytes()),'streamKey':sk,'streamSha256':sha(raw),'streamOffset':start,'streamSize':size})
   pr['materials'].append(material)
  row['primitives'].append(pr)
 # Every animation owner retains its source relative Transform root. No guessed retargeting.
 adir=out/'animations';adir.mkdir(exist_ok=True);seen=set()
 for entry in(x for x in m['objects']if x['type']in['Animation','Animator']):
  k=entry['fileKey'];ao=load(k).objects[int(entry['pathId'])];ad=ao.read_typetree();gk,go=resolve(k,ad['m_GameObject']);rootnode=bygo[int(go.path_id)];refs=[];avatar_map=None;owner={'component':source(k,ao),'gameObject':source(gk,go),'rootTransformId':str(rootnode[1]),'rootTransformFileKey':rootnode[0]}
  if ao.type.name=='Animation':refs=[(k,r)for r in ad['m_Animations']]
  else:
   target=resolve(k,ad['m_Avatar'])
   if target:
    ak,av=target;avatar_map=dict(av.read_typetree()['m_TOS']);owner['avatar']=source(ak,av)
   target=resolve(k,ad['m_Controller'])
   if target:
    ck,controller=target;assert controller.type.name=='AnimatorController';owner['controller']=source(ck,controller);refs=[(ck,r)for r in controller.read_typetree()['m_AnimationClips']]
  # Exact full relative paths under the component root, including the empty root path.
  paths={};pending=[(rootnode,'')]
  while pending:
   identity,path=pending.pop();assert path not in paths;paths[path]=str(identity[1]);node=nodes[identity]
   for c in node['transform']['m_Children']:
    tk,to=resolve(identity[0],c);child=(tk,to.path_id);assert child in nodes;name=nodes[child]['name'];pending.append((child,path+'/'+name if path else name))
  # Independent Avatar m_TOS oracles establish CRC32 path hashing; full hierarchy
  # paths are admitted only under collision-free equality, never fuzzy retargeting.
  path_hashes={}
  for path in paths:
   h=zlib.crc32(path.encode());assert h not in path_hashes,'Ambiguous source relative path CRC32'
   path_hashes[h]=path
  if avatar_map is None:avatar_map={}
  additions={h:path for h,path in path_hashes.items()if h not in avatar_map}
  avatar_map={**additions,**avatar_map};owner['pathHashBinding']={'algorithm':'CRC32 UTF8 exact relative path','sourceAvatarOracleCount':len(avatar_oracles),'hierarchyPathCount':len(paths),'newExactHierarchyHashBindings':len(additions),'limits':'Only exact unique full32 matches. Avatar-authored paths retain precedence; absent LOD bones remain unbound.'}
  for ck,ref in refs:
   target=resolve(ck,ref)
   if not target:continue
   nk,co=target;identity=(nk,co.path_id,rootnode)
   if identity in seen:continue
   seen.add(identity);d=co.read_typetree();clipname=base+'-'+safe(d['m_Name'])+'-'+nk;entry={'name':d['m_Name'],'source':source(nk,co),'animationOwner':owner};rawfile=clipname+'.raw.json';(adir/rawfile).write_text(json.dumps(browser_safe(d),separators=(',',':'),default=str)+'\n');entry['rawUrl']='/assets/native/full-roster/animations/'+rawfile;entry['rawSha256']=sha((adir/rawfile).read_bytes())
   try:
    decoded=decode_roster_clip(d,avatar_map);unbound=[{'path':t['path'],'attribute':t['attribute']}for t in decoded['tracks']if t['path']not in paths];entry['pathValidation']={'relativePathCount':len(paths),'unboundTransformTracks':unbound,'unresolvedHashTracks':len(decoded['unresolved_tracks']),'unresolvedTransformHashTracks':sum(t.get('kind')!='property'for t in decoded['unresolved_tracks']),'propertyTrackCount':len(decoded['property_tracks']),'unresolvedPropertyTrackCount':sum(t.get('kind')=='property'for t in decoded['unresolved_tracks'])};entry['supportedTransformBinding']=not unbound and not entry['pathValidation']['unresolvedTransformHashTracks'];entry['unsupportedPropertyTrackCount']=entry['pathValidation']['propertyTrackCount']+entry['pathValidation']['unresolvedPropertyTrackCount'];filename=clipname+'.json';(adir/filename).write_text(json.dumps(decoded,separators=(',',':'),allow_nan=False)+'\n');entry.update(url='/assets/native/full-roster/animations/'+filename,sha256=sha((adir/filename).read_bytes()),duration=decoded['duration'],validation=decoded['validation'])
   except Exception as e:entry['error']=type(e).__name__+': '+str(e);row['animationErrors'].append({'name':d['m_Name'],'error':entry['error']})
   row['clips'].append(entry)
 row['shaderStatus']='Native material/shader parameters retained; generic browser shader parity is unsupported and not silently substituted.'
 print(base,'primitives',len(row['primitives']),'clips',len(row['clips']),'decodeErrors',len(row['animationErrors']),flush=True)
manifest={'schemaVersion':1,'apkVersion':inventory['apkVersion'],'apkSha256':inventory['apkSha256'],'quality':'Exact authored ArtPrefabLOD slot4; no active native quality selection claimed.','sourceModelAvailabilitySha256':sha(rawproof),'models':[r for r,m in selected],'pathHashProof':{'algorithm':'CRC32 UTF8 exact path','independentSourceAvatarOracles':avatar_oracles,'oracleCount':len(avatar_oracles)},'excludedExistingHeroIds':[142,166,169],'rigManifestSha256':sha((out/'rig-manifest.json').read_bytes()),'sourceMaterialsSha256':sha((out/'native-materials.json').read_bytes()),'limits':['Default retained models only; no hero kits, playability, skins or active roster availability inferred.','Exact source bindpose/weight/TRS values retained without rest correction or renormalization. Source rest residuals remain in validation.','Clip sampling follows existing verified decoder; unresolved paths, unsupported layouts and property tracks remain explicit. Unsupported clips are not synthesized.','Material native shader parameters retained; rendering/effects parity and runtime controller state selection remain separate.']};(out/'manifest.json').write_text(json.dumps(browser_safe(manifest),indent=2,ensure_ascii=False)+'\n');first_static=next(pr for row,m in selected for pr in row['primitives']if pr['kind']=='static');sm=first_static['materials'][0];native_shader_map={'materials':{'source-static':{'source':{'file_key':sm['source']['fileKey']},'shader':sm['data']['m_Shader']}}};map_path=a.reference/'recovered/full-roster-alpha-material-map.json';map_path.write_text(json.dumps(native_shader_map,indent=2)+'\n');print('manifest',sha((out/'manifest.json').read_bytes()))
