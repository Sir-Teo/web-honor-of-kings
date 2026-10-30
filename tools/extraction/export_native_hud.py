#!/usr/bin/env python3
"""Export selected native HUD textures and source-linked sprite metadata via sqlite.

Requires the extraction UnityPy environment. No full object inventory is loaded.
PNG decode includes UnityPy's vertical flip; sprite pixel coordinates remain
native bottom-left unless pngRect explicitly reports top-left coordinates.
"""
import argparse,hashlib,json,math,re,sqlite3
from pathlib import Path
import UnityPy
from UnityPy.export.Texture2DConverter import parse_image_data
from inventory_unity_volume import enable_volume_variant,load_packaged_type_trees,attach_packaged_type_trees
from export_native_heroes import hash_bytes,guid_key,browser_safe


def export(volume,output):
 enable_volume_variant();trees=load_packaged_type_trees(volume/'7e9a5d098c1ae3fa.bin');cache={};textures={};sprites=[];errors=[];output.mkdir(parents=True,exist_ok=True)
 db=sqlite3.connect(volume/'catalog.sqlite')
 def sha(p):return hashlib.sha256(p.read_bytes()).hexdigest()
 def load(k):
  if k not in cache:
   e=UnityPy.load(str(volume/(k+'.bin')));attach_packaged_type_trees(e,trees);cache[k]=next(iter(e.files.values()))
  return cache[k]
 def resolve(a,r):
  if not r['m_PathID']:return None,None
  f=load(guid_key(a.externals[r['m_FileID']-1].guid))if r['m_FileID']else a
  return f,f.objects[r['m_PathID']]
 def source(k,o):return {'fileKey':k,'pathId':str(o.path_id),'fileSha256':sha(volume/(k+'.bin'))}
 def texture(k,o):
  ident=k+':'+str(o.path_id)
  if ident in textures:return textures[ident]
  d=o.read_typetree();s=d['m_StreamData'];sk=hash_bytes(('/'+s['path'].replace('\\','/').lower()).encode())if s['path']else None
  raw=(volume/(sk+'.bin')).read_bytes()if sk else d['image data'];start=s['offset']if sk else 0;size=s['size']if sk else len(raw)
  assert 0<=start<=start+size<=len(raw),'Stream extent outside recovered source'
  image=parse_image_data(raw[start:start+size],d['m_Width'],d['m_Height'],d['m_TextureFormat'],(2022,3,0,0),13,None,True)
  filename=re.sub('[^A-Za-z0-9_.-]','_',d['m_Name'])+'.png'
  if any(x['file']==filename for x in textures.values()):filename=Path(filename).stem+'-'+k+'.png'
  image.save(output/filename)
  row={'name':d['m_Name'],'file':filename,'url':'/assets/native/hud/'+filename,'sha256':sha(output/filename),'width':d['m_Width'],'height':d['m_Height'],'format':d['m_TextureFormat'],'source':source(k,o),'stream':{'path':s['path'],'key':sk,'sha256':hashlib.sha256(raw).hexdigest(),'offset':start,'size':size},'textureSettings':d['m_TextureSettings']}
  textures[ident]=row;return row
 names=['MiniMap_Atlas','Battle_Atlas','BloodBar_Atlas','Battle_commonAttack','Battle_rockingBar','Battle_rockingBarBg_Half','Battle_skillFrameBg_new','Battle_Btn_SoldierNewIcon','Battle_Btn_HeroNewIcon','Battle_AttackOrgan','Battle_BackBar']
 rows=db.execute("select file_key,path_id,type,name from objects where type in ('Texture2D','Sprite') and (name in ("+','.join('?'for _ in names)+") or name like 'Map_%' or name like 'Img_Map_%' or name like 'BloodBar%')",names).fetchall()
 seen=set()
 for k,pid,typ,name in rows:
  try:
   a=load(k);o=a.objects[pid]
   if typ=='Texture2D':texture(k,o)
   # Atlas serialized files may carry additional source-linked sprite records.
   for so in a.objects.values():
    if so.type.name!='Sprite' or (k,so.path_id)in seen:continue
    seen.add((k,so.path_id));d=so.read_typetree();rd=d['m_RD'];f,to=resolve(a,rd['texture']);tk=next(key for key,v in cache.items()if v is f);tex=texture(tk,to)
    rect=rd['textureRect'];pngrect={'x':rect['x'],'y':tex['height']-rect['y']-rect['height'],'width':rect['width'],'height':rect['height']}
    sprites.append({'name':d['m_Name'],'source':source(k,so),'textureSource':source(tk,to),'texture':tex['url'],'rect':d['m_Rect'],'textureRect':rect,'pngRect':pngrect,'textureRectOffset':rd['textureRectOffset'],'atlasRectOffset':rd.get('atlasRectOffset'),'pivot':d['m_Pivot'],'border':d['m_Border'],'pixelsToUnits':d['m_PixelsToUnits'],'settingsRaw':rd['settingsRaw'],'renderDataKey':d['m_RenderDataKey'],'limits':['Source rectangle metadata only; no guessed nine-slice, polygon mask, or packed rotation is applied.']})
  except Exception as e:errors.append({'key':k,'pathId':str(pid),'name':name,'error':str(e)})
 apk=json.loads(Path('public/assets/native/heroes/manifest.json').read_text())
 report={'schemaVersion':1,'apkVersion':apk['apkVersion'],'apkSha256':apk['apkSha256'],'selection':'SQLite name candidates plus exact linked Sprite.m_RD.texture references; no runtime placement inferred.','textures':list(textures.values()),'sprites':sprites,'errors':errors,'limits':['Packaged texture/sprite identity does not establish current runtime HUD placement or variant selection.','MiniMap_Atlas contains atlas art/markers; map background region must be visually and structurally verified before use.','PNG decoded via packaged texture format and exact stream extent; shader behavior is not recreated.']}
 (output/'native-hud.json').write_text(json.dumps(browser_safe(report),indent=2,ensure_ascii=False)+'\n')
 associations=[]
 for k in ['e3b66349d1c7aa1b','8c186b2a5e784990','148ebd4a86362259','f7de9fab455a8dc4']:
  asset=load(k);hits=[]
  for obj in asset.objects.values():
   if obj.type.name!='MonoBehaviour':continue
   try:d=obj.read_typetree()
   except Exception:continue
   lod=d.get('uilodComp',{});path=lod.get('sourceImagePath','')
   if not re.search('MiniMap|BloodBar|rocking|commonAttack|BackBar|SkillFrame|SkillBtn|skillFrame|Battle_skill|Battle_Back|Battle_Atk',path,re.I):continue
   goid=d['m_GameObject']['m_PathID'];name=asset.objects[goid].read_typetree()['m_Name']if goid in asset.objects else None
   fields=['m_Sprite','m_Type','m_PreserveAspect','m_FillCenter','m_FillMethod','m_FillAmount','m_FillClockwise','m_FillOrigin','m_Color','uilodComp','uiNormalLodComp','IsDynamicSet','mLodType']
   hits.append({'componentPathId':str(obj.path_id),'gameObjectPathId':str(goid),'gameObjectName':name,'data':{key:d[key]for key in fields if key in d}})
  associations.append({'fileKey':k,'sourceFileSha256':sha(volume/(k+'.bin')),'hits':hits,'limitations':['Packaged prefab associations only; active runtime variant not observed.']})
 (output/'hud-prefab-associations.json').write_text(json.dumps(browser_safe(associations),separators=(',',':'),ensure_ascii=False)+'\n')
 print('textures',len(textures),'sprites',len(sprites),'errors',len(errors));print(json.dumps(errors[:5]))

if __name__=='__main__':
 p=argparse.ArgumentParser();p.add_argument('volume',type=Path);p.add_argument('output',type=Path);a=p.parse_args();export(a.volume,a.output)
