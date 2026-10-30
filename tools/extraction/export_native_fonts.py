#!/usr/bin/env python3
"""Recover embedded Font data and exact native UI/TMP font associations.

This does not substitute a similarly named TTF for a missing TMP source font.
Font binaries, static glyph/atlas assets, and UI references remain distinct.
"""
import argparse,collections,gc,hashlib,json,re,shutil,sqlite3,struct,subprocess
from pathlib import Path
import UnityPy
from UnityPy.export.Texture2DConverter import parse_image_data
from inventory_unity_volume import enable_volume_variant,load_packaged_type_trees,attach_packaged_type_trees
from export_native_heroes import hash_bytes,guid_key,browser_safe
BATTLE=['e3b66349d1c7aa1b','8c186b2a5e784990','148ebd4a86362259','f7de9fab455a8dc4']
BUILTIN='unity-default-resources'
def sha(p):return hashlib.sha256(p.read_bytes()).hexdigest()
def run(cmd):
 p=subprocess.run(cmd,capture_output=True,text=True,timeout=60);return{'command':cmd,'returncode':p.returncode,'stdout':p.stdout.strip(),'stderr':p.stderr.strip()[:2000]}
def export(volume,portrait_associations,output,builtin_resources=None):
 builtin_asset=None
 if builtin_resources:
  builtin_env=UnityPy.load(str(builtin_resources));builtin_asset=next(iter(builtin_env.files.values()))
  if builtin_asset.objects[10102].type.name!='Font':raise ValueError('Expected builtin Font object10102')
 enable_volume_variant();trees=load_packaged_type_trees(volume/'7e9a5d098c1ae3fa.bin');db=sqlite3.connect(volume/'catalog.sqlite');cache={};data_cache={};filehash={};output.mkdir(parents=True,exist_ok=True);fonts={};fontsets=[];labels=[];errors=[];textures={}
 def load(key):
  if key==BUILTIN:
   if builtin_asset is None:raise ValueError('Explicit builtin resources were not supplied')
   return builtin_asset
  if key not in cache:
   env=UnityPy.load(str(volume/(key+'.bin')));attach_packaged_type_trees(env,trees);cache[key]=next(iter(env.files.values()))
  return cache[key]
 def decode(key,obj):
  ident=(key,obj.path_id)
  if ident not in data_cache:data_cache[ident]=obj.read_typetree()
  return data_cache[ident]
 def src(key,obj):
  if key not in filehash:filehash[key]=sha(builtin_resources if key==BUILTIN else volume/(key+'.bin'))
  return{'fileKey':key,'pathId':str(obj.path_id),'fileSha256':filehash[key],'class':obj.type.name,**({'archiveMember':'assets/bin/Data/unity default resources'}if key==BUILTIN else{})}
 def resolve(key,asset,ref):
  if not ref or not ref['m_PathID']:return None,None,None
  external=asset.externals[ref['m_FileID']-1]if ref['m_FileID']else None
  target=BUILTIN if external and external.path=='Library/unity default resources'else guid_key(external.guid)if external else key
  other=load(target);return target,other,other.objects[ref['m_PathID']]
 def texture(key,obj):
  ident=(key,obj.path_id)
  if ident in textures:return textures[ident]
  d=decode(key,obj);s=d['m_StreamData'];sk=hash_bytes(('/'+s['path'].replace('\\','/').lower()).encode())if s['path']else None;raw=(volume/(sk+'.bin')).read_bytes()if sk else bytes(d['image data']);off=s['offset']if sk else 0;size=s['size']if sk else len(raw)
  if not 0<=off<off+size<=len(raw):raise ValueError('Empty/invalid atlas payload')
  image=parse_image_data(raw[off:off+size],d['m_Width'],d['m_Height'],d['m_TextureFormat'],(2022,3,0,0),13,None,True);filename=re.sub('[^A-Za-z0-9_.-]','_',d['m_Name'])+'-'+key+'.png';image.save(output/filename)
  row={'name':d['m_Name'],'url':'/assets/native/fonts/'+filename,'sha256':sha(output/filename),'width':d['m_Width'],'height':d['m_Height'],'format':d['m_TextureFormat'],'source':src(key,obj),'stream':{'path':s['path'],'key':sk,'sha256':hashlib.sha256(raw).hexdigest(),'offset':off,'size':size},'pngConversion':'native format, UnityPy vertical flip'};textures[ident]=row;return row
 def material(key,obj):
  d=decode(key,obj);row={'source':src(key,obj),'name':d['m_Name'],'shaderReference':d['m_Shader'],'savedProperties':d.get('m_SavedProperties'),'textureSlots':[]};asset=load(key)
  for slot,values in d.get('m_SavedProperties',{}).get('m_TexEnvs',[]):
   ref=values.get('m_Texture')
   if not ref or not ref['m_PathID']:continue
   try:
    tk,ta,to=resolve(key,asset,ref);row['textureSlots'].append({'slot':slot,'reference':ref,'texture':texture(tk,to)})
   except Exception as error:row['textureSlots'].append({'slot':slot,'reference':ref,'unresolved':type(error).__name__+': '+str(error)})
  return row
 font_sources=list(db.execute("select file_key,path_id from objects where type='Font'"))+([(BUILTIN,10102)]if builtin_asset else[])
 for key,pid in font_sources:
  try:
   a=load(key);obj=a.objects[pid];d=decode(key,obj);raw=bytes(d['m_FontData']);stem=re.sub('[^A-Za-z0-9_.-]','_',d['m_Name']);row={'name':d['m_Name'],'source':src(key,obj),'embeddedBytes':len(raw),'fontNamesDeclared':d['m_FontNames'],'nativeMetrics':{k:d[k]for k in ['m_LineSpacing','m_FontSize','m_AsciiStartOffset','m_ConvertCase','m_Ascent','m_Descent','m_Tracking','m_CharacterSpacing','m_CharacterPadding','m_PixelScale','m_DefaultStyle','m_FontRenderingMode']},'fallbackReferences':d['m_FallbackFonts'],'characterRects':d['m_CharacterRects'],'kerningValues':d['m_KerningValues']}
   if raw:
    magic=raw[:4];ext='.otf'if magic==b'OTTO'else'.ttf'if magic in [b'\0\x01\0\0',b'true',b'typ1']else'.bin';filename=stem+ext;path=output/filename;path.write_bytes(raw);row.update(url='/assets/native/fonts/'+filename,sha256=sha(path),sfntMagic=magic.hex(),status='embedded outline font'if ext!='.bin'else'unrecognized embedded bytes')
    validation={}
    if ext in ['.ttf','.otf']and shutil.which('fc-scan'):
     scan=run(['fc-scan','--format','%{family}\n%{style}\n%{postscriptname}\n%{charset}',str(path)]);validation['fontconfig']=scan;parts=scan['stdout'].splitlines();row['parsedNames']={'family':parts[0]if parts else None,'style':parts[1]if len(parts)>1 else None,'postscript':parts[2]if len(parts)>2 else None}
    if ext in ['.ttf','.otf']and shutil.which('woff2_compress'):
     compressed=run(['woff2_compress',str(path)]);validation['woff2Encoder']=compressed;woff=path.with_suffix('.woff2')
     if compressed['returncode']==0 and woff.exists():row['woff2']={'url':'/assets/native/fonts/'+woff.name,'sha256':sha(woff),'bytes':woff.stat().st_size,'derivedFromSha256':row['sha256']}
    row['validation']=validation
   else:row['status']='no embedded outline data; native glyph/material atlas only'
   for field in ['m_Texture','m_DefaultMaterial']:
    ref=d[field]
    if ref['m_PathID']:
     try:
      tk,ta,to=resolve(key,a,ref);row[field]=texture(tk,to)if to.type.name=='Texture2D'else material(tk,to)
     except Exception as e:row[field]={'reference':ref,'unresolved':str(e)}
   fonts[(key,pid)]=row
  except Exception as e:errors.append({'stage':'font','fileKey':key,'pathId':str(pid),'error':str(e)})
 # Exact TMP font assets accompany the two catalogued SDF atlas textures.
 sdfkeys={k for k, in db.execute("select distinct file_key from objects where type='Texture2D'and name='FloatText SDF Atlas'")}
 sdf_ids=[]
 for key in sorted(sdfkeys):
  asset=load(key)
  for obj in asset.objects.values():
   if obj.type.name!='MonoBehaviour':continue
   d=decode(key,obj)
   if 'm_AtlasTextures'not in d or 'm_SourceFontFile'not in d:continue
   sdf_ids.append(obj.path_id);row={'source':src(key,obj),'name':d['m_Name'],'sourceFontReference':d['m_SourceFontFile'],'sourceFontGUID':d['m_SourceFontFileGUID'],'sourceFontResolved':None,'faceInfo':d['m_FaceInfo'],'legacyFontInfo':d['m_fontInfo'],'atlasPopulationMode':d['m_AtlasPopulationMode'],'atlasRenderMode':d['m_AtlasRenderMode'],'glyphTable':d['m_GlyphTable'],'characterTable':d['m_CharacterTable'],'legacyGlyphInfo':d['m_glyphInfoList'],'atlasTextures':[],'limits':['Missing sourceFontReference is not replaced by a font-name match.','SDF atlas/glyph metrics require the native material/shader behavior; they are not an outline webfont.']}
   for ref in d['m_AtlasTextures']:
    tk,ta,to=resolve(key,asset,ref);row['atlasTextures'].append(texture(tk,to))
   mk,ma,mo=resolve(key,asset,d['material']);row['material']=material(mk,mo)
   if d['m_SourceFontFile']['m_PathID']:
    fk,fa,fo=resolve(key,asset,d['m_SourceFontFile']);row['sourceFontResolved']=src(fk,fo)
   fontsets.append(row)
 # Battle prefabs plus proven native image-association prefabs, and any binary
 # references to the two SDF font-asset IDs; decoded fields must corroborate hits.
 selected=set(BATTLE)|{x['fileKey']for x in json.loads(portrait_associations.read_text())['hits']}
 binary_patterns=[struct.pack('<q',x)for x in sdf_ids]
 for key,file in db.execute('select key,file from files'):
  if key in selected:continue
  raw=(volume/file).read_bytes()
  if any(p in raw for p in binary_patterns):selected.add(key)
 def hierarchy(key,asset,goref):
  chain=[];seen=set()
  for _ in range(80):
   gk,ga,go=resolve(key,asset,goref)
   if go is None or (gk,go.path_id)in seen:break
   seen.add((gk,go.path_id));gd=decode(gk,go);chain.append(gd.get('m_Name','?'));parent=None
   for c in gd.get('m_Component',[]):
    tk,ta,to=resolve(gk,ga,c['component'])
    if to and to.type.name in ['RectTransform','Transform']:
     parent=decode(tk,to).get('m_Father');key,asset=tk,ta;break
   if not parent or not parent['m_PathID']:break
   pk,pa,po=resolve(key,asset,parent);pd=decode(pk,po);goref=pd['m_GameObject'];key,asset=pk,pa
  return'/'.join(reversed(chain))
 for key in sorted(selected):
  try:
   a=load(key)
   for obj in a.objects.values():
    if obj.type.name!='MonoBehaviour':continue
    try:d=decode(key,obj)
    except Exception:continue
    ref=d.get('m_FontData',{}).get('m_Font')or d.get('m_fontAsset')
    if not ref or not ref.get('m_PathID'):continue
    try:fk,fa,fo=resolve(key,a,ref)
    except Exception as error:
     labels.append({'source':src(key,obj),'fontAssetSourceResolved':False,'fontReference':ref,'external':{'path':a.externals[ref['m_FileID']-1].path,'guid':a.externals[ref['m_FileID']-1].guid.hex()}if ref['m_FileID']else None,'error':type(error).__name__+': '+str(error),'text':d.get('m_Text',d.get('m_text'))});continue
    font=fonts.get((fk,fo.path_id));sdf=next((x for x in fontsets if x['source']['fileKey']==fk and x['source']['pathId']==str(fo.path_id)),None)
    try:object_path=hierarchy(key,a,d['m_GameObject']);hierarchy_error=None
    except Exception as error:object_path=None;hierarchy_error=type(error).__name__+': '+str(error)
    labels.append({'source':src(key,obj),'scope':'retained battle prefab'if key in BATTLE else'additional native UI or SDF-reference prefab','gameObjectPath':object_path,'hierarchyDecodeError':hierarchy_error,'text':d.get('m_Text',d.get('m_text')),'fontSource':src(fk,fo),'fontName':font['name']if font else sdf['name']if sdf else None,'outlineUrl':font.get('url')if font else None,'woff2Url':font.get('woff2',{}).get('url')if font else None,'renderingKind':'Unity UI Font'if'm_FontData'in d else'TextMeshPro FontAsset','fontData':d.get('m_FontData'),'fontSize':d.get('m_fontSize'),'fontStyle':d.get('m_fontStyle'),'color':d.get('m_Color'),'fontAssetSourceResolved':bool(font or sdf)})
  except Exception as e:errors.append({'stage':'prefab','fileKey':key,'error':type(e).__name__+': '+str(e)})
  # Source metadata is retained in output, so parsed object caches can be bounded.
  if len(cache)>48:cache.clear();data_cache.clear();gc.collect()
 report={'schema':1,'apkVersion':'12.1.1.6','apkSha256':'1704febca36a0540b23780a7cf76bba5af9fff37f846444b4f8b55be11387e6f','selection':{'fontObjects':'all 19 catalog Font objects plus exact builtin Font10102 when supplied','battlePrefabs':BATTLE,'additionalPrefabsChecked':len(selected)-len(BATTLE)},'fonts':list(fonts.values()),'sdfFontAssets':fontsets,'atlasTextures':list(textures.values()),'labels':labels,'errors':errors,'limits':['Static prefab associations do not establish the active language, localization overrides, layout variant or runtime text.','English and CJK fallback font declarations remain distinct; no blanket font substitution is asserted.','Font asset names are not used as substitutes for missing references.','SDF glyph atlases are separate from outline-font files and must not be treated as TTF data.','All sources retained APK .6; runtime asset patch .7 is not merged.']}
 (output/'manifest.json').write_text(json.dumps(browser_safe(report),indent=2,ensure_ascii=False)+'\n');print(json.dumps({'fonts':len(fonts),'embedded':sum(bool(f.get('url'))for f in fonts.values()),'woff2':sum(bool(f.get('woff2'))for f in fonts.values()),'SDFfontAssets':len(fontsets),'atlasTextures':len(textures),'labels':len(labels),'errors':len(errors)}))
if __name__=='__main__':
 p=argparse.ArgumentParser();p.add_argument('volume',type=Path);p.add_argument('portrait_associations',type=Path);p.add_argument('output',type=Path);p.add_argument('--builtin-resources',type=Path);a=p.parse_args();export(a.volume,a.portrait_associations,a.output,a.builtin_resources)
