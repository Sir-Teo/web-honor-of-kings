#!/usr/bin/env python3
"""Replay receipt-checked passive tutorial camera captures and exact source getter/writer ranges."""
from pathlib import Path
import hashlib,json,struct,math,sqlite3
from elftools.elf.elffile import ELFFile
from capstone import Cs,CS_ARCH_ARM64,CS_MODE_LITTLE_ENDIAN
root=Path(__file__).resolve().parents[2]; rec=Path('/Users/teodev/Developer/hok-reference/recovered'); live=rec/'tutorial-camera-state'
def sha(p): return hashlib.sha256(p.read_bytes()).hexdigest()
def obj(p): return json.loads(p.read_text())
captures={}
def capture(name):
 p=live/(name+'.bin'); j=obj(p.with_suffix('.bin.json')); b=p.read_bytes()
 assert j['pid']==3236 and j['package']=='com.levelinfinite.sgameGlobal.midaspay' and j['length']==len(b) and j['sha256']==hashlib.sha256(b).hexdigest()
 captures[name]={'receipt':j,'bytesHex':b.hex()}; return b
names=['main-camera-bundle','main-camera-bundle-end','main-camera-data-object','main-camera-data-end','native-camera-pointer','native-camera-field-of-view','camera-fov-end','native-camera-lens-fields','camera-lens-end','unity-camera-XR-global','camera-native-transform-header','camera-transform-hierarchy','live-moba-camera-object','moba-camera-end','live-moba-settings','moba-settings-end','live-moba-requirements','moba-requirements-end','requirements-camera-native','requirements-pivot-native','requirements-offset-native','end-requirements-camera-native','end-requirements-pivot-native','end-requirements-offset-native','locktarget-charinfo-link','locktarget-charinfo-classptr','locktarget-charinfo-classhead','locktarget-charinfo-height-window','field-offset-pointer-34903','field-offsets-34903','field-offset-pointer-28522','field-offsets-28522','context-provider-type-cell','context-provider-type-class','context-interface-type-cell','context-interface-type-class','actor-interface-type-cell','actor-interface-type-class']
for name in names: capture(name)
chain=obj(live/'native-camera.json')['chainChildToRoot']
for row in chain:
 for name in [f'camera-transform-record-{row["index"]}',f'camera-transform-end-{row["index"]}',f'camera-transform-parent-{row["index"]}']: capture(name)
 raw=bytes.fromhex(captures[f'camera-transform-record-{row["index"]}']['bytesHex']); end=bytes.fromhex(captures[f'camera-transform-end-{row["index"]}']['bytesHex']); assert raw==end and row['rawHex']==raw.hex()
 assert list(struct.unpack_from('<3f',raw))==row['position'] and list(struct.unpack_from('<4f',raw,16))==row['quaternion'] and list(struct.unpack_from('<3f',raw,32))==row['scale']
 assert struct.unpack('<i',bytes.fromhex(captures[f'camera-transform-parent-{row["index"]}']['bytesHex']))[0]==row['parent']
