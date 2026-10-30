#!/usr/bin/env python3
"""Export TDR-image-key Sprite candidates and exact native prefab associations.

A candidate is not promoted to a proven runtime portrait solely from a matching
name. Exact prefab -> Sprite -> Texture chains are preserved where available.
"""
import argparse,collections,gc,hashlib,json,re,sqlite3
from pathlib import Path
import UnityPy
from UnityPy.export.Texture2DConverter import parse_image_data
from inventory_unity_volume import enable_volume_variant,load_packaged_type_trees,attach_packaged_type_trees
from export_native_heroes import hash_bytes,guid_key,browser_safe

def sha(path):return hashlib.sha256(path.read_bytes()).hexdigest()
def export(volume,localized,association_file,output):
 data=json.loads(localized.read_text());heroes=data['tables']['ResHeroCfgInfo']['rows'];wanted={}
 for row in heroes:
  if not row.get('nameVariants'):continue
  value=row['strIdImagePath'].get('text')
  if value and value!='0':wanted.setdefault(value,[]).append(row['dwCfgID'])
 enable_volume_variant();trees=load_packaged_type_trees(volume/'7e9a5d098c1ae3fa.bin');cache={};cache_limit=48;db=sqlite3.connect(volume/'catalog.sqlite');filehash={};textures={};candidates=[];errors=[]
 def load(key):
  if key not in cache:
   if len(cache)>cache_limit:cache.clear();gc.collect()
   env=UnityPy.load(str(volume/(key+'.bin')));attach_packaged_type_trees(env,trees);cache[key]=next(iter(env.files.values()))
  return cache[key]
 def src(key,obj):
  if key not in filehash:filehash[key]=sha(volume/(key+'.bin'))
  return {'fileKey':key,'pathId':str(obj.path_id),'fileSha256':filehash[key],'class':obj.type.name}
 def resolve(asset,ref):
  if not ref['m_PathID']:raise ValueError('Null object reference')
  key=guid_key(asset.externals[ref['m_FileID']-1].guid)if ref['m_FileID']else next(k for k,v in cache.items()if v is asset)
  other=load(key);return key,other,other.objects[ref['m_PathID']]
 output.mkdir(parents=True,exist_ok=True)
 def texture(key,obj):
  ident=(key,obj.path_id)
  if ident in textures:return textures[ident]
  d=obj.read_typetree();stream=d['m_StreamData'];sk=hash_bytes(('/'+stream['path'].replace('\\','/').lower()).encode())if stream['path']else None
  raw=(volume/(sk+'.bin')).read_bytes()if sk else bytes(d['image data']);start=stream['offset']if sk else 0;size=stream['size']if sk else len(raw)
  if size<=0 or not 0<=start<start+size<=len(raw):raise ValueError('Absent or invalid texture payload extent')
  payload=raw[start:start+size];image=parse_image_data(payload,d['m_Width'],d['m_Height'],d['m_TextureFormat'],(2022,3,0,0),13,None,True)
  filename=f"{re.sub('[^A-Za-z0-9_.-]','_',d['m_Name'])}-{d['m_Width']}x{d['m_Height']}-{key}.png";image.save(output/filename)
  row={'name':d['m_Name'],'file':filename,'url':'/assets/native/roster/'+filename,'sha256':sha(output/filename),'width':d['m_Width'],'height':d['m_Height'],'format':d['m_TextureFormat'],'source':src(key,obj),'stream':{'path':stream['path'],'key':sk,'sha256':hashlib.sha256(raw).hexdigest(),'offset':start,'size':size,'payloadSha256':hashlib.sha256(payload).hexdigest()},'conversion':'native format decoded; UnityPy vertical PNG flip'}
  textures[ident]=row;return row
 prefab_map=collections.defaultdict(list)
 for hit in json.loads(association_file.read_text())['hits']:
  try:
   if not hit.get('sprite')or not hit['sprite']['m_PathID']:continue
   asset=load(hit['fileKey']);key,other,obj=resolve(asset,hit['sprite'])
   row={'prefabFileKey':hit['fileKey'],'prefabFileSha256':sha(volume/(hit['fileKey']+'.bin')),'componentPathId':hit['pathId'],'sourceImagePaths':[p['value']['sourceImagePath']for p in hit['paths']],'spriteSource':src(key,obj)}
   prefab_map[(key,obj.path_id)].append(row)
  except Exception as e:errors.append({'stage':'prefab','fileKey':hit['fileKey'],'pathId':hit['pathId'],'error':str(e)})
 for image_key,hero_ids in sorted(wanted.items()):
  rows=db.execute("select file_key,path_id,name from objects where type='Sprite'and name=?",(image_key,)).fetchall()
  for key,pathid,name in rows:
   try:
    asset=load(key);obj=asset.objects[pathid];d=obj.read_typetree();tk,tf,to=resolve(asset,d['m_RD']['texture']);tex=texture(tk,to);rd=d['m_RD'];rect=rd['textureRect'];associations=prefab_map.get((key,pathid),[])
    candidates.append({'heroIds':hero_ids,'tdrImageKey':image_key,'spriteName':name,'spriteSource':src(key,obj),'textureSource':src(tk,to),'textureUrl':tex['url'],'rect':d['m_Rect'],'textureRect':rect,'pngRect':{'x':rect['x'],'y':tex['height']-rect['y']-rect['height'],'width':rect['width'],'height':rect['height']},'settingsRaw':rd['settingsRaw'],'prefabAssociations':associations,'associationStatus':'exact native prefab path + Sprite/Texture references'if associations else'TDR image key and named Sprite candidate; exact prefab/path binding unresolved'})
   except Exception as e:errors.append({'stage':'candidate','heroIds':hero_ids,'tdrImageKey':image_key,'fileKey':key,'pathId':str(pathid),'error':str(e)})
 report={'schema':1,'apkVersion':'12.1.1.6','apkSha256':'1704febca36a0540b23780a7cf76bba5af9fff37f846444b4f8b55be11387e6f','localizedSourceSha256':sha(localized),'prefabAssociationSourceSha256':sha(association_file),'selection':'all named candidate heroes with a nonempty ResHeroCfgInfo.strIdImagePath, joined to catalog Sprite names and exact native texture references','textures':list(textures.values()),'candidates':candidates,'errors':errors,'limits':['A matching TDR image key and Sprite name identifies a candidate, not proof of the active hero-select layout or selected LOD.','prefabAssociations records stronger actual UI-image paths and Sprite PPtrs where present.','PNG rectangles retain native metadata; packed rotation/polygon clipping is not applied.','No generated face artwork, web portrait URLs, or guessed asset paths are used.','Assets remain bound to the retained APK .6; auto-patched runtime .7 data is not merged.']}
 (output/'manifest.json').write_text(json.dumps(browser_safe(report),indent=2,ensure_ascii=False)+'\n')
 print(json.dumps({'textures':len(textures),'candidates':len(candidates),'exactPrefabCandidates':sum(bool(x['prefabAssociations'])for x in candidates),'heroCandidatesCovered':len({id for x in candidates for id in x['heroIds']}),'errors':len(errors)}))
if __name__=='__main__':
 p=argparse.ArgumentParser();p.add_argument('volume',type=Path);p.add_argument('localized',type=Path);p.add_argument('associations',type=Path);p.add_argument('output',type=Path);a=p.parse_args();export(a.volume,a.localized,a.associations,a.output)
