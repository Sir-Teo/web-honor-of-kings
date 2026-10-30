#!/usr/bin/env python3
"""Append-only source effect shader/RGBA recovery; never rewrite sealed jungle assets."""
from pathlib import Path
import sys,json,struct,hashlib
import UnityPy,lz4.block
from UnityPy.helpers import TypeTreeHelper as H
from UnityPy.helpers.MeshHelper import MeshHandler
from UnityPy.streams import EndianBinaryReader
from UnityPy.export.ShaderConverter import ShaderSubProgram
from inventory_unity_volume import enable_volume_variant,load_packaged_type_trees,attach_packaged_type_trees
ROOT=Path(__file__).resolve().parents[2];V=Path('/Users/teodev/Developer/hok-reference/volume-0');sha=lambda b:hashlib.sha256(b).hexdigest();enable_volume_variant();trees=load_packaged_type_trees(V/'7e9a5d098c1ae3fa.bin');cache={};H.read_typetree_boost=None
TARGETS={'7f734b51cd46c2a5':8043390017854118909,'8e81cd1ddceae10b':-6828744275826868191}
def load(k):
 if k not in cache:
  e=UnityPy.load(str(V/(k+'.bin')));attach_packaged_type_trees(e,trees);cache[k]=next(iter(e.files.values()))
 return cache[k]
def shader(k,pid):
 f=load(k);o=f.objects[pid];o.reset();cfg=H.TypeTreeConfig(True,f,False);form={n.m_Name:H.read_value(n,o.reader,cfg)for n in o.serialized_type.node.m_Children[:2]}['m_ParsedForm'];r=o.reader;platforms=r.read_u_int_array();off=r.read_u_int_array();cs=r.read_u_int_array();ds=r.read_u_int_array();blob=r.read_bytes(r.read_int());r.align_stream();assert platforms==(9,)
 dictionary=lz4.block.decompress(blob[off[0]:off[0]+cs[0]],uncompressed_size=ds[0]);arrays=[]
 for _ in range(3):assert r.read_int()==1;arrays.append(r.read_u_int_array())
 blob=r.read_bytes(r.read_int());segments=[lz4.block.decompress(blob[x:x+y],uncompressed_size=z,dict=dictionary)for x,y,z in zip(*arrays)];table=segments[0];records=[]
 for i in range(struct.unpack_from('<I',table)[0]):
  offset,length,segment=struct.unpack_from('<3I',table,4+i*12);raw=segments[segment][offset:offset+length];assert len(raw)==length
  if struct.unpack_from('<II',raw)[1]==4:
   sub=ShaderSubProgram(EndianBinaryReader(raw,endian='<'));code=bytes(sub.m_ProgramCode).decode();records.append(dict(blobIndex=i,keywords=sub.m_Keywords,localKeywords=sub.m_LocalKeywords,code=code,sha256=sha(code.encode())))
 return dict(source=dict(fileKey=k,pathId=str(pid),sha256=sha((V/(k+'.bin')).read_bytes())),name=form['m_Name'],properties=form['m_PropInfo'],records=records,passes=[dict(name=p['m_Name'],state=p['m_State'],tags=p['m_Tags'],vertex=p['progVertex']['m_PlayerSubPrograms'],fragment=p['progFragment']['m_PlayerSubPrograms'])for s in form['m_SubShaders']for p in s['m_Passes']])
