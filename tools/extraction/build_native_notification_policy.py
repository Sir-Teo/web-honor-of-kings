#!/usr/bin/env python3
"""Bind retained native notification IDs, table, layouts, clips and English text."""
import hashlib,json,struct
from pathlib import Path
from decode_localization_table import text_index
root=Path(__file__).resolve().parents[2];ref=Path('/Users/teodev/Developer/hok-reference');rec=ref/'recovered';dest=root/'public/reference/native-kill-notify'
def sha(p):return hashlib.sha256(p.read_bytes()).hexdigest()
def read(p):return json.loads(p.read_text())
source=ref/'volume-0/484b54139ab7778c.bin';assert source.read_bytes()==(rec/'kill-notify-table706-resident.bin').read_bytes()
obj=(rec/'kill-notify-table706-object.bin').read_bytes();assert struct.unpack_from('<I',obj,0x20)[0]==706 and struct.unpack_from('<I',obj,0x38)[0]==source.stat().st_size
layout=read(rec/'kill-notify-tdr-layout.json')['layouts'][0];assert list(struct.unpack('<16i',(rec/'kill-notify-fieldoffsets.bin').read_bytes()))==[f['offset']+8 for f in layout['fields']]
rows=read(rec/'kill-notify-tdr-rows.json')['ResBattleKillNotifyInfo'];assert rows['sourceSha256']==sha(source)
index,localization=text_index(ref/'localization/volume-2000000000/3cd364534e742e9d.bin')
form=read(dest/'layout.json');anims=read(dest/'animations.json');clips={c['name']:c for a in anims['animations']if a['gameObjectName']=='KillNotify_Sub'for c in a['clips']}
metadata=(rec/'global-metadata-o0.dat').read_bytes();fo,_=struct.unpack_from('<II',metadata,96);fd,fl=struct.unpack_from('<II',metadata,64);do,_=struct.unpack_from('<II',metadata,72);defaults={i:(t,p)for i,t,p in struct.iter_unpack('<iii',metadata[fd:fd+fl])}
def uint(p):
 x=metadata[p];p+=1
 if x<128:return x,p
 if x<192:return((x&63)<<8)|metadata[p],p+1
 if x<224:return((x&31)<<24)|(metadata[p]<<16)|(metadata[p+1]<<8)|metadata[p+2],p+3
 if x==240:return struct.unpack_from('<I',metadata,p)[0],p+4
 raise ValueError('Unsupported selected enum encoding')
selected=[(267405,1,'firstBlood'),(267406,2,'ordinaryKill'),(267421,21,'towerDestroyed'),(267437,3103,'welcome'),(267438,3104,'minionsCountdown3'),(267439,3105,'minionsCountdown5'),(267440,3106,'minionsSpawned')];notifications=[]
for fi,expected,kind in selected:
 _,di=defaults[fi];v,end=uint(do+di);value=(-(v>>1)-1 if v&1 else v>>1);assert value==expected
 row=next(r for r in rows['rows']if r['dwID']==value);clip=clips[row['strIdNotifyAnimName']['text']];names={}
 for field in ['strIdReplaceContent','strIdReplaceContentObRed','strIdReplaceContentObBlue']:
  sid=int(row[field]['idHex'],16);assert sid in index;names[field]={'idHex':row[field]['idHex'],**index[sid]}
 notifications.append({'kind':kind,'nativeId':value,'enumFieldIndex':fi,'enumMetadataByteOffset':do+di,'enumEncodedHex':metadata[do+di:end].hex(),'row':row,'english':names,'animationName':clip['name'],'sourceClip':clip['source'],'clipDurationSeconds':clip['decoded']['duration'],'clipSampleRate':clip['decoded']['sample_rate']})
hudpath=root/'public/reference/native-hud-layout/layout.json';hud=read(hudpath);presets=[]
for profile in hud['profiles']:
 for f in profile['data'].get('formDataList',[]):
  if f['setting']['formName']!='Form_Battle_Part_KillNotify':continue
  for n in f['nodeDataList']:
   if n['setting']['sourceWidgetName']=='KillNotify_New':presets.append({'name':profile['name'],'source':profile['source'],'payloadSha256':profile['payloadSha256'],'node':n})
