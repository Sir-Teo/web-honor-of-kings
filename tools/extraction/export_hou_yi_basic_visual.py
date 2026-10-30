#!/usr/bin/env python3
"""Original Hou Yi ordinary/strengthened basic visual input export, with no chosen runtime LOD or simulator."""
from pathlib import Path
import argparse,json,hashlib,struct,re,base64,math
import UnityPy,lz4.block
from UnityPy.helpers import TypeTreeHelper as H
from UnityPy.helpers.MeshHelper import MeshHandler
from UnityPy.streams import EndianBinaryReader
from UnityPy.export.ShaderConverter import ShaderSubProgram
from inventory_unity_volume import enable_volume_variant,load_packaged_type_trees,attach_packaged_type_trees
from export_native_heroes import hash_bytes,browser_safe
from qtsk_db import Database
p=argparse.ArgumentParser();p.add_argument('--reference',type=Path,default=Path('/Users/teodev/Developer/hok-reference'));a=p.parse_args();root=Path(__file__).resolve().parents[2];v=a.reference/'volume-0';out=root/'public/assets/native/projectiles/hou-yi-basic';out.mkdir(parents=True,exist_ok=True);url='/assets/native/projectiles/hou-yi-basic/';sha=lambda b:hashlib.sha256(b).hexdigest();enable_volume_variant();H.read_typetree_boost=None;trees=load_packaged_type_trees(v/'7e9a5d098c1ae3fa.bin');cache={};sources={};reg={x.key:bytes(x.value)for x in Database(v/'d9a717596b9b9855.bin').records()};graphPath=root/'public/reference/native-combat/skill-damage-types.json';graph=json.loads(graphPath.read_text());programs={p['key']:p for p in graph['programs']}
def load(k):
 if k not in cache:
  path=v/(k+'.bin');assert path.exists(),f'Missing file {k}';e=UnityPy.load(str(path));attach_packaged_type_trees(e,trees);cache[k]=next(iter(e.files.values()));sources[k]={'key':k,'sha256':sha(path.read_bytes()),'bytes':path.stat().st_size,'externals':[{'fileId':i+1,'guidHex':x.guid.hex(),'fileKey':hash_bytes(x.guid),'path':x.path}for i,x in enumerate(cache[k].externals)]}
 return cache[k]
def resolve(k,r):return(hash_bytes(load(k).externals[r['m_FileID']-1].guid)if r['m_FileID']else k,int(r['m_PathID']))if r and int(r['m_PathID'])else None
def pp(d):
 if isinstance(d,dict):
  if set(['m_FileID','m_PathID'])<=set(d):yield d
  else:
   for x in d.values():yield from pp(x)
 elif isinstance(d,(tuple,list)):
  for x in d:yield from pp(x)
def safe(d):
 if isinstance(d,float)and not math.isfinite(d):return {'nonfiniteDecodedFloat':str(d),'decodedFloat32Hex':struct.pack('<f',d).hex(),'qualification':'Preserved decoded nonfinite value; source file/offset is authoritative.'}
 if isinstance(d,(bytes,bytearray)):return{'encoding':'base64','bytes':len(d),'sha256':sha(d),'data':base64.b64encode(d).decode()}
 if isinstance(d,dict):return{k:safe(v)for k,v in d.items()}
 if isinstance(d,(list,tuple)):return[safe(x)for x in d]
 return d
# Four exact moving child programs; all selected tracks are enabled kind0, without conditions.
strengthPath=root/'public/reference/native-combat/hou-yi-strengthened-projectiles.json';strength=json.loads(strengthPath.read_bytes());programs.update({x['key']:x for x in strength['programs']})
selected={'08965380daffc8bb':2,'59a836b3ab410f85':3,'5a2a96d9284afacb':3,'5b2e082229e14ced':3};triggers=[]
for k,index in selected.items():
 program=programs[k];assert sha((v/(k+'.bin')).read_bytes())==program['sourceSha256'];track=next(t for t in program['tracks']if t['index']==index);assert track['eventClass']=='AGE::TriggerParticle'and track['enabled']and track['kind']==0 and not track['conditions'];properties={p['name']:p['value']for p in track['events'][0]['properties']};assert properties['targetId']==2 and properties['applyActionSpeedToParticle']is False and properties['resourceName'].lower()=='prefab_skill_effects/hero_skill_effects/169_houyi/houyi_fly_01'
 triggers.append({'programKey':k,'sourceSha256':program['sourceSha256'],'logicalPath':program['logicalPath'],'declaredActionMs':program['declaredDurationMs'],'track':track,'ordinaryDefaultTrackAllowed':True,'conditionsAdmitted':True})
