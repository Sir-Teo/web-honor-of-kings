import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { build } from 'esbuild';
const bundle=await build({entryPoints:['src/native-camera-profile.ts'],bundle:true,write:false,format:'esm',platform:'node'});
const {NATIVE_CAMERA_PROFILE:c,NATIVE_CAMERA_PROFILE_SOURCE:source,nativeCameraOffset:offset}=await import(`data:text/javascript;base64,${Buffer.from(bundle.outputFiles[0].text).toString('base64')}`);
const digest=(p)=>createHash('sha256').update(readFileSync(p)).digest('hex');
const baseline={aspectRatio:2,cameraHeight:0,screenAdaptationEnabled:false,highSettingExtraHeight:0};
test('camera profile stays bound to source family and geometry ledgers',()=>{
 assert.equal(source.profileSha256,digest('public/reference/native-camera/profile.json'));
 assert.equal(source.levelTablePolicySha256,digest('public/reference/native-camera/level-table-policy.json'));
 assert.equal(source.sceneSha256,digest('public/reference/native-scene/config.json'));
 assert.equal(c.verifiedActiveFollowDistance,null);
});
test('explicit normal wide settings select source distance18 or21.6 and native camera side',()=>{
 const low=offset(baseline),high=offset({...baseline,cameraHeight:1});
 assert.equal(low.distance,18);assert.ok(Math.abs(high.distance-21.6)<1e-5);
 assert.equal(low.offset.x,0);assert.ok(low.offset.y>0&&low.offset.z<0);
 assert.ok(Math.abs(Math.hypot(low.offset.y,low.offset.z)-18)<1e-8);
});
test('source adaptation has a bounded narrow-screen increase and no wider-screen extra',()=>{
 const adapted=(aspectRatio)=>offset({...baseline,aspectRatio,screenAdaptationEnabled:true}).distance;
 assert.ok(adapted(4/3)>offset({...baseline,aspectRatio:4/3}).distance);
 assert.equal(adapted(2),18);assert.ok(adapted(1)<=36.00001);
 let previous=Infinity;
 for(let a=1;a<2;a+=.01){const next=adapted(a);assert.ok(next<=previous+1e-5);previous=next;}
});
test('original AGE scale and positive GM extra remain explicit overrides',()=>{
 assert.equal(offset({...baseline,ageZoomRate:2}).distance,36);
 assert.equal(offset({...baseline,gmExtraHeightOverride:.5}).distance,27);
 assert.throws(()=>offset({...baseline,aspectRatio:0}),/positive/);
});
