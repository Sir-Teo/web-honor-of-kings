#!/usr/bin/env python3
"""Retained effect0→1000 fallback UI sprites and native-width derivatives."""
import hashlib,json,struct
from pathlib import Path
import UnityPy
from qtsk_db import Database
from export_native_heroes import guid_key,browser_safe
from inventory_unity_volume import enable_volume_variant,load_packaged_type_trees,attach_packaged_type_trees
from UnityPy.export.Texture2DConverter import parse_image_data
from native_ui_nine_slice import patches,render
from native_ui_vertex_effects import build,raster
root=Path(__file__).resolve().parents[2];ref=Path('/Users/teodev/Developer/hok-reference');v=ref/'volume-0';rec=ref/'recovered';out=root/'public/assets/native/kill-notify';dest=root/'public/reference/native-kill-notify'
def sha(p):return hashlib.sha256(p.read_bytes()).hexdigest()
def source_file(k):
 p=v/(k+'.bin');return p if p.exists()else ref/'volume-0-current'/(k+'.bin')
registry={r.key.hex():bytes(r.value)for r in Database(v/'d9a717596b9b9855.bin').records()};enable_volume_variant();trees=load_packaged_type_trees(v/'7e9a5d098c1ae3fa.bin');cache={}
def load(k):
 if k not in cache:
  e=UnityPy.load(str(source_file(k)));attach_packaged_type_trees(e,trees);cache[k]=next(iter(e.files.values()))
 return cache[k]
def resolve(k,p):
 f=load(k);key=guid_key(f.externals[p['m_FileID']-1].guid)if p['m_FileID']else k;return key,load(key).objects[int(p['m_PathID'])]
layout=json.loads((dest/'layout.json').read_text());nodes={n['path'].split('/KillNotify_Sub/',1)[-1]:n for n in layout['nodes']}
bindings={'Bg1':[('runtime','KillNotify_Bg',None)],'BlueBg2':[('runtime','KillNotify_Bg_Blue',262),('campRuntime','KillNotify_Bg2/KillNotify_ShangYeHua',None)],'RedBg2':[('runtime','KillNotify_Bg_Red',262),('campRuntime','KillNotify_Bg2/KillNotify_ShangYeHua',None)]}
assets=[]
for name in['Bg1','BlueBg2','RedBg2','BlueBg3','RedBg3','BlueBg4','RedBg4']:
 logical='UGUI/SystemRes/019_Mall/Sprite/KillSkin/1000/'+name;canonical='HOK/Common/'+logical;key=guid_key(canonical.lower().encode());value=registry[key];k=value[:8].hex();pid=struct.unpack('<q',value[8:])[0];go=load(k).objects[pid].read_typetree();components=[resolve(k,c['component'])for c in go['m_Component']];rr=[(a,o)for a,o in components if o.type.name=='SpriteRenderer'];assert len(rr)==1;rk,renderer=rr[0];sk,sprite=resolve(rk,renderer.read_typetree()['m_Sprite']);sd=sprite.read_typetree();tk,texture=resolve(sk,sd['m_RD']['texture']);td=texture.read_typetree();stream=td.get('m_StreamData');streamproof=None
 if stream and stream['path']:
  streamkey=guid_key(('/'+stream['path'].replace('\\','/').lower()).encode());p=source_file(streamkey);raw=p.read_bytes();a,z=stream['offset'],stream['offset']+stream['size'];assert z<=len(raw);image=parse_image_data(raw[a:z],td['m_Width'],td['m_Height'],td['m_TextureFormat'],(2022,3,0,0),13,None,True);streamproof={'key':streamkey,'sha256':sha(p),'offset':a,'size':stream['size']}
 else:image=texture.read().image
 rd=sd['m_RD'];source={'rect':sd['m_Rect'],'border':sd['m_Border'],'textureRect':rd['textureRect'],'textureRectOffset':rd['textureRectOffset']};size=(round(sd['m_Rect']['width']),round(sd['m_Rect']['height']));qs,desc=patches(source,size,1,0);filename='default-skin-'+name+'.png';render(image,size,qs).save(out/filename)
 item={'name':name,'logicalPath':logical,'registryKey':key,'registryValueHex':value.hex(),'prefab':{'fileKey':k,'pathId':str(pid),'sha256':sha(source_file(k))},'sprite':{'fileKey':sk,'pathId':str(sprite.path_id),'sha256':sha(source_file(sk)),**source},'texture':{'fileKey':tk,'pathId':str(texture.path_id),'sha256':sha(source_file(tk)),'stream':streamproof},'sourceSpritePng':'/assets/native/kill-notify/'+filename,'sourceSpritePngSha256':sha(out/filename)}
 for runtimeField,path,width in bindings.get(name,[]):
  n=nodes[path];c=next(c for c in n['components']if c['script']=='CUIImage');d=c['data'];local=n['referenceBounds']['unscaledLocalSize'];size=(width or round(local['x']),round(local['y']));ppu=sd['m_PixelsToUnits']/100*d['m_PixelsPerUnitMultiplier'];qs,desc=patches(source,size,ppu,d['m_Type'],bool(d['m_FillCenter']),bool(d['m_PreserveAspect']));effects=[c for c in n['components']if c['script']in['GradientColor','CUIMirror']];mesh=build(qs,size,d['m_Color'],effects,desc['adjustedBorderLeftBottomRightTop'],0 if desc.get('fallback')=='Simple'else d['m_Type']);fn=('runtime-camp-'if runtimeField=='campRuntime'else'runtime-')+name+'.png';raster(image,size,mesh).save(out/fn);item[runtimeField]={'path':n['path'],'imageSource':c['source'],'rect':n['rect'],'authoredActiveChain':n['activeChain'],'png':'/assets/native/kill-notify/'+fn,'sha256':sha(out/fn),'dimensions':size,'imageType':d['m_Type'],'color':d['m_Color'],'effects':effects,'quads':qs,'geometry':desc,'includesInheritedAlpha':False}
 assets.append(item)
