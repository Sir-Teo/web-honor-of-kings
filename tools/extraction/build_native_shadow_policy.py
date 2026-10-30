#!/usr/bin/env python3
"""Compact source policy for exact retained Alpha_Multiply ordinary defaults."""
import argparse,hashlib,json,struct
from pathlib import Path
from functools import lru_cache
import UnityPy
from inventory_unity_volume import enable_volume_variant,load_packaged_type_trees,attach_packaged_type_trees
p=argparse.ArgumentParser();p.add_argument('--reference',type=Path,required=True);a=p.parse_args();sha=lambda b:hashlib.sha256(b).hexdigest();ref=a.reference
proofPath=Path('public/reference/native-roster/vertex-color-defaults.json');pb=proofPath.read_bytes();proof=json.loads(pb);idxpath=Path('public/assets/native/full-roster/index.json');ib=idxpath.read_bytes();idx=json.loads(ib);sp=Path('public/assets/native/full-roster/shaders/manifest.json');sb=sp.read_bytes();shader=json.loads(sb)['shaders'][0];assert shader['file_key']=='90c06b5002568f3e';program=shader['programs'][0];glslpath=sp.parent/program['file'];glsl=glslpath.read_bytes();assert sha(glsl)==program['text_sha256']
b=(ref/'recovered/global-metadata-o0.dat').read_bytes();so,sl=struct.unpack_from('<II',b,24);to,tl=struct.unpack_from('<II',b,160);fo,fl=struct.unpack_from('<II',b,96);fd,fs=struct.unpack_from('<II',b,64);do,ds=struct.unpack_from('<II',b,72)
def st(i):p=so+i;return b[p:b.index(0,p)].decode()
def uint(p):
 n=b[p];p+=1
 if n<128:return n,p
 if n<192:return((n&63)<<8)|b[p],p+1
 if n<224:return((n&31)<<24)|(b[p]<<16)|(b[p+1]<<8)|b[p+2],p+3
 if n==240:return struct.unpack_from('<I',b,p)[0],p+4
 if n==254:return 0xfffffffe,p
 if n==255:return 0xffffffff,p
 raise ValueError(n)