fov=struct.unpack_from('<f',bytes.fromhex(captures['native-camera-field-of-view']['bytesHex']))[0];lens=bytes.fromhex(captures['native-camera-lens-fields']['bytesHex']); near,far=struct.unpack_from('<2f',lens,0x44); aspect=struct.unpack_from('<f',lens,0xd0)[0]; viewport=list(struct.unpack_from('<4f',lens,0xc)); assert fov==30 and viewport==[0,0,1,1]
assert bytes.fromhex(captures['unity-camera-XR-global']['bytesHex'])==bytes(8)
assert struct.unpack_from('<f',bytes.fromhex(captures['camera-fov-end']['bytesHex']))[0]==fov
assert lens==bytes.fromhex(captures['camera-lens-end']['bytesHex'])
d=bytes.fromhex(captures['main-camera-data-object']['bytesHex']); width,height=struct.unpack_from('<2i',d,0x20);assert (width,height)==(1278,718)
moba=bytes.fromhex(captures['live-moba-camera-object']['bytesHex']);settings=bytes.fromhex(captures['live-moba-settings']['bytesHex']);targetHeight,targetOffsetHeight=struct.unpack_from('<2f',settings,0x20);zoom,addition=struct.unpack_from('<2f',moba,0xa0);rotation=list(struct.unpack_from('<3f',moba,0x1a8)); assert (zoom,addition)==(18,0)
for a,n in [(0x18,4),(0x78,24),(0xa0,8),(0x1a8,20)]:assert moba[a:a+n]==bytes.fromhex(captures['moba-camera-end']['bytesHex'])[a:a+n]
assert settings[0x18:0x28]==bytes.fromhex(captures['moba-settings-end']['bytesHex'])[0x18:0x28]
assert bytes.fromhex(captures['live-moba-requirements']['bytesHex'])==bytes.fromhex(captures['moba-requirements-end']['bytesHex'])
actorInfo=bytes.fromhex(captures['locktarget-charinfo-height-window']['bytesHex']);bulletHeight=struct.unpack_from('<i',actorInfo,0x18)[0]; scale=struct.unpack('<f',struct.pack('<I',0x3a83126f))[0]; f32=lambda x:struct.unpack('<f',struct.pack('<f',x))[0]; assert f32(f32(bulletHeight)*scale)==targetHeight and bulletHeight==1200
schemas={n:obj(live/(n+'.json')) for n in ['moba-fields','Moba_Camera_Settings-fields','Moba_Camera_Requirements-fields','CActorInfo-fields']}
assert next(x for x in schemas['CActorInfo-fields']['fields']if x['name']=='iBulletHeight')['offset']==0xe8
assert next(x for x in schemas['Moba_Camera_Settings-fields']['fields']if x['name']=='targetHeight')['offset']==0x20
code=[]
for binary,ranges in [(rec/'libunity-valid.so',[('nativeCameraFovGetter',0x944190,0x88),('nativeCameraNearFarGetters',0x944088,0xa0),('nativeCameraAspectGetter',0x9448b8,0x24),('nativeCameraRectGetter',0x945fc8,0x2c)]),(rec/'libil2cpp-valid.so',[('normalTargetSetter',0x4812520,0x4b8),('actorCharInfoGetter',0x6842fe0,8)])]:
 with binary.open('rb')as f:
  elf=ELFFile(f); segments=[dict(s.header)for s in elf.iter_segments()if s['p_type']=='PT_LOAD']; cs=Cs(CS_ARCH_ARM64,CS_MODE_LITTLE_ENDIAN)
  for name,rva,length in ranges:
   s=next(s for s in segments if s['p_vaddr']<=rva and rva+length<=s['p_vaddr']+s['p_filesz']); offset=s['p_offset']+rva-s['p_vaddr'];f.seek(offset);b=f.read(length);code.append({'name':name,'binary':str(binary),'binarySha256':sha(binary),'rva':hex(rva),'fileOffset':hex(offset),'length':length,'bytesSha256':hashlib.sha256(b).hexdigest(),'bytesHex':b.hex(),'assembly':[f'{i.address:x}: {i.mnemonic} {i.op_str}'for i in cs.disasm(b,rva)]})
db=sqlite3.connect(rec/'native-method-map.sqlite');interfaces={}
for typ,slot in [('IGameWatchManager',7),('IActorLinker',4)]:
 methods=db.execute('select method_index,name,return_type_index from methods where type_name=? order by method_index',(typ,)).fetchall();interfaces[typ]={'slot':slot,'methodDefinitionIndex':methods[slot][0],'name':methods[slot][1],'returnTypeIndex':methods[slot][2]}
assert interfaces['IGameWatchManager']['name']=='get_IsThirdPersonWatching' and interfaces['IActorLinker']['name']=='get_CharInfo'
actorTable=root/'public/reference/native-actorinfo/hero-actorinfo.json'; heroFields={}
for h in obj(actorTable)['heroes']:
 if h['heroId'] not in [142,166,169]:continue
 xml=root/'public/reference/native-actorinfo'/h['xml'];raw=int(h['fields']['iBulletHeight']['text']);heroFields[str(h['heroId'])]={'iBulletHeight':raw,'normalFollowTargetHeight':f32(f32(raw)*scale),'actorInfoXmlUrl':'/reference/native-actorinfo/'+h['xml'],'xmlSha256':sha(xml),'packagedResourceSha256':h['sha256'],'packagedResourceKey':h['key']}
