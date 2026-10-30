#!/usr/bin/env python3
"""Export exact original-volume Angela S1 fly particle prefab dependencies.
Source AGE→native LOD suffix array→full64 Shared registry→PPtr edges only.
No live content acquisition; no particle simulation or scheduling invented.
"""
import argparse,hashlib,json,struct,sys,subprocess
from pathlib import Path
import UnityPy
from UnityPy.helpers import TypeTreeHelper as H
from inventory_unity_volume import enable_volume_variant,load_packaged_type_trees,attach_packaged_type_trees
from export_native_heroes import hash_bytes,browser_safe
from qtsk_db import Database
p=argparse.ArgumentParser();p.add_argument('--reference',type=Path,default=Path('/Users/teodev/Developer/hok-reference'));a=p.parse_args();root=Path(__file__).resolve().parents[2];v=a.reference/'volume-0';r=a.reference/'recovered';out=root/'public/assets/native/projectiles/angela-s1';out.mkdir(parents=True,exist_ok=True);proofdir=root/'public/reference/native-projectiles';proofdir.mkdir(exist_ok=True);sha=lambda b:hashlib.sha256(b).hexdigest();enable_volume_variant();trees=load_packaged_type_trees(v/'7e9a5d098c1ae3fa.bin');cache={};sources={};registry={x.key:bytes(x.value)for x in Database(v/'d9a717596b9b9855.bin').records()}
def load(key):
 if key not in cache:
  e=UnityPy.load(str(v/(key+'.bin')));attach_packaged_type_trees(e,trees);cache[key]=next(iter(e.files.values()));sources[key]={'fileKey':key,'sha256':sha((v/(key+'.bin')).read_bytes()),'bytes':(v/(key+'.bin')).stat().st_size,'externals':[{'fileId':i+1,'guidHex':x.guid.hex(),'fileKey':hash_bytes(x.guid),'path':x.path}for i,x in enumerate(cache[key].externals)]}
 return cache[key]
def resolve(key,ref):
 if not int(ref['m_PathID']):return None,None
 f=load(key);k=hash_bytes(f.externals[ref['m_FileID']-1].guid)if ref['m_FileID']else key
 return k,load(k).objects[int(ref['m_PathID'])]
def describe(key,o):return {'fileKey':key,'pathId':str(o.path_id),'type':o.type.name,'data':o.read_typetree()}
trajectorypath=root/'public/reference/native-combat/angela-s1-trajectory.json';trajectory=json.loads(trajectorypath.read_text());graphpath=root/'public/reference/native-combat/skill-damage-types.json';graph=json.loads(graphpath.read_text());program=next(x for x in graph['programs']if x['key']=='a5b800ab978faeec');assert sha((v/(program['key']+'.bin')).read_bytes())==program['sourceSha256'];track=next(x for x in program['tracks']if x['index']==4);logical=next(x['value']for x in track['events'][0]['properties']if x['name']=='resourceName');assert logical=='prefab_skill_effects/hero_skill_effects/142_caiwenji/meilin_fly_spell01';materials={};textures={};shaders={};prefabs=[];joins=[]
for suffix in ['_hdd','_LOD0','_LOD1','_LOD2','_LOD3','_LOD4']:
 canonical=('Shared/'+logical+suffix).lower();key=hash_bytes(canonical.encode());value=registry.get(bytes.fromhex(key));row={'logicalPath':logical,'suffix':suffix,'canonicalPath':canonical,'full64RegistryKey':key,'registryValueHex':value.hex()if value else None,'available':False}
 if value:
  fk=value[:8].hex();pid=struct.unpack_from('<q',value,8)[0];row.update(fileKey=fk,pathId=str(pid),available=(v/(fk+'.bin')).exists())
 joins.append(row)
 if suffix not in ['_LOD3','_LOD4']or not row['available']:continue
 asset=load(fk);go=asset.objects[pid];assert go.type.name=='GameObject';assert go.read_typetree()['m_Name']=='MeiLin_fly_spell01'+suffix
 objects=[describe(fk,o)for o in asset.objects.values()];prefabs.append({'registry':row,'objects':objects})
 for o in asset.objects.values():
  if o.type.name!='ParticleSystemRenderer':continue
  d=o.read_typetree()
  for ref in d['m_Materials']:
   mk,mo=resolve(fk,ref)
   if mo is None:continue
   identity=mk+':'+str(mo.path_id)
   if identity in materials:continue
   mat=describe(mk,mo);mat['textures']=[];md=mat['data'];materials[identity]=mat
   sk,so=resolve(mk,md['m_Shader']);sid=sk+':'+str(so.path_id)
   if sid not in shaders:
    H.read_typetree_boost=None;so.reset();base={};config=H.TypeTreeConfig(True,load(sk),False)
    for node in so.serialized_type.node.m_Children[:2]:base[node.m_Name]=H.read_value(node,so.reader,config)
    shaders[sid]={'fileKey':sk,'pathId':str(so.path_id),'serializedBase':base}
   for slot,env in md['m_SavedProperties']['m_TexEnvs']:
    tk,to=resolve(mk,env['m_Texture'])
    if to is None:continue
    tid=tk+':'+str(to.path_id);tex=textures.get(tid)
    if tex is None:
     tex=describe(tk,to);td=tex['data'];stream=td.get('m_StreamData');filename=tk+'-'+str(to.path_id)+'.png'
     if stream and stream['path']:
      sk=hash_bytes(('/'+stream['path'].replace('\\','/').lower()).encode());rb=(v/(sk+'.bin')).read_bytes();start=stream['offset'];size=stream['size'];assert 0<=start<start+size<=len(rb)
      from UnityPy.export.Texture2DConverter import parse_image_data
      im=parse_image_data(rb[start:start+size],td['m_Width'],td['m_Height'],td['m_TextureFormat'],(2022,3,0,0),13,None,True);im.save(out/filename);tex['stream']={'key':sk,'path':stream['path'],'offset':start,'size':size,'sha256':sha(rb),'extentSha256':sha(rb[start:start+size])}
     else:im=to.read().image;im.save(out/filename)
     tex['png']={'url':'/assets/native/projectiles/angela-s1/'+filename,'width':im.width,'height':im.height,'sha256':sha((out/filename).read_bytes()),'decoder':'UnityPy source Texture2D decode with native exporter vertical flip; shader/sampling separate'};textures[tid]=tex
    mat['textures'].append({'slot':slot,'scale':env['m_Scale'],'offset':env['m_Offset'],'textureIdentity':tid})
