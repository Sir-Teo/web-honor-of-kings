#!/usr/bin/env python3
"""Decode original Additive programs and bind two exact LOD4 S3 beam materials."""
import argparse,json,struct,hashlib,re
from pathlib import Path
import UnityPy,lz4.block
from UnityPy.helpers import TypeTreeHelper as H
from UnityPy.streams import EndianBinaryReader
from UnityPy.export.ShaderConverter import ShaderSubProgram
from inventory_unity_volume import enable_volume_variant,load_packaged_type_trees,attach_packaged_type_trees
from export_native_heroes import browser_safe
p=argparse.ArgumentParser();p.add_argument('--reference',type=Path,default=Path('/Users/teodev/Developer/hok-reference'));a=p.parse_args();root=Path(__file__).resolve().parents[2];v=a.reference/'volume-0';out=root/'public/assets/native/effects/angela-s3/programs';out.mkdir(parents=True,exist_ok=True);sha=lambda b:hashlib.sha256(b).hexdigest();manifestPath=root/'public/assets/native/effects/angela-s3/manifest.json';manifest=json.loads(manifestPath.read_text());key='7f734b51cd46c2a5';pid=8043390017854118909;enable_volume_variant();trees=load_packaged_type_trees(v/'7e9a5d098c1ae3fa.bin');env=UnityPy.load(str(v/(key+'.bin')));attach_packaged_type_trees(env,trees);f=next(iter(env.files.values()));o=f.objects[pid];o.reset();H.read_typetree_boost=None;config=H.TypeTreeConfig(True,f,False);prefix={n.m_Name:H.read_value(n,o.reader,config)for n in o.serialized_type.node.m_Children[:2]};form=prefix['m_ParsedForm'];r=o.reader;platforms=r.read_u_int_array();offsets=r.read_u_int_array();compressed=r.read_u_int_array();decoded=r.read_u_int_array();dictionaryCarrier=r.read_bytes(r.read_int());r.align_stream();assert platforms==(9,)and len(offsets)==len(compressed)==len(decoded)==1;dictionary=lz4.block.decompress(dictionaryCarrier[offsets[0]:offsets[0]+compressed[0]],uncompressed_size=decoded[0]);arrays=[]
for _ in range(3):assert r.read_int()==1;arrays.append(r.read_u_int_array())
carrier=r.read_bytes(r.read_int());r.align_stream();tail=r.read_bytes(o.byte_start+o.byte_size-r.Position);assert len(tail)==32
segments=[];segmentProof=[]
for i,(off,packed,size)in enumerate(zip(*arrays)):
 assert 0<=off<=off+packed<=len(carrier);z=lz4.block.decompress(carrier[off:off+packed],uncompressed_size=size,dict=dictionary);assert len(z)==size;segments.append(z);segmentProof.append({'segment':i,'offset':off,'compressedBytes':packed,'decodedBytes':size,'compressedSha256':sha(carrier[off:off+packed]),'decodedSha256':sha(z)})
table=segments[0];count=struct.unpack_from('<I',table)[0];assert len(table)==4+12*count;records=[]
for index in range(count):
 off,n,segment=struct.unpack_from('<III',table,4+12*index);assert 0<=off<=off+n<=len(segments[segment]);z=segments[segment][off:off+n];version,typ=struct.unpack_from('<II',z);row={'blobIndex':index,'segment':segment,'offset':off,'bytes':n,'sha256':sha(z),'version':version,'recordType':typ}
 if typ==4:
  reader=EndianBinaryReader(z,endian='<');program=ShaderSubProgram(reader);trailer=z[reader.Position:];assert len(trailer)==8;code=bytes(program.m_ProgramCode);name=f'{key}-9-blob{index}.glsl';(out/name).write_bytes(code);row.update(keywords=program.m_Keywords,localKeywords=program.m_LocalKeywords,programType=int(program.m_ProgramType),trailerRaw=trailer.hex(),codeUrl='/assets/native/effects/angela-s3/programs/'+name,codeSha256=sha(code))
 else:assert typ==2;row['qualification']='Parameter reflection carrier, not GLSL code.'
 records.append(row)
