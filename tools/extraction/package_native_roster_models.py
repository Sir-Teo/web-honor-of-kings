#!/usr/bin/env python3
"""Package one shared hierarchy per exact model with all renderer primitives."""
import argparse,hashlib,json
from pathlib import Path
from functools import lru_cache
import UnityPy
from UnityPy.helpers.MeshHelper import MeshHandler
from UnityPy.helpers import TypeTreeHelper as H
from inventory_unity_volume import enable_volume_variant,load_packaged_type_trees,attach_packaged_type_trees
from export_native_heroes import guid_key
from prepare_browser_rigs import obj_geometry
p=argparse.ArgumentParser();p.add_argument('--reference',type=Path,required=True);p.add_argument('--directory',type=Path,default=Path('public/assets/native/full-roster'));a=p.parse_args();d=a.directory;url='/assets/native/full-roster/';sha=lambda b:hashlib.sha256(b).hexdigest();raw=(d/'manifest.json').read_bytes();manifest=json.loads(raw);matraw=(d/'native-materials.json').read_bytes();materials=json.loads(matraw);byid={r['hero']:r for r in materials['heroes']};index=[]
v=a.reference/'volume-0';enable_volume_variant();trees=load_packaged_type_trees(v/'7e9a5d098c1ae3fa.bin')
@lru_cache(maxsize=32)
def load(k):
 e=UnityPy.load(str(v/(k+'.bin')));attach_packaged_type_trees(e,trees);return next(iter(e.files.values()))
@lru_cache(maxsize=32)
def shader_state(material_key,fileid,pathid):
 asset=load(material_key);key=guid_key(asset.externals[fileid-1].guid)if fileid else material_key
 obj=load(key).objects[pathid];assert obj.type.name=='Shader';obj.reset();H.read_typetree_boost=None;config=H.TypeTreeConfig(True,load(key),False);base={}
 for field in obj.serialized_type.node.m_Children[:2]:base[field.m_Name]=H.read_value(field,obj.reader,config)
 parsed=base['m_ParsedForm'];subs=[]
 for si,sub in enumerate(parsed['m_SubShaders']):
  passes=[]
  for pi,pas in enumerate(sub['m_Passes']):passes.append({'index':pi,'name':pas['m_Name'],'useName':pas['m_UseName'],'type':pas['m_Type'],'platforms':pas['m_Platforms'],'state':pas['m_State'],'tags':pas['m_Tags']})
  subs.append({'index':si,'lod':sub['m_LOD'],'tags':sub['m_Tags'],'passes':passes})
 programs=None
 if key=='90c06b5002568f3e':
  pf=d/'shaders'/(key+'-9.glsl.txt')
  if pf.exists():programs={'url':url+'shaders/'+pf.name,'sha256':sha(pf.read_bytes()),'platform':9,'qualification':'Serialized OpenGL ES shader source, not active-platform selection. Native vertex color default, gamma/output and engine uniform binding remain qualified.'}
 return {'programSource':programs,'source':{'fileKey':key,'pathId':str(pathid),'sha256':sha((v/(key+'.bin')).read_bytes())},'name':parsed['m_Name'],'subshaders':subs,'fallbackName':parsed['m_FallbackName'],'properties':parsed['m_PropInfo'],'selectionQualification':'All serialized pass states retained. Active platform/LOD/pass/keyword selection and shader fragment/vertex parity remain unproved; no primary pass chosen.'}
def material(m):
 data=m['data'];src=m.get('source')or{'fileKey':m['file_key'],'pathId':str(m['path_id']),'sha256':m['file_sha256']};textures=[]
 for t in m['textures']:
  if 'texture'in t:
   tex=t['texture'];ex=tex.get('export');textures.append({'slot':t['slot'],'scale':t['scale'],'offset':t['offset'],'source':{'fileKey':tex['file_key'],'pathId':str(tex['path_id']),'sha256':tex['file_sha256']},'url':url+ex['file']if ex else None,'sha256':ex['sha256']if ex else None,'streamKey':ex['stream_key']if ex else None,'streamSha256':ex['stream_sha256']if ex else None,'width':tex['data']['m_Width'],'height':tex['data']['m_Height'],'sampler':tex['data']['m_TextureSettings'],'textureColorSpaceRaw':tex['data'].get('m_ColorSpace'),'textureFormatRaw':tex['data']['m_TextureFormat']})
  else:
   tt=dict(t);ts=t['source'];td=load(ts['fileKey']).objects[int(ts['pathId'])].read_typetree();tt.update(sampler=td['m_TextureSettings'],textureColorSpaceRaw=td.get('m_ColorSpace'),textureFormatRaw=td['m_TextureFormat'],width=td['m_Width'],height=td['m_Height']);textures.append(tt)
 ref=data['m_Shader']
 try:shader=shader_state(src['fileKey'],int(ref['m_FileID']),int(ref['m_PathID']))
 except (FileNotFoundError,KeyError)as e:shader={'error':type(e).__name__+': '+str(e),'selectionQualification':'Unresolved source Shader PPtr; no guessed render state.'}
 return {'name':data['m_Name'],'source':src,'shader':shader,'shaderPPtr':data['m_Shader'],'shaderKeywords':data.get('m_ValidKeywords',data.get('m_ShaderKeywords')),'savedProperties':{k:v for k,v in data['m_SavedProperties'].items()if k!='m_TexEnvs'},'textures':textures,'shaderStatus':'Native shader parameters only; browser shader parity unsupported.'}