manifest={'schemaVersion':1,'sourceVersion':'12.1.1.6','authority':'Original retained APK volume0 bytes only; exact source path/hash/PPtr dependency joins','sourceAction':{'programKey':program['key'],'sha256':program['sourceSha256'],'logicalPath':program['logicalPath'],'triggerTrack':track},'prefabs':prefabs,'materials':materials,'textures':textures,'shaders':shaders,'sourceFiles':list(sources.values()),'registryJoins':joins,'limits':['The renderer uses ParticleSystem billboards; there is no source static Mesh to export for these fly prefabs.','LOD3/LOD4 are separate exact retained variants; current native/browser selected runtime LOD is not established.','Particle spawn/burst/lifetime/color-over-time/random seed/billboard stretch and animation semantics require consumers; authored serialized values alone are not a faithful particle simulator.','No renderer/app replacement is made by this asset export.','Source AGE TriggerParticle tracking/objectSpace behavior and SpawnObjectDuration logical object2 are separate from rendering prefab object state.','Shaders/material render state must be consumed exactly; PNGs alone do not specify blend/color-space/final output.','No publisher7 resource bytes or live patch assets are included.','Source fly track4 haskind11 skin/avatarIDs[14211]; kind11 inclusion/exclusion is unproved, so this export doesnotadmit selecteddefaultskin visual.']}
(out/'manifest.json').write_text(json.dumps(browser_safe(manifest),indent=2,default=lambda b:{'byteLength':len(b),'sha256':sha(bytes(b))} if isinstance(b,(bytes,bytearray)) else str(b))+'\n')
# Existing shader exporter takes a material-source carrier with exact m_Shader PPtrs.
carrier={'materials':{key:{'source':{'file_key':m['fileKey'],'path_id':m['pathId']},'shader':m['data']['m_Shader']}for key,m in materials.items()}};(out/'shader-input.json').write_text(json.dumps(carrier,indent=2)+'\n')
subprocess.run([sys.executable,str(root/'tools/extraction/export_native_shaders.py'),str(v),str(out/'shader-input.json'),str(out/'shaders')],check=True)
proof={'schemaVersion':1,'authority':manifest['authority'],'trajectory':{'url':'/reference/native-combat/angela-s1-trajectory.json','sha256':sha(trajectorypath.read_bytes())},'graph':{'url':'/reference/native-combat/skill-damage-types.json','sha256':sha(graphpath.read_bytes())},'sourceAction':manifest['sourceAction'],'nativeSuffixEvidence':{'path':str(r/'angela-projectile-visual/lod-suffixes.json'),'values':json.loads((r/'angela-projectile-visual/lod-suffixes.json').read_text())['values'],'qualification':'Passive static array corroboration from current patched runtime; exported resource bytes and full64 registry are original .6. Selection not claimed.'},'nativePathMethods':[{'name':'LoadLibrary.GetLoadParticleRealPath','rva':'0x6a3ee24','calls':'LODManager.GetLodPathInfo0x5629150 viae9ac168'},{'name':'LODManager.GetPathWithLodWithoutExtName','rva':'0x56289d4','logic':'stem+suffixfromstaticLODManagerarray, optionalfallbacksecondarray; originalextension appended byGetLodPathInfo; resourceexistscheck separate'}],'prefixProof':{'url':'/reference/native-actorinfo/resource-prefix-proof.json','sha256':sha((root/'public/reference/native-actorinfo/resource-prefix-proof.json').read_bytes())},'registry':{'key':'d9a717596b9b9855','sha256':sha((v/'d9a717596b9b9855.bin').read_bytes())},'joins':joins,'manifest':{'url':'/assets/native/projectiles/angela-s1/manifest.json','sha256':sha((out/'manifest.json').read_bytes())},'shaderPrograms':{'url':'/assets/native/projectiles/angela-s1/shaders/manifest.json','sha256':sha((out/'shaders/manifest.json').read_bytes())},'limits':manifest['limits']};(proofdir/'angela-s1-visual.json').write_text(json.dumps(browser_safe(proof),indent=2)+'\n');print(json.dumps({'prefabs':len(prefabs),'materials':len(materials),'textures':len(textures),'sources':len(sources)}))