shaders={k:shader(k,pid)for k,pid in TARGETS.items()};renderers={};materials={};sourceFiles={}
for mp in sorted((ROOT/'public/assets/native/jungle/models').glob('*/manifest.json')):
 scene=json.loads(mp.read_bytes())
 for mid,m in scene['materials'].items():
  k=m['shaderSource']['source']['fileKey']
  if k in shaders:
   assert int(m['shaderSource']['source']['pathId'])==TARGETS[k];materials[mid]=dict(shaderKey=k,source=m['source'],keywords=m['validKeywords'],disabledPasses=m['disabledShaderPasses'],floats=m['floats'],colors=m['colors'],textureSlots=[x['slot']for x in m['textures']]);sourceFiles[m['source']['fileKey']]=m['source']['sha256']
 for o in scene['objects']:
  if not any(m in materials for m in o['materials']):continue
  assert o['rig'],'Only exact skinned effect index layout admitted';k=o['source']['meshFileKey'];f=load(k);obj=f.objects[int(o['source']['meshPathId'])];mesh=MeshHandler(obj.parse_as_object());mesh.process();rgba=mesh.m_Colors;assert rgba is not None and len(rgba)==o['vertex_count'];rig=json.loads((mp.parent/o['rig']).read_bytes());assert len(rig['positions'])==len(rgba)*3
  # Mesh export/rig keep original per-vertex order; verify the reflected source positions.
  for i,p in enumerate(mesh.m_Vertices):
   assert max(abs(rig['positions'][i*3+j]-p[j]*(-1 if j==0 else 1))for j in range(3))<1e-5
  renderers[o['id']]=dict(meshSource=o['source'],rigSha256=sha((mp.parent/o['rig']).read_bytes()),vertexCount=len(rgba),rgba=[v for c in rgba for v in c]);sourceFiles[k]=sha((V/(k+'.bin')).read_bytes())
proof=dict(schemaVersion=1,sourceVersion='12.1.1.6',sealedAssetProof=dict(url='/reference/native-entities/jungle-assets.json',sha256=sha((ROOT/'public/reference/native-entities/jungle-assets.json').read_bytes())),shaders=shaders,materials=materials,renderers=renderers,sourceFiles=sourceFiles,admission=dict(nativeRuntimeDraw=False,selectedBrowserShaderPass=0,materialKeywordVariant=True,vertexRgbaExact=True),conditions=['Browser uses retained material keyword set and shader pass0; native global keyword/pass arbitration is not observed.','Browser _Time.x=seconds/20, VisualClarity from serialized material, ColorMatrix[3].w=0 disables optional color transfer, SpecializedTAAMode0, no fog keyword.','Native mediump precision, active propertyblocks/global overrides/exposure, zclip trigger offset and renderer queue cross-family order remain qualified.','Existing sealed assets/proof are unchanged. Source vertexRGBA restores authored transparent borders; no piece removed.'])
proof['implementation']=[dict(path=p,sha256=sha((ROOT/p).read_bytes()))for p in ['src/native-jungle.ts','src/native-jungle-effects.ts','tools/extraction/build_native_jungle_effect_materials.py']]
proof['audit']={'priorLoaderDefect':'Generic main-texture path ignored vertexRGBA, TintColor and MainTex1/MainTex2, rendering opaque white effect panels.','sealedAssetsUnchanged':True,'variantQualification':'Serialized pass program arrays are empty in these source prefixes. Decoded program keywords identify the selected conditional source fragment; native draw/program dispatch is not asserted. Additive blob10 carries DUMMY+TINTCOLOR_ON; Scroll blob2 carries DUMMY. Browser excludes global cutoff/linear/FOW variants and motion pass.'}
out=ROOT/'public/reference/native-entities/jungle-effect-materials.json';out.write_text(json.dumps(proof,separators=(',',':'))+'\n');(ROOT/'src/native-jungle-effect-profile.ts').write_text('// Generated append-only effect shader and original vertexRGBA source sidecar.\nexport const NATIVE_JUNGLE_EFFECT_SOURCE = '+json.dumps(dict(url='/reference/native-entities/jungle-effect-materials.json',sha256=sha(out.read_bytes())))+' as const;\nexport const NATIVE_JUNGLE_EFFECT_PROFILE = '+json.dumps(dict(shaders=shaders,materials=materials,renderers=renderers),separators=(',',':'))+' as const;\n');print(sha(out.read_bytes()),'materials',len(materials),'renderers',len(renderers))