assert len(heroFields)==3
anchors=obj(live/'anchors.json'); links=obj(live/'requirements-links.json'); anchor=next(x for x in chain if x['index']==1511);pivot=next(x for x in chain if x['index']==1512)
assert anchor['position'][1]==targetHeight and targetOffsetHeight==0
proof={'schema':1,'authority':'Retained passive live onboarding-tutorial observations plus source getter/writer derivation; no target calls or writes','context':{'package':'com.levelinfinite.sgameGlobal.midaspay','pid':3236,'mode':'onboarding tutorial','heroId':169,'assetVersionQualification':'APK12.1.1.6 startup merged12.1.1.7 patch; retained native library identity remains separately checked','unityLoadBias':'0x7176451000','il2cppLoadBias':'0x714e820000','capturesAtomic':False},'anchors':{k:v for k,v in anchors.items()if k!='receipts'},'lens':{'verticalFovDegrees':fov,'near':near,'far':far,'aspect':aspect,'viewportRect':viewport,'cachedRenderSize':[width,height],'renderSizeAspect':width/height,'nativeFieldOffsets':{'fieldOfView':'0x180','near':'0x464','far':'0x468','aspect':'0x4f0','viewportRect':'0x42c'},'xrGlobalIsNull':True},'transform':{'chainChildToRoot':chain,'pivotOffsetLength':math.sqrt(sum(v*v for v in pivot['position'])),'derivedPitchDegrees':2*math.degrees(math.atan2(pivot['quaternion'][0],pivot['quaternion'][3])),'worldPosition':[anchor['position'][i]+pivot['position'][i]for i in range(3)],'qualification':'Identity camera/root and identity anchor rotation/scale make world composition a translation sum; all captured transforms stable at retained end reads.'},'controller':{'mobaCamera':links['mobaCamera'],'settings':links['settings'],'requirements':links['requirements'],'links':links['links'],'lockTarget':links['lockTarget'],'originalFov':struct.unpack_from('<f',moba,0x18)[0],'currentZoomAmount':zoom,'additionZoomAmount':addition,'currentRotation':rotation,'additionRotation':list(struct.unpack_from('<2f',moba,0x1b4)),'targetHeight':targetHeight,'targetOffsetHeight':targetOffsetHeight,'zoomRates':'TssSdtFloat object references retained; not decoded as plain float values.'},'targetHeightWriter':{'method':'Moba_Camera.SetTargetTransform','rva':'0x4812520','fallbackGuard':'Supplied target nonnull, not IGameWatchManager.IsThirdPersonWatching, and target.CharInfo nonnull; source patch override can return before fallback','targetInterface':interfaces['IActorLinker'],'watchInterface':interfaces['IGameWatchManager'],'charInfoGetter':{'method':'ActorLinker.get_CharInfo','rva':'0x6842fe0','fieldOffset':'0x4e8'},'observedCharInfo':'0x703a19e300','charInfoType':'Assets.Scripts.GameLogic.CActorInfo','iBulletHeightOffset':'0xe8','observedIBulletHeight':bulletHeight,'scaleFloat32':scale,'scaleBits':'0x3a83126f','storeRva':'0x48128b8','settingFieldOffset':'0x20','calculatedTargetHeight':f32(f32(bulletHeight)*scale),'qualification':'Shared normal camera target setter, not tutorial-specific code. Live value matches arithmetic, but historical call execution and patch-override outcome are not directly observed.'},'retainedHeroFollowFields':heroFields,'registeredSchemas':schemas,'sourceCode':code,'sourceInputs':{str(p):sha(p)for p in [live/'anchors.json',live/'native-camera.json',live/'requirements-links.json',live/'getters.json',rec/'native-method-map.sqlite',actorTable,root/'public/reference/native-scene/config.json']},'captures':captures,'limits':['One non-atomic tutorial capture does not prove PvP16 active settings or all camera modes.','The packaged scene serializes targetHeight0; observed live targetHeight derives consistently from hero CharInfo.iBulletHeight1200. Serialized value alone is not final runtime height.','No screen/device adaptation, AGE/GM zoom override, camera-follow lerp trajectory or movement input response is proved by this stationary capture.','Camera getter fields and controller fields are distinct; current zoom18 and actual pivot length18.00326218487789 are not bit-identical distance values. Hidden decoded axis rates, native math and follow interpolation are not resolved.','No GPU projection matrix readback, viewport screenshots alignment or pixel parity is claimed.']}
out=root/'public/reference/native-camera/tutorial-state.json';out.parent.mkdir(parents=True,exist_ok=True);out.write_text(json.dumps(proof,indent=2)+'\n');print(out,sha(out))

module=root/'src/native-camera-follow-profile.ts';module.write_text('// Generated by tools/extraction/build_native_tutorial_camera.py.\nexport const NATIVE_HERO_FOLLOW_SOURCE = '+json.dumps({'proofUrl':'/reference/native-camera/tutorial-state.json','proofSha256':sha(out),'scope':'Source normal SetTargetTransform fallback; observed tutorial corroboration; no patch-override or third-person branch parity'},separators=(',',':'))+' as const;\nexport const NATIVE_HERO_FOLLOW_FIELDS = '+json.dumps({'angela':heroFields['142'],'arthur':heroFields['166'],'hou-yi':heroFields['169']},separators=(',',':'))+' as const;\n'+'''/** Source fallback only: third-person watch or absent CharInfo retains the previous setting. */
export function nativeHeroFollowTargetHeight(iBulletHeight: number | null, thirdPersonWatching: boolean, previousTargetHeight: number) {
  if (!Number.isFinite(previousTargetHeight)) throw new RangeError('Finite previous target height required');
  if (thirdPersonWatching || iBulletHeight === null) return previousTargetHeight;
  if (!Number.isInteger(iBulletHeight) || iBulletHeight < -2147483648 || iBulletHeight > 2147483647) throw new RangeError('Signed32 native iBulletHeight required');
  return Math.fround(Math.fround(iBulletHeight) * Math.fround(0.001));
}
''')