defaults={fi:di for fi,ti,di in(struct.unpack_from('<iii',b,p)for p in range(fd,fd+fs,12))if di>=0};enums={}
for i in range(tl//88):
 row=struct.unpack_from('<8I8i8H2I',b,to+i*88);name=st(row[0]);ns=st(row[1])
 if name not in['FilterMode','TextureWrapMode','ColorWriteMask','BlendMode','BlendOp','CullMode','CompareFunction']or not ns.startswith('UnityEngine'):continue
 fields=[]
 for fi in range(row[8],row[8]+row[18]):
  if fi not in defaults:continue
  ni,ti,tok=struct.unpack_from('<IiI',b,fo+fi*12);p=do+defaults[fi];n,end=uint(p);fields.append({'name':st(ni),'value':-(n>>1)-1 if n&1 else n>>1,'metadataOffset':p,'encodedHex':b[p:end].hex()})
 enums[name]={'namespace':ns,'typeDefinitionIndex':i,'fields':fields}
def enum(name,value):return next(f['name']for f in enums[name]['fields']if f['value']==value)
assert enum('TextureWrapMode',0)=='Repeat'and enum('FilterMode',1)=='Bilinear'and enum('BlendMode',0)=='Zero'and enum('BlendMode',3)=='SrcColor'
enable_volume_variant();v=a.reference/'volume-0';trees=load_packaged_type_trees(v/'7e9a5d098c1ae3fa.bin')
@lru_cache(maxsize=32)
def load(k):
 e=UnityPy.load(str(v/(k+'.bin')));attach_packaged_type_trees(e,trees);return next(iter(e.files.values()))
rows=[];passes=[]
for entry in idx['models']:
 model=json.loads(Path('public'+entry['url']).read_text())
 for renderer in model['renderers']:
  if renderer['kind']!='static':continue
  assert renderer['colors']is None;material=renderer['materials'][0];s=material['shader'];assert s['source']['fileKey']==shader['file_key']and len(s['subshaders'])==1 and len(s['subshaders'][0]['passes'])==1;pas=s['subshaders'][0]['passes'][0];state=pas['state'];passes.append(state);tex=next(t for t in material['textures']if t['slot']=='_MainTex');ground=next(v for n,v in material['savedProperties']['m_Floats']if n=='_GroundLevel');assert tex['sampler']['m_WrapU']==tex['sampler']['m_WrapV']==0 and tex['sampler']['m_FilterMode']==1
  ts=tex['source'];td=load(ts['fileKey']).objects[int(ts['pathId'])].read_typetree();mipFields={k:td[k]for k in['m_MipCount','m_MipsStripped','m_StreamingMipmaps','m_IgnoreMipmapLimit']}
  rows.append({'textureMipFields':mipFields,'heroId':model['nativeHeroId'],'rendererId':renderer['id'],'sourceRenderer':renderer['sourceRenderer'],'sourceMesh':renderer['sourceMesh'],'materialSource':material['source'],'meshNode':renderer['meshNode'],'groundLevel':ground,'mainTexture':tex,'vertexColorSourceAbsent':True,'ordinaryMissingColor':[1,1,1,1]})
assert len(rows)==17 and all(p==passes[0]for p in passes);state=passes[0];assert state['rtBlend0']['colMask']['val']==14 and state['zWrite']['val']==0
lp=Path('public/reference/native-lighting/config.json');lb=lp.read_bytes();lighting=json.loads(lb)
out={'schemaVersion':1,'apkVersion':'12.1.1.6','scope':'Source Alpha_Multiply pass and ordinary missing-color defaults for17 retained static renderer instances; not live native draw parity.','engineColorDefault':{'value':[1,1,1,1],'semanticIndex':3,'defaultByteOffset':4,'engineSha256':proof['engine']['sha256'],'proofUrl':'/reference/native-roster/vertex-color-defaults.json','proofSha256':sha(pb),'sourceRanges':[{k:r[k]for k in['startRva','endExclusiveRva','sha256']}for r in proof['sourceCodeRanges']],'missingChannelBuilder':'0xe152e0','shaderNameChannelTable':'0x1c3c0c8','constantAttributeBinder':'0x121c598','getDefaultBufferVirtualSlot':'0x380','glesFunctionSlot':'0x628','qualification':proof['conclusion']['scope']},'shader':{'name':shader['shader_name'],'source':{k:shader[k]for k in['file_key','path_id','source_sha256']},'program':program,'programUrl':'/assets/native/full-roster/shaders/'+program['file'],'shaderManifestSha256':sha(sb),'singleSerializedSubshaderAndPass':True,'state':state},'formula':{'vertex':'world = ObjectToWorld * localPosition; projectedWorld = (world.x, GroundLevel, world.z, world.w); clip = MatrixVP * projectedWorld. h = min(abs(world.y-GroundLevel)*0.25,1); varying.rgb=(1+h)*vertexColor.rgb; varying.w=0.600000024*h; uv = sourceUV*MainTex_ST.xy+MainTex_ST.zw.','fragment':'sample=texture(MainTex,uv); out.rgb=clamp(max(varying.www,varying.rgb)*sample.rgb,0,1); out.a=sample.a.','ordinaryWhiteReduction':'For proved default white and0<=h<=1, max(0.600000024*h,1+h)=1+h. Full formula retained; no alpha-derived tint is substituted.','blend':'SourceRGB*Zero + DestRGB*SourceRGB, Add. ColorWriteMask14 writes RGB and preserves destination alpha.','groundLevelSource':'Per-material raw float retained perrenderer, default shader property0.10000000149011612.'},'renderStateNames':{'srcBlend':enum('BlendMode',0),'destBlend':enum('BlendMode',3),'blendOp':enum('BlendOp',0),'zTest':enum('CompareFunction',int(state['zTest']['val'])),'cull':enum('CullMode',int(state['culling']['val']))},'samplerPolicy':{'filterRaw':1,'filter':enum('FilterMode',1),'wrapURaw':0,'wrapVRaw':0,'wrapU':enum('TextureWrapMode',0),'wrapV':enum('TextureWrapMode',0),'qualification':'Serialized filter/wrap/aniso/mip bias retained. Runtime streaming/mipmap/backend sampler modifications remain independent.'},'metadataEnums':enums,'metadataSha256':sha(b),'nativeColorSpace':{'proofUrl':'/reference/native-lighting/config.json','proofSha256':sha(lb),'playerSettings':lighting['playerSettings'],'limits':['Project Gamma0 and texture internalColorSpace1=sRGB are distinct source facts. Automatic Three sRGB decoding/output conversion is not selected by this policy; retain explicit source-shader/engine qualification.']},'rosterIndexSha256':sha(ib),'renderers':rows,'limits':proof['limits']+['No primary-pass inference is needed for the retained one-subshader/one-pass static shader, but active platform/keyword variant selection is still not observed.','Engine missing COLOR0 proof does not establish complete gamma/texture sampling/output parity.','No App/renderer/shader implementation changed in this source-policy task.']};dest=Path('public/reference/native-roster/shadow-policy.json');dest.write_text(json.dumps(out,indent=2,ensure_ascii=False)+'\n');print(json.dumps({'renderers':len(rows),'sampler':out['samplerPolicy'],'proofSha256':sha(dest.read_bytes())}))
