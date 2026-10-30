#!/usr/bin/env python3
"""Resolve ordinary runtime head-frame sprite paths, with exact neutral quads."""
import hashlib,json,struct
from pathlib import Path
import UnityPy
from qtsk_db import Database
from export_native_heroes import guid_key,browser_safe
from inventory_unity_volume import enable_volume_variant,load_packaged_type_trees,attach_packaged_type_trees
from UnityPy.export.Texture2DConverter import parse_image_data
from native_ui_nine_slice import patches,render
root=Path(__file__).resolve().parents[2];ref=Path('/Users/teodev/Developer/hok-reference');v=ref/'volume-0';rec=ref/'recovered';out=root/'public/assets/native/kill-notify'
def sha(p):return hashlib.sha256(p.read_bytes()).hexdigest()
b=(rec/'global-metadata-o0.dat').read_bytes();lo,_=struct.unpack_from('<II',b,8);po,_=struct.unpack_from('<II',b,16);slots=struct.unpack('<2Q',(rec/'kill-runtime-frame-path-slots.bin').read_bytes());registry={r.key.hex():bytes(r.value)for r in Database(v/'d9a717596b9b9855.bin').records()};enable_volume_variant();trees=load_packaged_type_trees(v/'7e9a5d098c1ae3fa.bin');cache={}
def source_file(k):
 p=v/(k+'.bin');return p if p.exists()else ref/'volume-0-current'/(k+'.bin')
def load(k):
 if k not in cache:
  e=UnityPy.load(str(source_file(k)));attach_packaged_type_trees(e,trees);cache[k]=next(iter(e.files.values()))
 return cache[k]
def resolve(k,p):
 f=load(k);key=guid_key(f.externals[p['m_FileID']-1].guid)if p['m_FileID']else k;return key,load(key).objects[int(p['m_PathID'])]
frames=[]
for i,(name,literal)in enumerate([('allied',53401),('enemy',53402)]):
 encoded=slots[i];assert encoded>>29==5 and(encoded&0x1fffffff)>>1==literal;n,p=struct.unpack_from('<II',b,lo+literal*8);logical=b[po+p:po+p+n].decode();canonical='HOK/Common/'+logical;key=guid_key(canonical.lower().encode());value=registry[key];k=value[:8].hex();pid=struct.unpack('<q',value[8:])[0];go=load(k).objects[pid].read_typetree();components=[resolve(k,c['component'])for c in go['m_Component']];renderers=[(k,o)for k,o in components if o.type.name=='SpriteRenderer'];assert len(renderers)==1;rk,renderer=renderers[0];spriteRef=renderer.read_typetree()['m_Sprite'];lodproof=None
 if int(spriteRef['m_PathID']):sk,sprite=resolve(rk,spriteRef)
 else:
  lods=[(ck,co,co.read_typetree()['uilodComp'])for ck,co in components if co.type.name=='MonoBehaviour'and'uilodComp'in co.read_typetree()];assert len(lods)==1;lk,lc,lod=lods[0];atlaspath='HOK/Common/'+lod['lod3Path'].removesuffix('.asset');atlaskey=guid_key(atlaspath.lower().encode());atlasvalue=registry[atlaskey];ak=atlasvalue[:8].hex();apid=struct.unpack('<q',atlasvalue[8:])[0];atlas=load(ak).objects[apid].read_typetree();sprites=[resolve(ak,p)for p in atlas['UILodAtlasInfoList']];matches=[(a,o)for a,o in sprites if o.read_typetree()['m_Name']==lod['lod3Name']];assert len(matches)==1;sk,sprite=matches[0];lodproof={'componentPathId':str(lc.path_id),'fields':lod,'atlasCanonicalRegistryPath':atlaspath,'atlasRegistryKey':atlaskey,'atlasRegistryValueHex':atlasvalue.hex(),'atlasFileKey':ak,'atlasPathId':str(apid),'atlasSha256':sha(source_file(ak)),'selection':'Exact source LOD3 atlas-list PPtr and sprite name; active LOD2 choice remains separate.'}
 sd=sprite.read_typetree();tk,texture=resolve(sk,sd['m_RD']['texture']);td=texture.read_typetree();stream=td.get('m_StreamData');streamproof=None
 if stream and stream['path']:
  streamkey=guid_key(('/'+stream['path'].replace('\\','/').lower()).encode());p=source_file(streamkey);raw=p.read_bytes();a,z=stream['offset'],stream['offset']+stream['size'];assert z<=len(raw);image=parse_image_data(raw[a:z],td['m_Width'],td['m_Height'],td['m_TextureFormat'],(2022,3,0,0),13,None,True);streamproof={'key':streamkey,'sha256':sha(p),'offset':a,'size':stream['size']}
 else:image=texture.read().image
 rd=sd['m_RD'];size=(round(sd['m_Rect']['width']),round(sd['m_Rect']['height']));quads,desc=patches({'rect':sd['m_Rect'],'border':sd['m_Border'],'textureRect':rd['textureRect'],'textureRectOffset':rd['textureRectOffset']},size,1,0);filename='runtime-'+name+'-head-frame.png';render(image,size,quads).save(out/filename)
 frames.append({'allied':name=='allied','logicalPath':logical,'metadataLiteralIndex':literal,'registryKey':key,'registryValueHex':value.hex(),'prefab':{'fileKey':k,'pathId':str(pid),'sha256':sha(v/(k+'.bin'))},'sprite':{'fileKey':sk,'pathId':str(sprite.path_id),'sha256':sha(v/(sk+'.bin')),'rect':sd['m_Rect'],'textureRect':rd['textureRect'],'textureRectOffset':rd['textureRectOffset']},'lod':lodproof,'texture':{'fileKey':tk,'pathId':str(texture.path_id),'sha256':sha(source_file(tk)),'stream':streamproof},'png':'/assets/native/kill-notify/'+filename,'sha256':sha(out/filename),'dimensions':size,'quads':quads,'geometry':desc})
report={'schemaVersion':1,'authority':'Exact GetHeadFrameImage predicate, helper constructor literal stores and full64 prefab/Sprite joins.','consumer':{'getterRva':'0x63b9770','alliedStaticOffset':'0x148','enemyStaticOffset':'0x150','literalStoreRvas':['0x63c2a10','0x63c2a20'],'flag':'Attacker m_bSrcAllies / victim m_bVictimAllies independently; ordinary watch=false.','tint':'Selected source CUIImage frame tint is white; no additional frame color setter inferred from name background/text colors.'},'frames':frames,'slotReceipt':json.loads((rec/'kill-runtime-frame-path-slots.bin.json').read_text()),'limits':['Neutral logical Sprite quad with trim padding; inherited CanvasGroup/clip alpha, runtime UI scale and material behavior remain separate.']}
(root/'public/reference/native-kill-notify/frames.json').write_text(json.dumps(browser_safe(report),indent=2)+'\n');print([(f['allied'],f['png'],f['dimensions'])for f in frames])
