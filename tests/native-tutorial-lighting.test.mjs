import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
const read=p=>readFileSync(new URL(`../${p}`,import.meta.url));
const p=JSON.parse(read('public/reference/native-lighting/tutorial-state.json'));
const authored=JSON.parse(read('public/reference/native-lighting/main-light-direction.json'));

test('tutorial world and current renderer use the same exact main camera association',()=>{
  assert.equal(p.pipeline.runtimeType,'Yarp.YARenderPipeline');
  assert.equal(p.pipeline.materialSystemInitialized,true);
  assert.ok(p.pipeline.finalFrameId>p.pipeline.initialFrameId);
  assert.equal(p.mainCamera.cameraName,'Main Camera');
  assert.equal(p.mainCamera.camera,'0x70b0422e70');
  assert.equal(p.mainCamera.rendererType,6);
  assert.equal(p.world.sourceBindings.cameraKey,-20904);
  assert.equal(p.world.sourceBindings.cameraRendererBundle,p.mainCamera.bundle);
  assert.equal(p.world.worldData,'0x71723d1e80');
  assert.equal(p.world.volume,'0x703987ad70');
});

test('observed tutorial CPU settings select Gamma/fixed EV0 while GPU state remains qualified',()=>{
  assert.deepEqual(p.world.common,{ColorSpaceMode:0,ColorSpaceName:'Gamma',ScreenPercentage:1});
  assert.deepEqual(p.world.exposure,{Mode:0,ModeName:'Fixed',ExposureValue:0,LegacyExposureColor:[1,1,1,1]});
  assert.equal(p.world.commonSetting.type.name,'CommonSetting');
  assert.equal(p.world.exposureSetting.type.name,'ExposureSetting');
  assert.deepEqual(p.sourcePredictedGlobals.g_ExposureScale,[0,0,0,-1]);
  assert.equal(p.sourcePredictedGlobals.g_ColorMatrixColumnMajor[15],-1);
  assert.ok(p.limits.some(x=>/not direct.*GPU uniform/.test(x)));
});

test('live selected dominant light is the exact current CustomLighting proxy',()=>{
  assert.equal(p.lighting.YALightProxy,p.lighting.worldDominantLight);
  assert.equal(p.lighting.YALightProxy,'0x71d3f0a330');
  assert.equal(p.lighting.runtimeClass,'CustomLighting');
  assert.equal(p.lighting.baseClass,'UnityService.Rendering.Lighting.CustomLighting');
  assert.equal(p.lighting.PropertyIDGenerated,true);
  assert.equal(p.lighting.isAutoStartLighting,true);
  assert.equal(p.lighting.MainLightDirID,1085);
});

test('actual tutorial transform and light values corroborate the authored HIGH profile',()=>{
  assert.equal(p.lighting.liveQuaternionBitsEqualAuthoredHigh,true);
  assert.equal(p.lighting.liveHeroLightingFieldsEqualAuthoredHigh,true);
  const [child,parent]=p.lighting.transformChainChildToRoot;
  assert.equal(child.parent,parent.index);assert.equal(parent.parent,-1);
  assert.deepEqual(child.quaternion,authored.arithmetic.authoredNormalizedQuaternion);
  assert.deepEqual(parent.quaternion,[0,0,0,1]);assert.deepEqual(parent.scale,[1,1,1]);
  assert.deepEqual(p.sourcePredictedGlobals._MainLightDir,authored.arithmetic.authoredMainLightDir);
  assert.deepEqual(p.sourcePredictedGlobals._HeroMainLightColor,[1.25,1.0937501192092896,0.7887500524520874,0]);
});

test('tutorial evidence retains code equivalence and separates patched runtime from original package',()=>{
  assert.equal(p.code.length,11);assert.ok(p.code.every(x=>x.runtimeMatchesSource));
  assert.match(p.runtimeQualification,/patch7/);assert.equal(p.originalSourceApkVersion,'12.1.1.6');
  assert.equal(p.capturePeriod.nonAtomic,true);
  assert.ok(p.retainedReadReceipts.length>60);
  for(const ref of p.references)assert.equal(ref.sha256,createHash('sha256').update(read(ref.path)).digest('hex'));
  assert.ok(p.limits.some(x=>x.includes('other cameras')));
});
