#!/usr/bin/env python3
"""Exact retained kill-notify form, referenced clips and bounded neutral UI art.

Layout and clip presence do not establish the active notification type/variant.
"""
import hashlib,json,re,struct
from pathlib import Path
import UnityPy
from PIL import Image
from qtsk_db import Database
from export_native_heroes import guid_key,browser_safe
from export_native_animations import decode_legacy
from inventory_unity_volume import enable_volume_variant,load_packaged_type_trees,attach_packaged_type_trees
from native_ui_nine_slice import patches
from native_ui_vertex_effects import build,raster
import export_native_hud_layout as ui

root=Path(__file__).resolve().parents[2]
ref=Path('/Users/teodev/Developer/hok-reference');v=ref/'volume-0';rec=ref/'recovered'
dest=root/'public/reference/native-kill-notify';art=root/'public/assets/native/kill-notify'
def sha(p):return hashlib.sha256(p.read_bytes()).hexdigest()
b=(rec/'global-metadata-o0.dat').read_bytes();lo,_=struct.unpack_from('<II',b,8);po,_=struct.unpack_from('<II',b,16)
length,start=struct.unpack_from('<II',b,lo+53292*8);logical=b[po+start:po+start+length].decode()
assert logical=='UGUI/SystemRes/012_Battle/Part/Form_Battle_Part_KillNotify.prefab'
canonical='HOK/Common/'+logical.removesuffix('.prefab');key=guid_key(canonical.lower().encode());registry=v/'d9a717596b9b9855.bin'
matches=[bytes(r.value)for r in Database(registry).records()if r.key.hex()==key];assert len(matches)==1
value=matches[0];filekey=value[:8].hex();rootgo=struct.unpack('<q',value[8:])[0];assert filekey=='f81463b9aa4bc24d'
ui.FORMS={filekey:None};ui.PROFILES={};ui.export(v,rec/'global-metadata-o0.dat',dest,art,ref/'volume-0-current',all_widgets=True)
j=json.loads((dest/'layout.json').read_text());nodes={n['path']:n for n in j['nodes']}
enable_volume_variant();trees=load_packaged_type_trees(v/'7e9a5d098c1ae3fa.bin');cache={}
def load(k):
 if k not in cache:
  env=UnityPy.load(str(v/(k+'.bin')));attach_packaged_type_trees(env,trees);cache[k]=next(iter(env.files.values()))
 return cache[k]
source=load(filekey);animations=[]
for obj in source.objects.values():
 if obj.type.name!='Animation':continue
 d=obj.read_typetree();go=source.objects[int(d['m_GameObject']['m_PathID'])].read_typetree();clips=[]
 for ptr in d['m_Animations']:
  k=guid_key(source.externals[ptr['m_FileID']-1].guid)if ptr['m_FileID']else filekey
  o=load(k).objects[int(ptr['m_PathID'])];raw=o.read_typetree();record={'source':{'fileKey':k,'pathId':str(o.path_id),'sha256':sha(v/(k+'.bin'))},'name':raw['m_Name']}
  try:record['decoded']=decode_legacy(raw)
  except ValueError as error:record['unresolved']=str(error)
  clips.append(record)
 animations.append({'sourcePathId':str(obj.path_id),'gameObjectPathId':str(d['m_GameObject']['m_PathID']),'gameObjectName':go['m_Name'],'enabled':d['m_Enabled'],'playAutomatically':d['m_PlayAutomatically'],'wrapMode':d['m_WrapMode'],'clips':clips})