passes=[]
for si,sub in enumerate(form['m_SubShaders']):
 for pi,pas in enumerate(sub['m_Passes']):
  refs=[]
  for stage in ['progVertex','progFragment']:
   prog=pas[stage]
   for tier,items in enumerate(prog['m_PlayerSubPrograms']):
    for i,item in enumerate(items):
     rec=records[item['m_BlobIndex']];assert rec['recordType']==4;assert sorted(rec['keywords'])==sorted(form['m_KeywordNames'][k]for k in item['m_KeywordIndices']);param=prog['m_ParameterBlobIndices'][tier][i];assert records[param]['recordType']==2;refs.append({'stage':stage,'playerGroup':tier,'blobIndex':rec['blobIndex'],'parameterBlobIndex':param,'keywords':rec['keywords'],'codeUrl':rec['codeUrl'],'codeSha256':rec['codeSha256']})
  passes.append({'subshaderIndex':si,'passIndex':pi,'lod':sub['m_LOD'],'tags':sub['m_Tags'],'state':pas['m_State'],'programs':refs})
profiles={}
for name,identity,textureId,blobIndex,keywords in [
 ('glow','d2da702900db7d67:-1497869522401208439','29e86b71dbdce964:-8012042292235441626',8,['_DUMMY']),
 ('beam','dbd6edf1a9cfb0be:-206563539225485539','5bf9b07e29214abe:8325794447349736740',10,['_DUMMY','_TINTCOLOR_ON'])]:
 mat=manifest['materials'][identity];saved=mat['data']['m_SavedProperties'];texture=manifest['textures'][textureId]
 assert mat['data']['m_ValidKeywords']==(['_TINTCOLOR_ON']if name=='beam'else [])
 selected=next(x for x in passes[0]['programs']if x['blobIndex']==blobIndex)
 assert selected['keywords']==keywords
 assert any(e['from']==identity and e['to']==textureId for e in manifest['edges'])
 assert any(e['from']==identity and e['to']==key+':'+str(pid)for e in manifest['edges'])
 uniforms={**dict(saved['m_Floats']),**{k:[v[c]for c in 'rgba']for k,v in saved['m_Colors']}}
 env=next(v for k,v in saved['m_TexEnvs']if k=='_MainTex');uniforms['_MainTex_ST']=[env['m_Scale']['x'],env['m_Scale']['y'],env['m_Offset']['x'],env['m_Offset']['y']]
 renderers=[]
 for o in manifest['objects'].values():
  if o['fileKey']!='3b588b958961f619'or o['type']!='ParticleSystemRenderer':continue
  if not any(e['from']==o['fileKey']+':'+o['pathId']and e['to']==identity for e in manifest['edges']):continue
  go=manifest['objects'][o['fileKey']+':'+o['data']['m_GameObject']['m_PathID']]
  renderers.append({'fileKey':o['fileKey'],'pathId':o['pathId'],'gameObjectPathId':go['pathId'],'name':go['data']['m_Name'],'renderModeRaw':o['data']['m_RenderMode']})
 assert len(renderers)==(1 if name=='beam'else 2)
 rt=passes[0]['state']['rtBlend0'];assert [rt[k]['val']for k in ['srcBlend','destBlend','srcBlendAlpha','destBlendAlpha','colMask']]==[5,1,5,1,14]
 profiles[name]={'variant':{'subshaderIndex':0,'passIndex':0,'blobIndex':blobIndex,'parameterBlobIndex':selected['parameterBlobIndex'],'keywords':keywords,'excludedGlobalKeywords':['_CUTOFF_ON','_SGAME_VFX_LINEAR_COLOR_SPACE'],'programUrl':selected['codeUrl'],'programSha256':selected['codeSha256']},'materialSource':{'identity':identity,'fileKey':mat['fileKey'],'pathId':mat['pathId'],'name':mat['data']['m_Name']},'renderers':renderers,'texture':{**texture['png'],'identity':textureId,'sampler':texture['data']['m_TextureSettings'],'mipCount':texture['data']['m_MipCount'],'sourceColorSpaceRaw':texture['data']['m_ColorSpace'],'colorContract':'Caller explicitly supplies encoded source RGB; actual native texture backend observation remains separate'},'savedUniforms':uniforms,'renderState':{'sourceRenderQueue':3000,'blendRGB':[5,1],'blendAlpha':[5,1],'blendOp':0,'cull':uniforms['_CullMode'],'zWrite':0,'zTest':uniforms['_ZTestMode'],'colorMask':14,'stencil':{'comparison':8,'reference':0,'readMask':255,'writeMask':255,'operations':[0,0,0]}},'requiredCallerGlobals':['_Time','_UVTime'],'vertexInputs':{'position':'prepared local xyz itemSize3','nativeParticleUV':'native TEXCOORD0 xyzw itemSize4','nativeParticleColor':'native COLOR0 RGBA itemSize4; caller supplies exact or explicit probe data'},'scope':'Explicit original LOD4 beam material variant only; actual LOD/global keywords/particle or mesh streams/time/attachment remain separate.'}
