#!/usr/bin/env python3
"""Selected native default-skin BustCircle heads via exact runtime consumer path."""
import hashlib,json,struct
from pathlib import Path
import UnityPy
from qtsk_db import Database
from export_native_heroes import guid_key,browser_safe
from inventory_unity_volume import enable_volume_variant,load_packaged_type_trees,attach_packaged_type_trees
from UnityPy.export.Texture2DConverter import parse_image_data
root=Path(__file__).resolve().parents[2];ref=Path('/Users/teodev/Developer/hok-reference');rec=ref/'recovered';v=ref/'volume-0';out=root/'public/assets/native/kill-notify';dest=root/'public/reference/native-kill-notify'
def sha(p):return hashlib.sha256(p.read_bytes()).hexdigest()
def read(p):return json.loads(p.read_text())
raw=(v/'1d2b03c06f4e85f6.bin').read_bytes();assert raw==(rec/'kill-notify-table210-resident.bin').read_bytes()
o=(rec/'kill-notify-table210-object.bin').read_bytes();assert struct.unpack_from('<I',o,0x20)[0]==210 and struct.unpack_from('<I',o,0x38)[0]==len(raw)
slot=struct.unpack('<Q',(rec/'kill-notify-bustcircle-directory-slot-correct.bin').read_bytes())[0];assert slot==0xa001aa21
meta=(rec/'global-metadata-o0.dat').read_bytes();lo,_=struct.unpack_from('<II',meta,8);po,_=struct.unpack_from('<II',meta,16);n,p=struct.unpack_from('<II',meta,lo+54544*8);prefix=meta[po+p:po+p+n].decode();assert prefix=='UGUI/SystemRes/900_HeroIcon/Sprite/BustCircle/'
rows=read(rec/'kill-notify-skin-rows.json')['ResHeroSkin'];assert rows['sourceSha256']==sha(v/'1d2b03c06f4e85f6.bin')
registry={r.key.hex():bytes(r.value)for r in Database(v/'d9a717596b9b9855.bin').records()};enable_volume_variant();trees=load_packaged_type_trees(v/'7e9a5d098c1ae3fa.bin');cache={}
def load(k):
 if k not in cache:
  env=UnityPy.load(str(v/(k+'.bin')));attach_packaged_type_trees(env,trees);cache[k]=next(iter(env.files.values()))
 return cache[k]
def resolve(k,ref):
 f=load(k);target=guid_key(f.externals[ref['m_FileID']-1].guid)if ref['m_FileID']else k;return target,load(target).objects[int(ref['m_PathID'])]