system=next(p for p in presets if p['name']=='CustomLayoutSystemPreset');point=system['node']['anchoredPosition'];assert abs(point['x'])<1e-6
node=next(n for n in form['nodes']if n['path'].endswith('/Center/KillNotify_New'));assert node['rect']['m_AnchorMin']==node['rect']['m_AnchorMax']=={'x':.5,'y':1.0}
assert node['rect']['m_Pivot']=={'x':.5,'y':.5};size=node['rect']['m_SizeDelta'];assert size=={'x':410.0,'y':92.0}
codes=[]
for filename in ['kill-notify-consumers-annotated.json','kill-notify-timing-annotated.json','kill-notify-config-annotated.json','kill-notify-refresh-annotated.json','kill-notify-table-consumer-annotated.json','kill-notify-table-find.json','kill-notify-preset.json']:
 codes.extend(read(rec/filename)['methods'])
captures=[]
for name in ['kill-notify-table706-pointer','kill-notify-table706-object','kill-notify-table706-resident','kill-notify-fieldoffset-pointer','kill-notify-fieldoffsets','kill-notify-config-literal-slots-correct','kill-notify-max-count-literal','kill-notify-hide-time-literal']:
 p=rec/(name+'.bin');receipt=read(p.with_suffix('.bin.json'));assert sha(p)==receipt['sha256'];captures.append({'name':name,'receipt':receipt,'hex':p.read_bytes().hex()if p.stat().st_size<100 else None})
# These actual compact managed Strings have an8-byte header, length+8, UTF16+12.
for filename,text in [('kill-notify-max-count-literal','KN_HideTime'),('kill-notify-hide-time-literal','KN_MaxCount')]:
 raw=(rec/(filename+'.bin')).read_bytes();length=struct.unpack_from('<I',raw,8)[0];assert raw[12:12+length*2].decode('utf-16-le')==text
timing=read(rec/'kill-notify-timing-text.json')
report={'schemaVersion':1,'authority':'Retained APK layout, exact native table706 full-resident match, registered ARM64 consumers, packaged legacy clips and exact English text index. No live battle banner observed.','sourceForm':read(dest/'form-selection.json'),'sourceTable':{'nativeId':706,'key':source.stem,'sha256':sha(source),'bytes':source.stat().st_size,'recordSize':112,'recordCount':135,'fullResidentEquality':True,'runtimeFieldOffsetsBias':8,'fields':layout['fields'],'arrayIdentityReceipts':['/reference/native-equipment/energy-factory.json','/reference/native-equipment/boot-effects.json','/reference/native-equipment/profile.json'],'pointerArrayBase':'0x73237fa6a0','selectedPointerAddress':'0x73237fbcb0'},'localizationSource':localization,'notifications':notifications,'placement':{'referenceResolution':{'width':1136,'height':640},'sourceNode':node,'presets':presets,'presetSourceLayoutSha256':sha(hudpath),'systemPresetReferenceTopLeft':{'x':1136*.5+point['x']-size['x']/2,'y':-point['y']-size['y']/2,'width':size['x'],'height':size['y']},'consumer':'KillNotifyView.OnPresetUpdate0x63cab84 delegates viewroot+8 to preset updater; active user preset selection remains qualified.','scalePolicy':'CUIForm fullScreenBG0 uses fit minimum ratio; initialized logical root expands to viewport/scale. Center anchor stretches and banner top-center anchor remains source-defined.'},'timing':{'configText':timing,'getAnimationTimeRva':'0x63b8354','fallback':'s_hideTime at static+0x84; initial3500, LoadConfig reads KN_HideTime3000 via CTextManager.GetText/Int32.TryParse. Dictionary hit returns per-type AnimationTime instead.','animationSpeedRva':'0x63b68bc','queueConsumerRva':'0x63bdeb8 -> GetAnimationTime -> CNotifyMgr.AddNotify','qualification':'Clip duration is source animation time at speed1, not an unconditional queue/display timeout. Per-type priority/duration/speed attributes, active speed changes and exclusive variants require their own binding.'},'code':codes,'captures':captures,'limits':['Source notification kinds remain separate. Native ordinary kill2 and tower21 share Common_2Head animation, but texts and actor/object heads differ; startup messages use Common_Tips.','Killer/victim identity, camp colors, tower-specific portrait/icon, alternate LOD/exclusive presentation and background selection are runtime data and not inferred from serialized art names.','CanvasGroup and clip property tracks must be composed with image art; canonical PNGs exclude inherited alpha and custom material shaders.','Initial wrong literal-slot capture at0x715da66278 was discarded. Corrected capture0x715dacb270 and compactString length+8/UTF16+12 are asserted.']}
(dest/'policy.json').write_text(json.dumps(report,indent=2)+'\n')
small={'proofUrl':'/reference/native-kill-notify/policy.json','proofSha256':sha(dest/'policy.json'),'referenceResolution':report['placement']['referenceResolution'],'bannerSize':size,'systemPresetAnchoredPosition':point,'notifications':[{'kind':n['kind'],'nativeId':n['nativeId'],'text':n['english']['strIdReplaceContent']['text'],'animationName':n['animationName'],'sourceClipDurationSeconds':n['clipDurationSeconds']}for n in notifications],'limits':report['limits']+['Timing helpers expose source clip duration only; no generic toast lifetime is imposed.']}
module='''// Generated retained-source notification policy; dynamic variants and queue timing remain qualified.
export const nativeNotificationPolicy = POLICY as const;
export function nativeNotificationById(id: number) {
  return nativeNotificationPolicy.notifications.find(n => n.nativeId === id);
}
/** Source system preset with fullScreenBG=0 fit; no user layout override or animation applied. */
export function nativeNotificationBannerRect(viewport: {width:number;height:number}) {
  const scale=Math.min(viewport.width/1136,viewport.height/640);
  return {x:viewport.width/2-205*scale,y:(113.70001220703125-46)*scale,width:410*scale,height:92*scale,scale};
}
'''.replace('POLICY',json.dumps(small,indent=2));(root/'src/native-notification-policy.ts').write_text(module);print([(n['nativeId'],n['animationName'],n['clipDurationSeconds'])for n in notifications])
prefix='Form_Battle_Part_KillNotify/Center/KillNotify_New/KillNotify_Sub';keep={'KillNotify_Bg','KillNotify_Bg_Blue','KillNotify_Bg_Red','KillerHead','KillerHead/KillerImg','VictimHead','VictimHead/VictimImg','KillerHead_Frame','VictimHead_Frame','Txt_Img','Red_Trail'}
selectedNodes=[]
for n in form['nodes']:
 if not(n['path']==prefix or n['path'].startswith(prefix+'/')):continue
 relative=n['path'][len(prefix):].lstrip('/')
 if relative not in keep and not any(c['script']in['Text','Text2']for c in n['components'])and relative!='':continue
 selectedNodes.append({'relativePath':relative,**n})