proof={'schemaVersion':1,'sourceVersion':'12.1.1.6','authority':'Original shader segmented program/parameter/keyword tables + exact LOD4 renderer/material/texture PPtrs','manifest':{'url':'/assets/native/effects/angela-s3/manifest.json','sha256':sha(manifestPath.read_bytes())},'shaderSource':{'key':key,'pathId':str(pid),'sha256':sha((v/(key+'.bin')).read_bytes()),'name':form['m_Name']},'segmentation':{'dictionarySha256':sha(dictionary),'segments':segmentProof,'tableSha256':sha(table),'recordCount':count,'tailHex':tail.hex()},'records':records,'passes':passes,'selected':profiles,'presentationContract':{'sourceColorMask':14,'supportedTarget':'Opaque default framebuffer only, actual WebGL ALPHA_BITS=0, renderer renderTarget=null. ContextAttributes.alpha=false alone is insufficient.','reason':'Three material colorWrite cannot directly express RGB-only. When target stores no alpha, full-channel writes affect the same storedRGB channels while preserving exact sourceRGB/alpha blend factors.','rejectedTarget':'RGBA or offscreen target, or default framebuffer reporting nonzeroALPHA_BITS. Requires a separate explicit RGBwrite-mask implementation.'},'limits':['Materialkeywordsbind noTint/Tint; selectedglobal noCutoff/noLinear branch is explicit, not observed active native GPU variant.','LOD4 attack prefab only; buff/hurt prefabs and LOD3 multi-texture materials excluded.','No source particle/mesh generation, emission, transforms, attach/lifetime/time-unit or liveLOD equivalence claimed.','_UVTime is consumed but not saved in either material; both vectors remain caller-supplied.','TexturePNG/sampler/sourceColorSpace retained; encodedRGB input is explicit and not an active native texturebinding observation.']}
proofPath=root/'public/reference/native-projectiles/angela-s3-material.json';proofPath.write_text(json.dumps(browser_safe(proof),indent=2)+'\n')
for p in profiles.values():p['proof']={'url':'/reference/native-projectiles/angela-s3-material.json','sha256':sha(proofPath.read_bytes())}
(root/'src/native-angela-s3-material-profile.ts').write_text('// Generated by tools/extraction/build_angela_s3_material_profile.py.\nexport const NATIVE_ANGELA_S3_MATERIAL_PROFILES = '+json.dumps(profiles,indent=2)+' as const;\n')
print(json.dumps({'profiles':list(profiles),'shaderRecords':count,'proof':str(proofPath)}))
