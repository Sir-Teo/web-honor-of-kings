import test from'node:test';import assert from'node:assert/strict';import{readFile}from'node:fs/promises';import{createHash}from'node:crypto';import{build}from'esbuild';
const bytes=await readFile('public/reference/native-projectiles/particle-mode1-size-clip.json'),p=JSON.parse(bytes),b=await build({entryPoints:['src/native-particle-mode1-size-clip.ts'],write:false,bundle:true,platform:'node',format:'esm'}),api=await import(`data:text/javascript;base64,${Buffer.from(b.outputFiles[0].text).toString('base64')}`);
test('perspective clipping coefficients reproduce exact native source stage fixtures',()=>{
 assert.equal(api.NATIVE_PARTICLE_MODE1_SIZE_CLIP_PROOF.sha256,createHash('sha256').update(bytes).digest('hex'));
 for(const v of p.coefficientFixtures)assert.deepEqual(api.nativeParticlePerspectiveSizeClipCoefficients({...v.input,orthographic:false}),v.coefficients);
});
test('source width clips near particles, enlarges minimum-size particles, and applies guard100',()=>{
 for(const v of p.clipFixtures){const out=api.nativeParticleMode1HalfSize(v.input);assert.equal(out.ratio,v.ratio);assert.equal(out.halfSizeX,v.halfSizeX);assert.equal(out.selectedCameraObserved,false);}
 assert.equal(api.nativeParticleMode1HalfSize(p.clipFixtures[0].input).inactive,true);
 assert.equal(api.nativeParticleMode1HalfSize(p.clipFixtures[1].input).inactive,false);
 assert.equal(api.nativeParticleMode1HalfSize(p.clipFixtures[5].input).sourceGuardVisible,false);
});
test('orthographic or missing typed camera inputs are not silently supplied',()=>{
 assert.throws(()=>api.nativeParticlePerspectiveSizeClipCoefficients({...p.coefficientFixtures[0].input,orthographic:true}),/perspective/);
 assert.throws(()=>api.nativeParticlePerspectiveSizeClipCoefficients({...p.coefficientFixtures[0].input,orthographic:false,farClip:0}),/positive/);
 assert.throws(()=>api.nativeParticleMode1HalfSize({...p.clipFixtures[0].input,coefficients:[]}),/Explicit/);
 assert.equal(p.cameraParams.worldWidthAtFar.customProjectionBranchUntraced,true);assert.equal(p.admitted.liveCameraParams,false);
});