headpath=dest/'heads.json';headproof=read(headpath)
render={'schemaVersion':1,'policySha256':sha(dest/'policy.json'),'sourceLayoutSha256':sha(dest/'layout.json'),'headsProofSha256':sha(headpath),'form':form['forms'][0],'placement':{'referenceResolution':small['referenceResolution'],'systemPresetAnchoredPosition':point,'size':size},'animationRoot':prefix,'nodes':selectedNodes,'clips':[clips[x]for x in['Common_2Head','Common_Tips']],'images':read(root/'public/assets/native/kill-notify/manifest.json')['images'],'heads':[{'heroId':h['heroId'],'selectedSkinId':h['selectedSkinId'],'png':h['sourceRectPng'],'sha256':h['sourceRectPngSha256'],'sourceSprite':h['sprite']}for h in headproof['heads']],'notifications':small['notifications'],'dynamicHeadPlacement':{'sourceRva':'0x63ceba8','formula':'If cached BGwidth!=0 and adjustFlag=true: x=(BGwidth*.5-2), negated for killer; otherwise cached authored head x. Updates head and frame; optional victim secondary node x+1.','selectedTableBGWidth':262,'selectedMagnitudeWhenAdjustFlagTrue':129,'qualification':'Caller adjustment flag and native name/background branch selection are not asserted here. Raw authored coordinates are separately retained.'},'limits':report['limits']+['Selected raw authored nodes and exact sampled clips are render inputs, not a complete runtime renderer. RefreshNotify may resize backgrounds, reposition heads, choose text nodes, set colors and select exclusive systems.','Native English strings are exact, but the ordinary runtime iTextAtlas/text-node selection and camp-color setter must be applied before claiming full text presentation parity.','Source normal queue uses level-frame NotifyMgr and runtime animation speed. Source clip length at speed1 must not be promoted to a universally fixed hide timer.']}
runtimePath=dest/'runtime-policy.json'
if runtimePath.exists():
 render['ordinaryRuntimePolicy']={'url':'/reference/native-kill-notify/runtime-policy.json','sha256':sha(runtimePath)}
 render['dynamicHeadPlacement']['qualification']='Ordinary call path now proved TRUE after PlayBasicKillNotify; exact runtime-policy.json supersedes the earlier unresolved flag. Other variants remain explicit.'
 render['limits'].append('Ordinary effect0/non-observer text/background/head/queue closure is in runtime-policy.json; earlier broad gaps do not imply those selected branches remain unresolved.')
(dest/'render-profile.json').write_text(json.dumps(render,indent=2)+'\n')
