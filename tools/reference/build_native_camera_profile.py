#!/usr/bin/env python3
"""Bind a conditional original-code camera profile to packaged scene/table evidence."""
import argparse,hashlib,json,math,struct
from pathlib import Path
p=argparse.ArgumentParser();p.add_argument('--reference',type=Path,default=Path('/Users/teodev/Developer/hok-reference'));a=p.parse_args();root=Path(__file__).resolve().parents[2];ref=a.reference;sha=lambda b:hashlib.sha256(b).hexdigest()
def checked_capture(name):
 f=ref/'android-runtime'/(name+'.bin');b=f.read_bytes();j=json.loads(f.with_suffix('.bin.json').read_text());assert j['sha256']==sha(b);return b,j
scenePath=root/'public/reference/native-scene/config.json';sceneRaw=scenePath.read_bytes();scene=json.loads(sceneRaw);camera=scene['camera'];settings=camera['settings'];chain=camera['serializedCameraTransformChain'];assert all(n['transform']['m_LocalScale']=={'x':1.,'y':1.,'z':1.} for n in chain);assert all(n['transform']['m_LocalRotation']=={'x':0.,'y':0.,'z':0.,'w':1.}for n in chain)
policyPath=root/'public/reference/native-camera/level-table-policy.json';policyRaw=policyPath.read_bytes();policy=json.loads(policyRaw);assert policy['cameraEquivalentForAllMatches']=={'bFixCameraHight':0,'iCameraAdditionHeight':0,'iCameraXOffset':0,'iCameraZOffset':0}
library=ref/'recovered/libil2cpp-valid.so'
assert hashlib.file_digest(library.open('rb'),'sha256').hexdigest()=='b862fcfcd3732eba0bb6e7a7f442d8a175b80524bcccf1193906d13abc6daa86'
with library.open('rb') as f:
 header=f.read(64);phoff=struct.unpack_from('<Q',header,32)[0];entsize,num=struct.unpack_from('<HH',header,54);segments=[]
 for i in range(num):
  f.seek(phoff+i*entsize);t,flags,off,va,pa,filesize,memsize,align=struct.unpack('<IIQQQQQQ',f.read(56))
  if t==1:segments.append((va,off,filesize))
 for name in ['camera-prepare-rate-live','camera-nonuniform-rate-live','camera-start-zoom-live','camera-set-game-settings-live']:
  data,j=checked_capture(name);rva=int(j['address'],16)-0x714e820000;va,off,size=next(s for s in segments if s[0]<=rva<s[0]+s[2]);f.seek(off+rva-va);assert f.read(len(data))==data
keys=json.loads((ref/'recovered/camera-aspect-key-values.json').read_text());assert keys['values']['PAD_Aspect_Ratio']['text']=='1.44' and keys['values']['Default_Open_Camera_Adapt_Ratio']['text']=='1.778'
textSource=Path(keys['source']['file']);textBytes=textSource.read_bytes();assert sha(textBytes)==keys['source']['sha256']
for key,entry in keys['values'].items():
 h=0
 units=key.encode('utf-16-le')
 for i in range(0,len(units),2):h=(31*h+int.from_bytes(units[i:i+2],'little'))&0xffffffffffffffff
 assert hex(h)==entry['hash']
 keyAt,offset=struct.unpack_from('<QI',textBytes,entry['indexByteOffset']);assert keyAt==h and offset==entry['textByteOffset']
 assert textBytes[offset:textBytes.index(0,offset)].decode()==entry['text']
raw,j=checked_capture('camera-table-91-resident');assert sha(raw)=='91b056762abba796ca2a39dee8eff6221b378cf592d8eef3911617a6e86dacc7';assert raw==(ref/'volume-0/d35a73e1a13e5716.bin').read_bytes();stride,count=struct.unpack_from('<II',raw,20);assert stride==8;globalRows=[struct.unpack_from('<II',raw,152+i*8)for i in range(count)];global2502=[v for k,v in globalRows if k==2502];assert global2502==[800]
exponent,=struct.unpack('<d',checked_capture('camera-aspect-exponent-literal')[0]);assert exponent==0.009999999776482582
rateRaw,_=checked_capture('game-settings-camera-rate-statics');rates=struct.unpack_from('<4f',rateRaw,4);assert rates==(1.2000000476837158,1.2000000476837158,1.0,1.2000000476837158)
# This is an export of source inputs and original-code conditional formula, not an observed battle pose.
constants={'verticalFovDegrees':camera['serializedVerticalFovDegrees'],'pitchDegrees':settings['rotation']['defualtRotation']['x'],'defaultZoom':settings['zoom']['defaultZoom'],'minZoom':settings['zoom']['minZoom'],'maxZoom':settings['zoom']['maxZoom'],'additionZoomForSceneFamily':0,'fixedNormalizedZoomRateForSceneFamily':False,'prepareFightAgeZoomRate':1,'rotationOffsetXOriginal':0,'narrowAspectThreshold':1.44,'adaptAspectThreshold':1.778,'adaptPower':exponent,'adaptMaximumExtra':global2502[0]/1000,'baseRates':{'narrowLow':rates[0],'narrowHigh':rates[1],'wideLow':rates[2],'wideHigh':rates[3]},'enclosingSerializedScale':[1,1,1],'verifiedActiveFollowDistance':None}
assert (constants['defaultZoom'],constants['pitchDegrees'],constants['verticalFovDegrees'])==(18,42,30)
artifacts=[]
for n in ['camera-startup-followup.json','camera-system-startup-followup.json','camera-prepare-fight-followup.json','camera-aspect-followup.json','camera-screen-default-followup.json','camera-aspect-arithmetic.json','camera-rotation-offset-getter.json','camera-global-table-loader.json','camera-globe-getter.json']:
 f=ref/'recovered'/n;b=f.read_bytes();artifacts.append({'path':str(f),'sha256':sha(b),'methods':json.loads(b)['methods']})
