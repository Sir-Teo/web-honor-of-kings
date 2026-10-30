#!/usr/bin/env python3
"""Export exact UI3D overhead prefabs and their linked atlas, preserving world units."""
import argparse,hashlib,json,struct,sqlite3
from pathlib import Path
import UnityPy
from UnityPy.export.Texture2DConverter import parse_image_data
from inventory_unity_volume import enable_volume_variant,load_packaged_type_trees,attach_packaged_type_trees
from export_native_heroes import guid_key,hash_bytes,browser_safe
from qtsk_db import Database
p=argparse.ArgumentParser();p.add_argument('--reference',type=Path,required=True);a=p.parse_args();ref=a.reference;v=ref/'volume-0';current=ref/'volume-0-current';out=Path('public/assets/native/overhead');out.mkdir(parents=True,exist_ok=True);reportdir=Path('public/reference/native-hud-overhead');reportdir.mkdir(parents=True,exist_ok=True)
enable_volume_variant();trees=load_packaged_type_trees(v/'7e9a5d098c1ae3fa.bin');cache={};sources={}
def sha(b):return hashlib.sha256(b).hexdigest()
def file(k):return v/(k+'.bin')if(v/(k+'.bin')).exists()else current/(k+'.bin')
def load(k):
 if k not in cache:
  path=file(k)
  if not path.exists():raise FileNotFoundError('Source serialized file absent from retained APK volumes: '+k)
  env=UnityPy.load(str(path));attach_packaged_type_trees(env,trees);cache[k]=next(iter(env.files.values()))
 return cache[k]
def source(k,pid):
 sources[k]=sha(file(k).read_bytes());return {'fileKey':k,'pathId':str(pid),'sha256':sources[k]}
def resolve(k,r):
 s=load(k);nk=guid_key(s.externals[int(r['m_FileID'])-1].guid)if int(r['m_FileID'])else k;return nk,load(nk).objects[int(r['m_PathID'])]
registry={r.key:bytes(r.value)for r in Database(v/'d9a717596b9b9855.bin').records()}
canonical='HOK/Common/UI3D/Atlas/Battle_Atlas';key=hash_bytes(canonical.lower().encode());value=registry[bytes.fromhex(key)];k=value[:8].hex();pid=struct.unpack('<q',value[8:])[0];gd=load(k).objects[pid].read_typetree();raw=[]
for comp in gd['m_Component']:
 ck,co=resolve(k,comp['component']);d=co.read_typetree()
 if 'm_Texture'in d and int(d['m_Texture']['m_PathID']):raw.append((ck,co,d))
assert len(raw)==1;rk,ro,rd=raw[0];tk,to=resolve(rk,rd['m_Texture']);td=to.read_typetree();assert to.type.name=='Texture2D';stream=td['m_StreamData'];sk=hash_bytes(('/'+stream['path'].replace('\\','/').lower()).encode());sb=file(sk).read_bytes();start=int(stream['offset']);size=int(stream['size']);assert start+size<=len(sb)
im=parse_image_data(sb[start:start+size],td['m_Width'],td['m_Height'],td['m_TextureFormat'],(2022,3,0,0),13,None,True);im.save(out/'Battle_Atlas.png')
atlas=json.loads((ref/'recovered/overhead-atlas-raw.json').read_text());ad=load(atlas['fileKey']).objects[int(atlas['pathId'])].read_typetree();assert ad['texturePrefabPath']=='UI3D/Atlas/Battle_Atlas.prefab';regions=[]
for uv in ad['uvDetails']:
 xs=[uv[c]['x']*im.width for c in ['uvTL','uvTR','uvBL','uvBR']];ys=[(1-uv[c]['y'])*im.height for c in ['uvTL','uvTR','uvBL','uvBR']];box=[min(xs),min(ys),max(xs),max(ys)];row={'native':uv,'topLeftTextureBounds':box}
 if not uv['rotate']and all(abs(x-round(x))<1e-4 for x in box)and uv['Name']in ['Battle_greenHp','Battle_greenHp_deduction','Battle_Experience','Battle_bgHp','Battle_Mpline','Battle_blueHp','bl_soldier_empty','bl_soldier_self','bl_surpersoldier_self','bl_organ_self_empty','bl_organ_self']:
  b=tuple(round(x)for x in box);fn=uv['Name']+'.png';im.crop(b).save(out/fn);row['png']={'url':'/assets/native/overhead/'+fn,'sha256':sha((out/fn).read_bytes()),'width':b[2]-b[0],'height':b[3]-b[1]}
 regions.append(row)
# Decode the source files afresh; catalog is used for MonoScript identity only.
constants=json.loads((ref/'recovered/overhead-prefab-constants.json').read_text())
c=sqlite3.connect(v/'catalog.sqlite');scripts={pid:name for pid,name in c.execute("select path_id,name from objects where type='MonoScript'")};probe={'objects':[],'errors':[]}
for fk in ['c3ea773931f200bb','a77ef0c615d8ba72','c2dadbff90de0594','0201572d90b19315','e37bfefdd1343358','148f6071c6877200','9fa92c7fedd6fe20']:
 try:
  asset=load(fk);gos={o.path_id:o.read_typetree()['m_Name']for o in asset.objects.values()if o.type.name=='GameObject'}
  for o in asset.objects.values():
   d=o.read_typetree();probe['objects'].append({'sourceKey':fk,'pathId':str(o.path_id),'type':o.type.name,'script':scripts.get(d.get('m_Script',{}).get('m_PathID')),'goName':gos.get(d.get('m_GameObject',{}).get('m_PathID')),'data':d})
 except Exception as error:probe['errors'].append({'key':fk,'errorType':type(error).__name__,'error':str(error)})
