"""Retain additional renderer/component source records and exact material texture inputs. No simulation."""
import json,hashlib,inspect,struct,textwrap,math
from pathlib import Path
import UnityPy
from inventory_unity_volume import enable_volume_variant,load_packaged_type_trees,attach_packaged_type_trees
from export_native_heroes import guid_key,browser_safe
import package_native_jungle_assets as pack
V=Path('/Users/teodev/Developer/hok-reference/volume-0');W=Path('/Users/teodev/Developer/hok-reference/recovered/jungle-alternate-assets-1029');D=Path(__file__).resolve().parents[2]/'public/assets/native/jungle-alternate/component-source';D.mkdir(exist_ok=True);sha=lambda b:hashlib.sha256(b).hexdigest();enable_volume_variant();trees=load_packaged_type_trees(V/'7e9a5d098c1ae3fa.bin');cache={}
def load(k):
 if k not in cache:
  env=UnityPy.load(str(V/(k+'.bin')));attach_packaged_type_trees(env,trees);cache[k]=next(iter(env.files.values()))
 return cache[k]
def key(f):return next(k for k,v in cache.items()if v is f)
def resolve(f,r):
 if not int(r['m_PathID']):return None,None
 ff=load(guid_key(f.externals[int(r['m_FileID'])-1].guid))if int(r['m_FileID'])else f
 return ff,ff.objects[int(r['m_PathID'])]
# Reuse the original package shader parser without invoking package() or any of its writes.
src=inspect.getsource(pack.package);start=src.index(' shaderCache={}');end=src.index(' def describe(',start);scope=dict(pack.__dict__,volume=V,load=load,resolve=resolve,key=key);exec(textwrap.dedent(src[start:end]),scope);shader=scope['shader'];mats={};models=[]
for a in json.loads((W/'component-audit.json').read_bytes())['models']:
 extra=[]
 for r in a['components']:
  if r['type']not in['ParticleSystem','ParticleSystemRenderer','MonoBehaviour']:continue
  f=load(r['componentFileKey']);o=f.objects[int(r['componentPathId'])];data=o.read_typetree();rawObject=o.get_raw_data();row=dict(r,data=data,sourceSha256=sha((V/(r['componentFileKey']+'.bin')).read_bytes()),objectByteStart=o.byte_start,objectByteSize=o.byte_size,objectSha256=sha(rawObject),rawSerializedHex=rawObject.hex())
  if o.type.name=='MonoBehaviour':
   ref=data['m_Script'];external=f.externals[int(ref['m_FileID'])-1]if int(ref['m_FileID'])else None
   try:
    sf,so=resolve(f,ref);row['script']=dict(resolved=True,fileKey=key(sf),pathId=str(so.path_id),sourceSha256=sha((V/(key(sf)+'.bin')).read_bytes()),data=so.read_typetree())if so else None
   except (StopIteration,FileNotFoundError,KeyError):row['script']=dict(resolved=False,reference=ref,externalPath=external.path if external else None,externalGuid=external.guid.hex()if external else None,reason='External/virtual script context is not an ordinary serialized-file object join; raw PPtr and full component bytes retained, no class guessed')
  if o.type.name=='ParticleSystemRenderer':
   row['materials']=[]
   for ref in data['m_Materials']:
    mf,mo=resolve(f,ref);assert mo is not None;mid=key(mf)+':'+str(mo.path_id);row['materials'].append(mid)
    if mid in mats:continue
    md=mo.read_typetree();textures=[]
    for name,env in md['m_SavedProperties']['m_TexEnvs']:
     if not int(env['m_Texture']['m_PathID']):continue
     tf,to=resolve(mf,env['m_Texture']);td=to.read_typetree();st=td.get('m_StreamData');streamKey=None;streamHash=None
     if st and st['path']:
      streamKey=guid_key(('/'+st['path'].replace('\\','/').lower()).encode());sb=(V/(streamKey+'.bin')).read_bytes();streamHash=sha(sb);start=st['offset'];end=start+st['size'];assert 0<=start<end<=len(sb);raw=sb[start:end]
     else:raw=td.get('image data',td.get('m_ImageData'));assert raw
     from UnityPy.export.Texture2DConverter import parse_image_data
     image=parse_image_data(bytes(raw),td['m_Width'],td['m_Height'],td['m_TextureFormat'],(2022,3,0,0),13,None,True);filename=key(tf)+'-'+str(to.path_id)+'.png';image.save(D/filename);textures.append(dict(slot=name,scale=env['m_Scale'],offset=env['m_Offset'],file=filename,sha256=sha((D/filename).read_bytes()),width=td['m_Width'],height=td['m_Height'],source=dict(fileKey=key(tf),pathId=str(to.path_id),sha256=sha((V/(key(tf)+'.bin')).read_bytes())),streamKey=streamKey,streamSha256=streamHash))
    mats[mid]=dict(source=dict(fileKey=key(mf),pathId=str(mo.path_id),sha256=sha((V/(key(mf)+'.bin')).read_bytes())),data=md,shaderSource=shader(mf,md['m_Shader']),textures=textures)
  extra.append(row)
 if extra:models.append(dict(modelId=a['modelId'],rootName=a['rootName'],records=extra))
result=dict(schemaVersion=1,authority='Original extra ParticleSystem/ParticleSystemRenderer/MonoBehaviour records and exact material/texture/shader joins; no particle birth, simulation, rendering or script callbacks.',auditSha256=sha((W/'component-audit.json').read_bytes()),models=models,materials=mats,sourceFiles={k:sha((V/(k+'.bin')).read_bytes())for k in sorted(cache)},limits=['These source component records are not MeshRenderer/SkinnedMeshRenderer model pieces and are not added to the browser loader.','Raw PPtr/module/script fields retained; optional shape/mesh/subemitter/noise resources and script runtime consumers require separate selection/application proofs.','TexturePNG is exact source decode; GPU shader variant/material parity, native particle clocks/birth/geometry, property bindings and script semantics remain unadmitted.'])
nonfinite=[]
def raw_safe(v,path=''):
 if isinstance(v,dict):return {k:raw_safe(x,path+'/'+k)for k,x in v.items()}
 if isinstance(v,list):return [raw_safe(x,path+'/'+str(i))for i,x in enumerate(v)]
 if isinstance(v,float)and not math.isfinite(v):
  tag='NaN'if math.isnan(v)else('+Infinity'if v>0 else'-Infinity');nonfinite.append(dict(path=path,tag=tag));return {'$nonFiniteFloat':tag}
 return v
result=raw_safe(browser_safe(result));result['nonFiniteFloatRecords']=nonfinite;result['limits'].append('Non-finite decoded source floats are explicit tagged objects, never zeroed or passed as simulation-ready numbers; full raw serialized object bytes and hashes preserve their exact original bits.')
(D/'manifest.json').write_text(json.dumps(result,indent=2,allow_nan=False)+'\n');print('models',len(models),'records',sum(len(m['records'])for m in models),'materials',len(mats),'textures',sum(len(m['textures'])for m in mats.values()),'sha',sha((D/'manifest.json').read_bytes()))
