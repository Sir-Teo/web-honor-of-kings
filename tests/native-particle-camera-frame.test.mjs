import test from'node:test';import assert from'node:assert/strict';import{readFile}from'node:fs/promises';import{build}from'esbuild';import{createHash}from'node:crypto';
const bytes=await readFile('public/reference/native-projectiles/particle-camera-frame.json'),p=JSON.parse(bytes),b=await build({entryPoints:['src/native-particle-camera-frame.ts'],bundle:true,write:false,platform:'node',format:'esm'}),api=await import(`data:text/javascript;base64,${Buffer.from(b.outputFiles[0].text).toString('base64')}`);
const same=(a,b)=>{assert.equal(a.length,b.length);for(let i=0;i<a.length;i++)assert.ok(a[i]===b[i],`${i}: ${a[i]} != ${b[i]}`);};
test('source normalized inverse XYZ and mode1 inverse round trip reproduce native ARM64 fixtures',()=>{
 assert.equal(api.NATIVE_PARTICLE_CAMERA_FRAME_PROOF.sha256,createHash('sha256').update(bytes).digest('hex'));
 for(const f of p.fixtures){const first=api.nativeParticleInverseFrameXYZ(f.inputWorldToCamera);same(first.columns.flat(),f.inverseColumnsXYZ.flat());same(first.translation,f.inverseTranslationXYZ);const second=api.nativeParticleInverseFrameXYZ(f.inverseStorage16);same(second.columns.flat(),f.mode1ReinverseColumnsXYZ.flat());}
});
test('native SIMD fourth lanes are not promoted to an affine matrix or fallback inverse',()=>{
 assert.equal(p.fixtures[0].inverseStorage16[3],1);assert.equal(p.fixtures[0].inverseStorage16[15],-2);assert.equal(p.admitted.opaqueFourthLanes,false);assert.equal(p.admitted.fullWorldGeometry,false);
 assert.throws(()=>api.nativeParticleInverseFrameXYZ(Array(16).fill(0)),/Nondegenerate/);assert.throws(()=>api.nativeParticleInverseFrameXYZ([]),/Explicit/);
});