probe=browser_safe(probe)
profiles=[]
for fk in dict.fromkeys(r['sourceKey']for r in probe['objects']):
 objects=[r for r in probe['objects']if r['sourceKey']==fk];gos={r['pathId']:r['data']for r in objects if r['type']=='GameObject'};trans={r['pathId']:r for r in objects if r['type']=='Transform'};gtrans={str(r['data']['m_GameObject']['m_PathID']):r for r in trans.values()};nodes=[]
 for r in objects:
  if r['script']not in ['Sprite3D','Text3D','BloodHudSprite3D']:continue
  d=r['data'];goid=str(d['m_GameObject']['m_PathID']);chain=[];t=gtrans.get(goid);seen=set()
  while t:
   assert t['pathId']not in seen;seen.add(t['pathId']);g=gos[str(t['data']['m_GameObject']['m_PathID'])];chain.append({'gameObjectPathId':str(t['data']['m_GameObject']['m_PathID']),'name':g['m_Name'],'active':g['m_IsActive'],'transformPathId':t['pathId'],'localPosition':t['data']['m_LocalPosition'],'localScale':t['data']['m_LocalScale'],'localRotation':t['data']['m_LocalRotation']});t=trans.get(str(t['data']['m_Father']['m_PathID']))
  row={'source':source(fk,r['pathId']),'script':r['script'],'name':r['goName'],'ancestorChain':list(reversed(chain)),'serializedFields':d}
  if 'm_atlas'in d and int(d['m_atlas']['m_PathID']):
   ak,ao=resolve(fk,d['m_atlas']);row['atlasSource']=source(ak,ao.path_id);row['usesExportedBattleAtlas']=ak==atlas['fileKey']and ao.path_id==int(atlas['pathId'])
  nodes.append(row)
 paths=[c for c in constants if any(x['fileKey']==fk for x in c['oracles'])];profiles.append({'sourceFileKey':fk,'nativeConstants':paths,'nodes':nodes})
report={'schemaVersion':1,'apkVersion':'12.1.1.6','apkSha256':'1704febca36a0540b23780a7cf76bba5af9fff37f846444b4f8b55be11387e6f','authority':'Native HudComponent3D constant paths joined by exact full64 resource keys to packaged GameObjects; serialized Transform chains and Sprite3D/Text3D fields retained.','profiles':profiles,'atlas':{'source':source(atlas['fileKey'],atlas['pathId']),'serializedFields':ad,'canonicalTexturePrefabPath':canonical,'full64RegistryKey':key,'registryValueHex':value.hex(),'gameObject':source(k,pid),'rawImage':source(rk,ro.path_id),'rawImageTexturePPtr':rd['m_Texture'],'texture':source(tk,to.path_id),'width':im.width,'height':im.height,'textureFormat':td['m_TextureFormat'],'stream':{'fileKey':sk,'sha256':sha(sb),'offset':start,'size':size},'png':{'url':'/assets/native/overhead/Battle_Atlas.png','sha256':sha((out/'Battle_Atlas.png').read_bytes())},'regions':regions},'sourceFiles':sources,'errors':probe['errors'],'limits':['All Sprite3D customizedWidth/Height and Transform positions are UI3D world units, not CSS pixels. The default ortho50 camera and conditional pixel conversion are now proved in projection-policy.json; active match overrides remain unobserved.','GetPixelToWorldScale(Camera), RVA0x50f8704, uses 2*orthographicSize/1080 for orthographic cameras; sizeType2 world-sized sprites bypass that conversion. See projection-policy.json for the actual CUIManager camera bridge.','Native variant choice, health-dependent fill/tick updates, material behavior and active gameplay instance are not claimed. BloodHudLite is serialized inactive in the main hero prefab.','Hero3 serialized file is absent from retained APK volumes (the earlier loader StopIteration did not establish corrupted bytes); English variant constants have no exact registry match in checked scopes.','Atlas m_font is null and m_FontGroupId is 1. Text3D level font resolution through this group remains unknown; no font-name guess.','Atlas crops are only unrotated exact integer UV rectangles. Source UV corners, raw names including trailing whitespace and rotated entries are preserved.','Canonical registry paths omit the native constant .prefab suffix. Exact full64 joins are observed; extension normalization caller step is not yet traced.']}
(reportdir/'profiles.json').write_text(json.dumps(browser_safe(report),indent=2,ensure_ascii=False)+'\n');print(json.dumps({'profiles':len(profiles),'nodes':sum(len(x['nodes'])for x in profiles),'atlas':im.size,'regions':len(regions),'crops':sum('png'in x for x in regions)}))