captures=[]
for n in ['camera-prepare-rate-live','camera-nonuniform-rate-live','camera-start-zoom-live','camera-set-game-settings-live','camera-system-offsets','camera-level-context-offsets','camera-aspect-exponent-literal','camera-narrow-ratio-key-pointer','camera-narrow-ratio-key-string','camera-camera-ratio-key-pointer','camera-camera-ratio-key-string','camera-table-91-pointer','camera-table-91-object','camera-table-91-resident']:
 b,j=checked_capture(n);captures.append({'name':n,'receipt':j,'hex':b.hex() if len(b)<2000 else None})
proof={'schemaVersion':1,'authority':'Packaged scene and table family plus original registered IL2CPP method bodies and bounded passive captures','constants':constants,'sourceSceneSha256':sha(sceneRaw),'levelTablePolicySha256':sha(policyRaw),'aspectConfigStrings':keys,'global2502':{'nativeTableId':91,'sourceKey':'d35a73e1a13e5716','fullResidentSha256':sha(raw),'recordSize':stride,'recordCount':count,'value':800,'nativeGetGlobeValueFallback':0,'coefficient':.8},'staticMethodArtifacts':artifacts,'passiveCaptures':captures,'originalPipeline':['PrepareFight sets AGE rate1, reads levelSwitch.bFixCameraHight and calls SetGameSettingParam with GetUniformZoomRate/GetNonUniformZoomRate/GetFOV/GetRotationOffsetX.','Moba.Start sets currentZoom from source default18; it obtains iCameraAdditionHeight through ICLevelContext index69 and divides by1000.','bFixCameraHight true returns axis rates(1,1,1); selected exactscene family agrees false and addition0.','Normal branch returns isotropic GameSettings rate times AGE rate; screen/device/GM inputs are conditional.','Original rotation offset getter explicitly constructs0; retained enclosing quaternion/scale chain is identity.','Camera local offset is -rotatedForward*(zoom+additionZoom), component-multiplied by rates.'],'limits':['This profile does not observe an active battle camera or identify one unique active MapID.','CameraHeight setting, device feature21 enabling adaptation, high-setting device extra height and GM/hot-update overrides remain explicit inputs.','The retained legal-gate camera-height selection0 is an observation before battle, not a guaranteed active setting.','Browser helper models original code; source static text and live selected ranges are retained, not a target invocation or native execution trace.','Live content may include startup-merged12.1.1.7 assets; selected family tables explicitly match retained12.1.1.6 source.','Float32 intermediate behavior is retained where practical; no rendered pixel parity is claimed.']}
out=root/'public/reference/native-camera/profile.json';out.write_text(json.dumps(proof,indent=2)+'\n');profileSha=sha(out.read_bytes())
module='''// Generated by tools/reference/build_native_camera_profile.py.
export const NATIVE_CAMERA_PROFILE = __CONSTANTS__ as const;
export const NATIVE_CAMERA_PROFILE_SOURCE = __SOURCE__ as const;
/** Original normal-camera branch. Inputs remain explicit until battle settings are observed. */
export function nativeCameraOffset(input: { aspectRatio: number; cameraHeight: 0|1; screenAdaptationEnabled: boolean; highSettingExtraHeight: number; ageZoomRate?: number; gmExtraHeightOverride?: number }) {
  const c=NATIVE_CAMERA_PROFILE, f=Math.fround, aspect=f(input.aspectRatio);
  if (!(aspect>0) || !Number.isFinite(aspect)) throw new Error('Camera aspect must be positive and finite');
  const narrow=aspect<=f(c.narrowAspectThreshold), high=input.cameraHeight!==0;
  const base=narrow?(high?c.baseRates.narrowHigh:c.baseRates.narrowLow):(high?c.baseRates.wideHigh:c.baseRates.wideLow);
  let extra=0;
  if (input.screenAdaptationEnabled && aspect<f(c.adaptAspectThreshold)) {
    const thresholdPower=f(Math.pow(f(c.adaptAspectThreshold),c.adaptPower)), denominator=f(thresholdPower-1), cap=f(c.adaptMaximumExtra);
    const curved=f(f(cap*thresholdPower)/denominator)/Math.pow(Math.max(aspect,1),c.adaptPower)-f(cap/denominator);
    extra=f(Math.min(cap,Math.max(0,curved))+(high?input.highSettingExtraHeight:0));
  }
  if ((input.gmExtraHeightOverride??0)>0) extra=f(input.gmExtraHeightOverride!);
  const rate=f(f(base+extra)*f(input.ageZoomRate??c.prepareFightAgeZoomRate));
  const distance=f((c.defaultZoom+c.additionZoomForSceneFamily)*rate), pitch=c.pitchDegrees*Math.PI/180;
  return { distance, axisRate:rate, offset:{x:0,y:Math.sin(pitch)*distance,z:-Math.cos(pitch)*distance} };
}
'''.replace('__CONSTANTS__',json.dumps(constants,separators=(',',':'))).replace('__SOURCE__',json.dumps({'profileSha256':profileSha,'levelTablePolicySha256':sha(policyRaw),'sceneSha256':sha(sceneRaw)},separators=(',',':')))
(root/'src/native-camera-profile.ts').write_text(module);print(json.dumps({'profile':str(out),'sha256':profileSha,'constants':constants}))
