import test from 'node:test';import assert from 'node:assert/strict';import{readFile}from'node:fs/promises';import{build}from'esbuild';
const bundle=await build({entryPoints:['src/native-angela-s3-fixture-geometry.ts'],bundle:true,write:false,platform:'node',format:'esm'});
const{prepareNativeAngelaS3FixtureGeometry}=await import('data:text/javascript;base64,'+Buffer.from(bundle.outputFiles[0].text).toString('base64'));
const proof=JSON.parse(await readFile('public/reference/native-projectiles/angela-s3-vertex-positions.json','utf8'));
test('prepared viewer fixture bakes authenticated source inputs through the host-verified CPU vertex path',()=>{
 const result=prepareNativeAngelaS3FixtureGeometry();
 const host=proof.hostFixtures.fixtures.find(f=>f.sourceNativeMatrix.every((v,i)=>v===result.sourceNativeInstanceMatrix[i]));
 assert.ok(host,'selected complete source matrix has an independent ARM64 position fixture');
 assert.deepEqual([...result.positions],host.nativePackedPositionFloat32.flat());
 assert.equal(result.positions.length,24);assert.equal(result.indices.length,12);assert.equal(result.uv0.length,16);
 for(let i=0;i<8;i++)assert.deepEqual([...result.colors.slice(i*4,i*4+4)],[255,234,223,198]);
 assert.equal(result.objectToWorld,'identity');assert.equal(result.normalizedColor,true);
 assert.equal(result.activeNativeParticleObserved,false);assert.equal(result.nativeCompressedMeshDecodeMatched,true);
});