absent=guid_key('hok/common/ugui/systemres/019_mall/sprite/killskin/0/bg1'.encode());assert absent not in registry
report={'schemaVersion':1,'authority':'Source SkinSubView fallback prefix/suffix constants and exact retained full64 Sprite prefab joins.','requestedEffectId':0,'requestedBg1RegistryKey':absent,'requestedBg1AbsentFromRetainedRegistry':True,'fallbackPrefix':'UGUI/SystemRes/019_Mall/Sprite/KillSkin/1000/','sourceLayoutSha256':sha(dest/'layout.json'),'assets':assets,'consumer':{'setKillSkinBgRva':'0x63c6970','skinBgProbeRva':'0x63c6b0c','fallbackRva':'0x63c6b14..b48','mainBg1Target':'m_bg1Image+8 → KillNotify_Sub/KillNotify_Bg, explicitly hidden by PrePlayAni0x63c756c; not the selected visible BG7.','camp2Targets':'m_bgBlueImage+20/m_bgRedImage+10 → KillNotify_Bg_Blue/Red','camp3Targets':'m_bgBlueImage2+28/m_bgRedImage2+18 → KillNotify_Bg_Blue2/Red2','campCompanionTarget':'SetKillSkinBg0x63c6d5c..da4 selects array0/1/2 from honorlevel1/2/3, thus firstbloodlevel1→BlueBg2/RedBg2. SetCampBg0x63c734c and base UseCampBigBgImage0x63c6688=false select m_campBgImage+30 small child KillNotify_Bg2/KillNotify_ShangYeHua; hide big sibling.'},'limits':['Configured effect0 and retained built-in registry only. A loaded external resource override can change resource-existence/fallback selection.','Native Image tint/geometry and chosen small camp-child art are rendered; parent CanvasGroup/animation, mask-child state, source runtime clipping and global UI state remain separate.','Source LOD/camp/default effect selection is explicit and not inferred from color names.']}
(dest/'default-skin.json').write_text(json.dumps(browser_safe(report),indent=2)+'\n');print([(a['name'],a.get('runtime',{}).get('dimensions'),a.get('campRuntime',{}).get('dimensions'))for a in assets])
for name in ['runtime-BlueBg4.png','runtime-RedBg4.png']:
 p=out/name
 if p.exists():p.unlink()