heads=[]
for hero in[142,166,169]:
 row=next(r for r in rows['rows']if r['dwHeroID']==hero and r['dwSkinID']==0);logical=prefix+row['strIdSkinPicID']['text'];canonical='HOK/Common/'+logical;key=guid_key(canonical.lower().encode());value=registry[key];k=value[:8].hex();pid=struct.unpack('<q',value[8:])[0];go=load(k).objects[pid];gd=go.read_typetree();components=[resolve(k,c['component'])for c in gd['m_Component']];renderers=[(ck,co)for ck,co in components if co.type.name=='SpriteRenderer'];assert len(renderers)==1
 rk,renderer=renderers[0];sk,sprite=resolve(rk,renderer.read_typetree()['m_Sprite']);sd=sprite.read_typetree();tk,texture=resolve(sk,sd['m_RD']['texture']);td=texture.read_typetree();stream=td.get('m_StreamData');streamproof=None
 if stream and stream['path']:
  streamkey=guid_key(('/'+stream['path'].replace('\\','/').lower()).encode());sp=v/(streamkey+'.bin');blob=sp.read_bytes();start=stream['offset'];end=start+stream['size'];assert end<=len(blob);image=parse_image_data(blob[start:end],td['m_Width'],td['m_Height'],td['m_TextureFormat'],(2022,3,0,0),13,None,True);streamproof={'key':streamkey,'sha256':sha(sp),'offset':start,'size':stream['size']}
 else:image=texture.read().image
 filename=f'hero-{hero}-bustcircle-texture.png';image.save(out/filename);rect=sd['m_Rect'];assert all(float(rect[a]).is_integer()for a in['x','y','width','height']);x,y,w,h=[int(rect[a])for a in['x','y','width','height']];assert 0<=x<x+w<=image.width and 0<=y<y+h<=image.height
 crop=f'hero-{hero}-bustcircle.png';image.crop((x,image.height-y-h,x+w,image.height-y)).save(out/crop)
 heads.append({'heroId':hero,'selectedSkinId':0,'sourceSkinRow':row,'logicalPath':logical,'canonicalRegistryPath':canonical,'registryKey':key,'registryValueHex':value.hex(),'prefab':{'fileKey':k,'pathId':str(pid),'sha256':sha(v/(k+'.bin'))},'sprite':{'fileKey':sk,'pathId':str(sprite.path_id),'sha256':sha(v/(sk+'.bin')),'rect':rect,'textureRect':sd['m_RD']['textureRect'],'textureRectOffset':sd['m_RD']['textureRectOffset']},'texture':{'fileKey':tk,'pathId':str(texture.path_id),'sha256':sha(v/(tk+'.bin')),'width':image.width,'height':image.height,'stream':streamproof,'png':'/assets/native/kill-notify/'+filename,'pngSha256':sha(out/filename)},'sourceRectPng':'/assets/native/kill-notify/'+crop,'sourceRectPngSha256':sha(out/crop),'derivation':'Exact Sprite.get_rect region of bound Texture2D, atlas Y reflected; no guessed crop or circle mask.'})
code=[]
for filename in ['kill-notify-head-setters-annotated.json','kill-notify-head-path-annotated.json','kill-notify-icon-selection-annotated.json','kill-notify-get-icon-annotated.json','kill-notify-get-icon-overload-annotated.json','kill-notify-circle-icon-annotated.json','kill-notify-circle-overload-annotated.json','kill-notify-hero-icon-name-annotated.json','kill-notify-bust-circle-binding-annotated.json','kill-notify-skin-config-annotated.json','kill-notify-get-hero-skin-annotated.json','kill-notify-skin-table-find.json','kill-notify-texture-prefab-consumers-annotated.json']:code.extend(read(rec/filename)['methods'])
report={'schemaVersion':1,'authority':'Selected ordinary base-skin native notification head path, exact native table210 full resident equality and source prefab/Sprite/Texture joins. No publisher artwork substitution.','prefixLiteral':{'index':54544,'slotRva':'0xf2dafe0','encodedUsage':hex(slot),'value':prefix},'sourceSkinTable':{'nativeId':210,'key':'1d2b03c06f4e85f6','bytes':len(raw),'sha256':hashlib.sha256(raw).hexdigest(),'recordSize':1088,'recordCount':1495,'fullResidentEquality':True},'heads':heads,'code':code,'captures':[read(p)for p in sorted(rec.glob('kill-notify-table210-*.bin.json'))]+[read(rec/'kill-notify-bustcircle-directory-slot-correct.bin.json')],'limits':['Configured ordinary GetKillerVictimImgSrc path uses skin0; current player kill-skin state, hotfixes, dimension/suit exceptions and alternate IKillNotifyExtension remain qualified.','HeroConfig.imageKey was not used to select candidate art. Native CSkinInfo.GetHeroSkinPic resolves ResHeroSkin.strIdSkinPicID; exact BustCircle prefab association selects these images.','Native RefreshHeroIconImageBatch uses local prefab texture/rect when present and has separate remote fallback. Exported local resources exist; no remote image fetched.','Source Sprite.get_rect is preserved; custom RawImage material masks/tint/UV adjustment and dynamic name/ornament/frame states are not baked.','Mistyped initial directory-slot read0x715dacafe0 was discarded; computed loadbias+RVA0xf2dafe0 is0x715dafafe0.']}
(dest/'heads.json').write_text(json.dumps(browser_safe(report),indent=2)+'\n');print([(h['heroId'],h['sourceRectPng'],h['sprite']['rect'])for h in heads])
