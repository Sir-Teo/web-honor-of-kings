import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
import {build} from 'esbuild';
const b=await build({stdin:{contents:"export * from './src/native-projectile-collision';export * from './src/native-projectile-collision-profile';",resolveDir:process.cwd()},bundle:true,write:false,format:'esm',platform:'node'});
const m=await import('data:text/javascript;base64,'+Buffer.from(b.outputFiles[0].text).toString('base64'));
const proof=JSON.parse(readFileSync('public'+m.NATIVE_PROJECTILE_COLLISION_SOURCE.url));
const sha=b=>createHash('sha256').update(b).digest('hex');
test('pure module pins host emulation and immutable native source proofs',()=>{
 assert.equal(sha(readFileSync('public'+m.NATIVE_PROJECTILE_COLLISION_SOURCE.url)),m.NATIVE_PROJECTILE_COLLISION_SOURCE.sha256);
 for(const d of Object.values(proof.dependencies))assert.equal(sha(readFileSync('public'+d.url)),d.sha256);
 assert.equal(proof.emulation.nativeTargetCalls,0);assert.equal(proof.emulation.observedOrdinarySourceBoxBoundRaw,5656);
 assert.equal(proof.fixtures.length,44);
});
test('all rotated, tangent, corner and signed-width cases match independent exact ARM64 host execution',()=>{
 for(const f of proof.fixtures){
  assert.deepEqual(m.nativeAngelaS1BoxClosestPoint2D(f,f.sphereCenterRaw),f.closestPointRaw,`closest native fixture${f.index}`);
  assert.equal(m.nativeAngelaS1BoxSphere2D(f),f.overlap2D,`overlap native fixture${f.index}`);
 }
});
test('cardinal subset agrees with independent Euclidean rectangle distance for ordinary ranges',()=>{
 const box={boxCenterRaw:{x:1234,z:-4321},rightAxisRaw:{x:1000,z:0},forwardAxisRaw:{x:0,z:1000}};
 for(const x of [-2000,-851,-850,-750,-1,0,1,750,850,851,2000])for(const z of[-2000,-830,-750,0,750,830,2000])for(const radius of[0,1,100,500]){
  const expected=Math.max(Math.abs(x)-750,0)**2+Math.max(Math.abs(z)-750,0)**2<=radius*radius;
  assert.equal(m.nativeAngelaS1BoxSphere2D({...box,sphereCenterRaw:{x:1234+x,z:-4321+z},effectiveSphereRadiusRaw:radius}),expected);
 }
});
test('rejects unadmitted frames/axes and non-native input while preserving narrowphase scope',()=>{
 const f=proof.fixtures[0];
 for(const bad of[-1,.5,Infinity,2147483648])assert.throws(()=>m.nativeAngelaS1BoxSphere2D({...f,effectiveSphereRadiusRaw:bad}),RangeError);
 assert.throws(()=>m.nativeAngelaS1BoxSphere2D({...f,forwardAxisRaw:{x:0,z:1}}),/1000-basis/);
 assert.throws(()=>m.nativeAngelaS1BoxSphere2D({...f,rightAxisRaw:{x:-1000,z:0}}),/1000-basis/);
 assert.throws(()=>m.nativeAngelaS1BoxSphere2D({...f,boxCenterRaw:{x:NaN,z:0}}),/signed32/);
 assert.equal(proof.profile.sourceConfiguredTargetRadiusUsed,false);
});
