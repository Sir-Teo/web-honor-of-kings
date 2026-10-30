#!/usr/bin/env python3
"""Exact TDR icon key -> native getter prefix -> full64 VFS -> GO -> Sprite.
Export full linked texture, with native Sprite rect retained; no name-only match.
"""
import argparse,hashlib,json,struct
from pathlib import Path
import UnityPy
from UnityPy.export.Texture2DConverter import parse_image_data
from inventory_unity_volume import enable_volume_variant,load_packaged_type_trees,attach_packaged_type_trees
from export_native_heroes import guid_key,hash_bytes,browser_safe
from qtsk_db import Database
p=argparse.ArgumentParser();p.add_argument('--reference',type=Path,required=True);p.add_argument('--output',type=Path,default=Path('public/assets/native/utility-icons'));a=p.parse_args();ref=a.reference;v=ref/'volume-0';current=ref/'volume-0-current';out=a.output;out.mkdir(parents=True,exist_ok=True);enable_volume_variant();trees=load_packaged_type_trees(v/'7e9a5d098c1ae3fa.bin');cache={};sources={}
def sha(b):return hashlib.sha256(b).hexdigest()
def file(k):return v/(k+'.bin')if(v/(k+'.bin')).exists()else current/(k+'.bin')
def load(k):
 if k not in cache:
  e=UnityPy.load(str(file(k)));attach_packaged_type_trees(e,trees);cache[k]=next(iter(e.files.values()))
 return cache[k]
def data(k,o):return o.read_typetree()
def source(k,o):
 raw=file(k).read_bytes();sources[k]=sha(raw);return{'fileKey':k,'pathId':str(o.path_id),'sha256':sources[k]}
def resolve(k,r):
 assert int(r['m_PathID']);s=load(k);nk=guid_key(s.externals[r['m_FileID']-1].guid)if r['m_FileID']else k;return nk,load(nk).objects[int(r['m_PathID'])]
# Decode the actual untouched metadata-usage string literal observed at native getter's source slot.
meta=(ref/'recovered/global-metadata-o0.dat').read_bytes();snap=ref/'android-runtime/field-offsets/hud-skill-icon-prefix-pointer.bin';usage=struct.unpack('<Q',snap.read_bytes())[0];assert usage>>29==5;index=(usage&0x1fffffff)>>1;offset,extent=struct.unpack_from('<II',meta,8);pool,ps=struct.unpack_from('<II',meta,16);length,start=struct.unpack_from('<II',meta,offset+index*8);prefix=meta[pool+start:pool+start+length].decode('utf8');assert prefix=='UGUI/SystemRes/902_HeroSkillIcon/Sprite/Skill/'
regraw=(v/'d9a717596b9b9855.bin').read_bytes();registry={r.key:bytes(r.value)for r in Database(v/'d9a717596b9b9855.bin').records()};utility=json.loads(Path('public/reference/native-hud-layout/utility-bindings.json').read_text());byid={r['iCfgID']:r for r in utility['selectedSkillRows']};rows=[]
for skill_id in [90000,90003,90005,80115]:
 skill=byid[skill_id];icon=skill['strIdIconPath']['text'];logical=prefix+icon;canonical='HOK/Common/'+logical;hashed=hash_bytes(canonical.replace('\\','/').lower().encode());value=registry[bytes.fromhex(hashed)];assert len(value)==16;k=value[:8].hex();pid=struct.unpack('<q',value[8:])[0];go=load(k).objects[pid];assert go.type.name=='GameObject';gd=data(k,go);assert gd['m_Name']==icon;renderers=[]
 for comp in gd['m_Component']:
  ck,co=resolve(k,comp['component'])
  if co.type.name=='SpriteRenderer':renderers.append((ck,co))
 assert len(renderers)==1;rk,ro=renderers[0];rd=data(rk,ro);sk,so=resolve(rk,rd['m_Sprite']);sd=data(sk,so);assert so.type.name=='Sprite';tk,to=resolve(sk,sd['m_RD']['texture']);assert to.type.name=='Texture2D';td=data(tk,to);stream=td['m_StreamData'];stream_key=hash_bytes(('/'+stream['path'].replace('\\','/').lower()).encode())if stream['path']else None;raw=file(stream_key).read_bytes()if stream_key else td['image data'];pos=stream['offset']if stream_key else 0;n=stream['size']if stream_key else len(raw);assert 0<=pos<=pos+n<=len(raw);im=parse_image_data(raw[pos:pos+n],td['m_Width'],td['m_Height'],td['m_TextureFormat'],(2022,3,0,0),13,None,True);filename=icon+'.png';im.save(out/filename)
 # These four specific native resources use full rectangular textures, not a guessed atlas slice.
 rect=sd['m_RD']['textureRect'];assert rect=={'x':0.0,'y':0.0,'width':float(td['m_Width']),'height':float(td['m_Height'])};assert not sd['m_RD']['alphaTexture']['m_PathID'];assert not rd['m_FlipX']and not rd['m_FlipY'];assert sd['m_RD']['settingsRaw']>>2&15==0
 rows.append({'skillId':skill_id,'skillName':skill['strIdSkillName'],'iconKey':skill['strIdIconPath'],'logicalPath':logical,'canonicalRegistryPath':canonical,'fullRegistryKey':hashed,'registryValueHex':value.hex(),'gameObject':source(k,go),'gameObjectName':gd['m_Name'],'renderer':source(rk,ro),'rendererSpritePPtr':rd['m_Sprite'],'sprite':source(sk,so),'spriteName':sd['m_Name'],'texture':source(tk,to),'textureName':td['m_Name'],'spriteRect':sd['m_Rect'],'textureRect':rect,'textureRectOffset':sd['m_RD']['textureRectOffset'],'pivot':sd['m_Pivot'],'border':sd['m_Border'],'settingsRaw':sd['m_RD']['settingsRaw'],'pixelsToUnits':sd['m_PixelsToUnits'],'rendererColor':rd['m_Color'],'png':{'url':'/assets/native/utility-icons/'+filename,'sha256':sha((out/filename).read_bytes()),'width':im.width,'height':im.height},'stream':{'fileKey':stream_key,'sha256':sha(raw),'offset':pos,'size':n,'textureFormat':td['m_TextureFormat']}})