logicalPaths=sorted({q['value'].lower()for x in triggers for e in x['track']['events']for q in e['properties']if q['name']=='resourceName'});prefabs=[];joins=[];objects={};edges=[];missing=[];meshes={};textures={};materials={};shaders={};shaderErrors=[]
def shader(k,o):
 o.reset();c=H.TypeTreeConfig(True,load(k),False);prefix={n.m_Name:H.read_value(n,o.reader,c)for n in o.serialized_type.node.m_Children[:2]};row={'fileKey':k,'pathId':str(o.path_id),'sourceSha256':sources[k]['sha256'],'serializedBase':prefix};shaders[k+':'+str(o.path_id)]=row
 try:
  r=o.reader;platform=r.read_u_int_array();do=r.read_u_int_array();dc=r.read_u_int_array();dd=r.read_u_int_array();db=r.read_bytes(r.read_int());r.align_stream();assert len(platform)==len(do)==len(dc)==len(dd)==1 and platform==(9,)
  dictionary=lz4.block.decompress(db[do[0]:do[0]+dc[0]],uncompressed_size=dd[0]);arr=[]
  for _ in range(3):assert r.read_int()==1;arr.append(r.read_u_int_array())
  patch=r.read_bytes(r.read_int());r.align_stream();tail=r.read_bytes(o.byte_start+o.byte_size-r.Position);segments=[];segmentProof=[]
  for i,(off,cmp,dec)in enumerate(zip(*arr)):
   assert 0<=off<=off+cmp<=len(patch);raw=lz4.block.decompress(patch[off:off+cmp],uncompressed_size=dec,dict=dictionary);assert len(raw)==dec;segments.append(raw);segmentProof.append({'index':i,'compressedOffset':off,'compressedSize':cmp,'decodedSize':dec,'sha256':sha(raw)})
  tb=segments[0];count=struct.unpack_from('<I',tb)[0];assert count<4096 and len(tb)==4+count*12;records=[]
  for i in range(count):
   off,ln,seg=struct.unpack_from('<III',tb,4+i*12);assert 0<=off<=off+ln<=len(segments[seg]);raw=segments[seg][off:off+ln];version,typ=struct.unpack_from('<II',raw);name=f'{k}-blob{i}';(out/(name+'.bin')).write_bytes(raw);rec={'blobIndex':i,'segment':seg,'offset':off,'bytes':ln,'version':version,'type':typ,'sha256':sha(raw),'rawUrl':url+name+'.bin'}
   if typ==4:
    reader=EndianBinaryReader(raw,endian='<');s=ShaderSubProgram(reader);trailer=raw[reader.Position:];code=bytes(s.m_ProgramCode);assert b'#ifdef VERTEX'in code and b'#ifdef FRAGMENT'in code;(out/(name+'.glsl')).write_bytes(code);text=code.decode();rec.update(codeUrl=url+name+'.glsl',codeSha256=sha(code),keywords=s.m_Keywords,localKeywords=s.m_LocalKeywords,programType=int(s.m_ProgramType),trailerHex=trailer.hex(),vertexInputs=[{'type':m[1],'name':m[2]}for m in re.finditer(r'^in\s+(?:highp\s+|mediump\s+|lowp\s+)?(\w+)\s+(\w+);',text.split('#ifdef FRAGMENT')[0],re.M)],uniforms=[{'type':m[1],'name':m[2]}for m in re.finditer(r'^(?:UNITY_LOCATION\(\d+\) )?uniform\s+(?:highp\s+|mediump\s+|lowp\s+)?(\w+)\s+(\w+)(?:\[[^\]]+\])?;',text,re.M)])
   records.append(rec)
  row['programPool']={'dictionarySha256':sha(dictionary),'patchSha256':sha(patch),'segments':segmentProof,'tableSha256':sha(tb),'records':records,'tailHex':tail.hex(),'allRecordsBounded':True}
 except Exception as e:row['programPoolError']=type(e).__name__+':'+str(e);shaderErrors.append({'fileKey':k,'pathId':str(o.path_id),'error':row['programPoolError']})
def texture(k,o,d):
 name=f'{k}-{o.path_id}.png';stream=d.get('m_StreamData');entry={'fileKey':k,'pathId':str(o.path_id),'data':d}
 if stream and stream['path']:
  sk=hash_bytes(('/'+stream['path'].replace('\\','/').lower()).encode());b=(v/(sk+'.bin')).read_bytes();off=int(stream['offset']);n=int(stream['size']);assert 0<=off<off+n<=len(b);from UnityPy.export.Texture2DConverter import parse_image_data
  im=parse_image_data(b[off:off+n],d['m_Width'],d['m_Height'],d['m_TextureFormat'],(2022,3,0,0),13,None,True);entry['stream']={'key':sk,'path':stream['path'],'offset':off,'size':n,'sourceSha256':sha(b),'extentSha256':sha(b[off:off+n])}
 else:im=o.read().image
 im.save(out/name);entry['png']={'url':url+name,'sha256':sha((out/name).read_bytes()),'width':im.width,'height':im.height,'flip':'UnityPy native decode verticalflip; shader sampling and active GPU format remain separate'};textures[k+':'+str(o.path_id)]=entry