(dest/'animations.json').write_text(json.dumps(browser_safe({'schemaVersion':1,'sourceForm':filekey,'animations':animations,'limits':['Exact packaged clip bindings and source sampling, not active match playback. Notification-to-clip selection and animation speed depend on native config/runtime variant.']}),indent=2)+'\n')
# Only bounded authored background/head-frame art. Dynamic heads/text are separate.
selected={'KillNotify_Bg','KillNotify_Bg_Blue','KillNotify_Bg_Red','KillerHead_Frame','VictimHead_Frame','Img_MaskBg','KillNotify_Bg2','Red_Trail'};images=[];unresolved=[]
for n in j['nodes']:
 if n['name']not in selected:continue
 c=next((c for c in n['components']if c['script']=='CUIImage'),None)
 if not c:continue
 d=c['data'];candidates=d.get('imageBinding',{}).get('candidates',[])
 if len(candidates)!=1:unresolved.append({'path':n['path'],'reason':'Sprite candidate count','count':len(candidates)});continue
 candidate=candidates[0];sp=candidate['sprite'];sprite=load(sp['fileKey']).objects[int(sp['pathId'])].read_typetree();rd=sprite['m_RD'];local=n['referenceBounds'].get('unscaledLocalSize')
 fullFilledQuad=d['m_Type']==3 and d['m_FillAmount']==1.0 and d['m_FillMethod']in[0,1]
 if not local or d['m_UseSpriteMesh']or(d['m_Type']not in[0,1]and not fullFilledQuad):unresolved.append({'path':n['path'],'reason':'Unsupported image geometry'});continue
 texture=root/'public'/candidate['texture'].lstrip('/');atlas=Image.open(texture).convert('RGBA');size=(262 if n['name']in['Img_MaskBg','KillNotify_Bg2']else round(local['x']),round(local['y']));ppu=sprite['m_PixelsToUnits']/j['forms'][0]['canvasScaler']['data']['m_ReferencePixelsPerUnit']*d['m_PixelsPerUnitMultiplier']
 quads,desc=patches({'rect':sprite['m_Rect'],'border':sprite['m_Border'],'textureRect':rd['textureRect'],'textureRectOffset':rd['textureRectOffset']},size,ppu,0 if fullFilledQuad else d['m_Type'],bool(d['m_FillCenter']),bool(d['m_PreserveAspect']),tuple(n['rect']['m_Pivot'][a]for a in['x','y']),tuple(local[a]for a in['x','y']))
 effects=[x for x in n['components']if x['script']in['GradientColor','CUIMirror']];mesh=build(quads,size,d['m_Color'],effects,desc['adjustedBorderLeftBottomRightTop'],0 if fullFilledQuad or desc.get('fallback')=='Simple'else d['m_Type']);filename='canonical-'+n['name']+'.png';raster(atlas,size,mesh).save(art/filename)
 images.append({'path':n['path'],'png':'/assets/native/kill-notify/'+filename,'sha256':sha(art/filename),'dimensions':size,'source':sp,'sourceImage':c['source'],'sourceSpriteSha256':sha(v/(sp['fileKey']+'.bin')),'atlas':candidate['texture'],'atlasSha256':sha(texture),'rect':n['rect'],'referenceBounds':n['referenceBounds'],'activeChain':n['activeChain'],'color':d['m_Color'],'material':d['m_Material'],'effectsInComponentOrder':effects,'geometry':desc,'quads':quads,'sourceImageType':d['m_Type'],'fullFilledQuad':fullFilledQuad,'fillAmount':d.get('m_FillAmount'),'fillMethod':d.get('m_FillMethod'),'includesCanvasGroupAlpha':False,'includesMaterialShader':False})
(art/'manifest.json').write_text(json.dumps(browser_safe({'schemaVersion':1,'sourceLayoutSha256':sha(dest/'layout.json'),'images':images,'unresolved':unresolved,'limits':['Authored canonical Image geometry/tint/selected mesh effects only. Parent CanvasGroup, runtime animation, background selection and material shader remain separate. No arbitrary atlas crop.']}),indent=2)+'\n')
selection={'schemaVersion':1,'logicalPath':logical,'metadataLiteralIndex':53292,'metadataSha256':sha(rec/'global-metadata-o0.dat'),'canonicalRegistryPath':canonical,'registryKey':key,'registryValueHex':value.hex(),'registrySha256':sha(registry),'source':{'fileKey':filekey,'rootGameObjectPathId':str(rootgo),'sha256':sha(v/(filekey+'.bin'))},'sourceLayoutSha256':sha(dest/'layout.json'),'animationsSha256':sha(dest/'animations.json'),'artManifestSha256':sha(art/'manifest.json'),'limits':['Normal form identity is exact; active mode/hotfix and hero-exclusive alternate form selection remain qualified.','Source root initialized reference geometry is a canonical derivation; runtime notification offset/preset/animation may alter it.']}
(dest/'form-selection.json').write_text(json.dumps(selection,indent=2)+'\n');print({'root':selection['source'],'animations':sum(len(x['clips'])for x in animations),'images':len(images),'unresolved':unresolved})