methods=[]
for name in ['hud-icon-setter-method-annotated.json','hud-icon-resource-methods-annotated.json','hud-icon-prefab-methods-annotated.json']:
 j=json.loads((ref/'recovered'/name).read_text());methods.extend(j['methods'])
report={'schemaVersion':1,'apkVersion':'12.1.1.6','apkSha256':utility['apkSha256'],'authority':'Exact packaged TDR icon IDs + native path getter + full64 registry entries + serialized GO/SpriteRenderer/Sprite/Texture PPtrs. No semantic filename-only associations.','nativePrefix':{'getterRva':'0x5a11984','usageSlotRva':'0xf2db0e8','usageValue':hex(usage),'metadataLiteralIndex':index,'metadataLiteralRecordOffset':offset+index*8,'metadataLiteralDataOffset':pool+start,'value':prefix,'pointerReceipt':json.loads(snap.with_suffix('.bin.json').read_text())},'scopePolicy':{'prefix':'HOK/Common/','authority':'Native CResourcePath cached UI realStandardPaths and exact full64 object-registry matches for all3distinctkeys. No .prefab extension is present in these registry keys.','cachedUIPaths':json.loads((ref/'recovered/runtime-resource-policy/cached-resource-paths.json').read_text()),'qualification':'Active requested icon resource instance was not loaded or invoked; locale/area alternatives remain separate.'},'registrySha256':sha(regraw),'skillConfigSource':utility['skillConfigSource'],'icons':rows,'sourceFiles':sources,'methods':methods,'limits':['Selected static/default icon resources only; no active gameplay selectedspell or hotfix override claimed.','Flash asset identity does not prove universal Flash assignment to nativeUI slot6.','PNG equals full native Texture2D extent; no arbitrary crop, circle mask, material/shader recreation or inferred atlas region.','Output reads APK.6 resources only, including same-APK corrected reconstruction for missing streams.']}
(out/'manifest.json').write_text(json.dumps(browser_safe(report),indent=2,ensure_ascii=False)+'\n');print(json.dumps({'icons':[(r['skillId'],r['png'])for r in rows],'sourceFiles':len(sources)}))