for logical in logicalPaths:
 for suffix in ['_hdd','_LOD0','_LOD1','_LOD2','_LOD3','_LOD4']:
  canonical=('Shared/'+logical+suffix).lower();rk=hash_bytes(canonical.encode());b=reg.get(bytes.fromhex(rk));entry={'logicalPath':logical,'suffix':suffix,'canonicalPath':canonical,'full64RegistryKey':rk,'registryValueHex':b.hex()if b else None,'retained':False}
  if b:fk=b[:8].hex();pid=struct.unpack_from('<q',b,8)[0];entry.update(fileKey=fk,pathId=str(pid),retained=(v/(fk+'.bin')).exists())
  joins.append(entry)
  if not entry['retained']:continue
  rootObject=load(fk).objects[pid];assert rootObject.type.name=='GameObject';prefabs.append({'registry':entry,'rootName':rootObject.read_typetree()['m_Name'],'rootIdentity':fk+':'+str(pid)});todo=[(fk,pid)]
  while todo:
   k,pid=todo.pop();identity=k+':'+str(pid)
   if identity in objects or identity in shaders:continue
   try:o=load(k).objects[pid]
   except(FileNotFoundError,KeyError,AssertionError,StopIteration)as e:missing.append({'fileKey':k,'pathId':str(pid),'reason':type(e).__name__});continue
   typ=o.type.name
   if typ=='Shader':shader(k,o);continue
   d=o.read_typetree();objects[identity]={'fileKey':k,'pathId':str(pid),'type':typ,'data':d}
   if typ=='Mesh':
    h=MeshHandler(o.parse_as_object());h.process();name=f'{k}-{pid}.obj';(out/name).write_text(o.read().export());meshes[identity]={'url':url+name,'sha256':sha((out/name).read_bytes()),'vertexCount':h.m_VertexCount,'triangleCount':sum(len(x)for x in h.get_triangles()),'attributes':{'positions':h.m_Vertices,'normals':h.m_Normals,'uv0':h.m_UV0,'colors':h.m_Colors},'coordinatePolicy':'OBJ reflectsX/reverseswinding; attributes remain native UnityPy decode. No skin/morph/material flattening.'}
   if typ=='Texture2D':texture(k,o,d)
   if typ=='Material':materials[identity]={'fileKey':k,'pathId':str(pid),'data':d}
   for pptr in pp(d):
    target=resolve(k,pptr)
    if not target:continue
    tk,tp=target;edges.append({'from':identity,'to':tk+':'+str(tp),'sourcePPtr':pptr});todo.append((tk,tp))
 print('resolved',logical,flush=True)
manifest={'schemaVersion':1,'sourceVersion':'12.1.1.6','authority':'Original retained APK volume0 bytes; exact AGE properties/full64 Shared registry/PPtr dependency edges.','graph':{'url':'/reference/native-combat/skill-damage-types.json','sha256':sha(graphPath.read_bytes())},'strengthenedProgramSource':{'url':'/reference/native-combat/hou-yi-strengthened-projectiles.json','sha256':sha(strengthPath.read_bytes())},'ordinaryContext':{'heroId':169,'localSkin':0,'effectiveKey':16900,'selection':'Explicit source ordinary skin, not observed runtimeLOD or cast'},'triggers':triggers,'prefabs':prefabs,'registryJoins':joins,'objects':objects,'edges':edges,'materials':materials,'textures':textures,'meshes':meshes,'shaders':shaders,'shaderErrors':shaderErrors,'sourceFiles':list(sources.values()),'missing':missing,'limits':['All retained suffix variants exported separately. Current quality/LOD/graphics selection and publisher7 correspondence are not asserted.','All four selected visual tracks are kind0, enabled and unconditional; root child selection, actual hit/stop and active execution remain explicit.','Particle simulation, seeds, emission/lifetime/curves, billboard/stretch/custom stream construction, animation-driven materials, shader keyword/global/per-draw selection and AGE attachment transforms require separate consumers.','Raw source data and GPU programs do not by themselves constitute a faithful projectile renderer. No screenshot-fitting, Game/UI or native calls.','Mesh OBJ reflects X and winding; native attribute arrays and authored transform/PPtr data are retained separately.','Texture PNG decoding preserves provenance but not selected GPU sampler/color-space/internal-format state.','No shader fallback or unsupported program record is silently replaced; shaderErrors and missing dependencies are retained.']}
p=out/'manifest.json';p.write_text(json.dumps(browser_safe(safe(manifest)),indent=2,ensure_ascii=False,allow_nan=False)+'\n');print(json.dumps({'prefabs':len(prefabs),'objects':len(objects),'materials':len(materials),'textures':len(textures),'meshes':len(meshes),'shaders':len(shaders),'shaderErrors':shaderErrors,'missing':len(missing),'manifestSha256':sha(p.read_bytes())}))