def static_geometry(path,expected):
 attrs={'v':[],'vn':[],'vt':[]};indices=[]
 for line in path.read_text().splitlines():
  parts=line.split()
  if not parts:continue
  if parts[0]in attrs:attrs[parts[0]].extend(float(x)for x in parts[1:])
  elif parts[0]=='f':
   assert len(parts)==4
   for corner in parts[1:]:
    q=[int(x)for x in corner.split('/')];assert len(q)==3 and q[0]==q[1]==q[2];assert 1<=q[0]<=expected;indices.append(q[0]-1)
 assert len(attrs['v'])==expected*3 and len(attrs['vt'])in[0,expected*2]and len(attrs['vn'])in[0,expected*3]
 return {'positions':attrs['v'],'uv':attrs['vt']or None,'normals':attrs['vn']or None,'indices':indices}
for model in manifest['models']:
 skins=[p for p in model['primitives']if p['kind']=='skinned'];base=json.loads((d/(skins[0]['id']+'.rig.json')).read_text());nodes=base['nodes'];byidentity={(n['fileKey'],n['id']):i for i,n in enumerate(nodes)};by_pathid={n['id']:i for i,n in enumerate(nodes)};assert len(by_pathid)==len(nodes)
 raw_nodes=byid[skins[0]['id']]['hierarchy'];raw_byidentity={(n['file_key'],str(n['path_id'])):n for n in raw_nodes.values()}
 for node in nodes:
  t=raw_byidentity[(node['fileKey'],node['id'])]['transform'];ref=t['m_GameObject'];asset=load(node['fileKey']);gk=guid_key(asset.externals[int(ref['m_FileID'])-1].guid)if ref['m_FileID']else node['fileKey'];go=load(gk).objects[int(ref['m_PathID'])];assert go.type.name=='GameObject';gd=go.read_typetree();assert gd['m_Name']==node['name']and str(go.path_id)==node['gameObjectId'];node['active']=bool(gd['m_IsActive']);node['sourceGameObject']={'fileKey':gk,'pathId':str(go.path_id),'sha256':sha((v/(gk+'.bin')).read_bytes()),'field':'m_IsActive','rawValue':gd['m_IsActive']}
 root_file,root_go=model['root'].split(':');root_matches=[i for i,n in enumerate(nodes)if n['fileKey']==root_file and n['gameObjectId']==root_go];assert len(root_matches)==1;renderers=[]
 for pr in model['primitives']:
  r={'id':pr['id'],'kind':pr['kind'],'enabled':pr['enabled'],'enabledSourceField':'m_Enabled','sourceRenderer':pr['renderer'],'materials':[material(m)for m in pr['materials']]}
  if pr['kind']=='skinned':
   rb=(d/(pr['id']+'.rig.json')).read_bytes();rig=json.loads(rb);local={i:byidentity[(n['fileKey'],n['id'])]for i,n in enumerate(rig['nodes'])};assert len(local)==len(nodes)
   for i,n in enumerate(rig['nodes']):
    original=nodes[local[i]]
    for field in['position','quaternion','scale','gameObjectId','name']:assert n[field]==original[field]
    assert (local[n['parent']]if n['parent']>=0 else -1)==original['parent']
   r.update(meshNode=local[rig['meshNode']],rootBone=local[rig['rootBone']],bones=[local[i]for i in rig['bones']],bindPoses=rig['bindPoses'],skinIndices=rig['skinIndices'],skinWeights=rig['skinWeights'],sourceMesh={'fileKey':rig['source']['meshFileKey'],'pathId':rig['source']['meshPathId'],'sha256':rig['source']['meshFileSha256']},validation=rig['validation'],sourceRigSha256=sha(rb),**{k:rig[k]for k in['positions','normals','uv','indices']})
   subs=byid[pr['id']]['mesh']['data']['m_SubMeshes']
  else:
   ob=(d/(pr['id']+'.obj')).read_bytes();assert sha(ob)==pr['objSha256'];r.update(meshNode=by_pathid[pr['transformId']],sourceMesh=pr['mesh'],validation={'vertices':pr['vertices'],'triangles':pr['triangles']},**static_geometry(d/(pr['id']+'.obj'),pr['vertices']));subs=pr['sourceSubmeshes']
  offset=0;groups=[]
  for n,s in enumerate(subs):
   assert s['topology']==0 and s['indexCount']%3==0 and n<len(r['materials']);groups.append({'start':offset,'count':s['indexCount'],'materialIndex':n,'source':s});offset+=s['indexCount']
  assert offset==len(r['indices']);r['submeshes']=groups
  mesh_source=r['sourceMesh'];mesh_obj=load(mesh_source['fileKey']).objects[int(mesh_source['pathId'])];decoded_mesh=MeshHandler(mesh_obj.parse_as_object());decoded_mesh.process();colors=decoded_mesh.m_Colors
  assert colors is None or len(colors)==len(r['positions'])//3
  r['colors']=[c for rgba in colors for c in rgba]if colors is not None else None
  r['colorSourceQualification']='Exact decoded native vertex colors; null means source color channel absent. Engine default attribute binding unproved; no white/black fallback asserted.'
  renderers.append(r)
 clips=[]
 for c in model['clips']:
  cc=dict(c);owner=dict(c['animationOwner']);owner['rootNode']=byidentity[(owner['rootTransformFileKey'],owner['rootTransformId'])];cc['animationOwner']=owner;clips.append(cc)
 out={'schemaVersion':1,'id':model['id'],'nativeHeroId':model['nativeHeroId'],'name':model['name'],'aliasConfigIds':model['aliasConfigIds'],'source':{'root':model['root'],'authoredLodSlots':model['authoredLodSlots'],'allAliasAuthoredLodSlots':model['allAliasAuthoredLodSlots'],'apkVersion':manifest['apkVersion'],'apkSha256':manifest['apkSha256'],'manifestSha256':sha(raw),'materialsSha256':sha(matraw)},'coordinates':base['coordinates'],'nodes':nodes,'rootNode':root_matches[0],'renderers':renderers,'clips':clips,'limits':manifest['limits']+['Shared node indices are remapped by exact fileKey/pathId. Per-renderer bone order, bind poses, skin indices/weights and material/submesh groups remain independent.','Static renderer children retain exact meshNode TRS; they are not attached as skinned vertices.','Transform sampling may omit unmatched authored LOD paths only with explicit inspection warning; property tracks remain unsupported and never mapped to guessed material/renderer actions.']};f=d/(model['id']+'.model.json');f.write_text(json.dumps(out,separators=(',',':'),ensure_ascii=False,allow_nan=False)+'\n');index.append({'id':model['id'],'nativeHeroId':model['nativeHeroId'],'name':model['name'],'aliasConfigIds':model['aliasConfigIds'],'url':url+f.name,'sha256':sha(f.read_bytes()),'bytes':f.stat().st_size,'nodes':len(nodes),'renderers':len(renderers),'skinnedRenderers':len(skins),'clipCount':len(clips),'decodedClips':sum('url'in c for c in clips),'fullyBoundTransformClips':sum(c.get('supportedTransformBinding',False)for c in clips),'clipsWithUnsupportedPropertyTracks':sum(bool(c.get('unsupportedPropertyTrackCount'))for c in clips)});print(model['id'],len(nodes),'nodes',len(renderers),'renderers',f.stat().st_size,'bytes')
report={'schemaVersion':1,'apkVersion':manifest['apkVersion'],'apkSha256':manifest['apkSha256'],'quality':'Authored ArtPrefabLOD slot4; active native quality selection unobserved.','models':index,'existingHeroAssets':{'excludedNativeHeroIds':[142,166,169],'manifestUrl':'/assets/native/heroes/manifest.json'},'manifestUrl':url+'manifest.json','manifestSha256':sha(raw),'limits':manifest['limits']};(d/'index.json').write_text(json.dumps(report,indent=2,ensure_ascii=False)+'\n');print('index',sha((d/'index.json').read_bytes()))
