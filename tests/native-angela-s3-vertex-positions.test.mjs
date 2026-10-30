import test from'node:test';import assert from'node:assert/strict';import{readFile}from'node:fs/promises';import{createHash}from'node:crypto';import{build}from'esbuild';
const bytes=await readFile('public/reference/native-projectiles/angela-s3-vertex-positions.json'),p=JSON.parse(bytes);const b=await build({entryPoints:['src/native-angela-s3-instance.ts'],bundle:true,write:false,platform:'node',format:'esm'}),api=await import(`data:text/javascript;base64,${Buffer.from(b.outputFiles[0].text).toString('base64')}`);
const sourceNativePositions=p.sourceMesh.explicitPreparedNativePositions.flat(),base={sourceRenderModeRaw:4,sourceNativePositions};
test('eight explicit prepared source positions match exact final ARM64 writer on all instance fixtures',()=>{
 assert.equal(api.NATIVE_ANGELA_S3_VERTEX_PROOF.sha256,createHash('sha256').update(bytes).digest('hex'));assert.equal(p.hostFixtures.fixtures.length,8);assert.equal(sourceNativePositions.length,24);
 for(const f of p.hostFixtures.fixtures){const o=api.bakeNativeAngelaS3MeshPositions({...base,sourceNativeMatrix:f.sourceNativeMatrix},'unity-native'),e=f.nativePackedPositionFloat32.flat();for(let i=0;i<24;i++)assert.ok(o.positions[i]===e[i],`float32 writer lane${i}: ${o.positions[i]} != ${e[i]}`);assert.equal(o.instanceMatrixBaked,true);assert.equal(o.nativeCompressedMeshDecodeMatched,false);}
});
test('reflection applies once after native float32 packing; no second matrix or implicit stream admission',()=>{
 const input={...base,sourceNativeMatrix:p.hostFixtures.fixtures[7].sourceNativeMatrix},a=api.bakeNativeAngelaS3MeshPositions(input,'unity-native'),r=api.bakeNativeAngelaS3MeshPositions(input,'reflected-x');
 for(let i=0;i<24;i++)assert.equal(r.positions[i],i%3===0?-a.positions[i]:a.positions[i]);
 assert.equal(p.sourceMesh.nativeCompressedDecodeMatched,false);assert.ok(p.limits.some(x=>x.includes('UV/color')));assert.equal(p.code.rva,'0x1a92e98');assert.ok(p.code.assembly.includes('1a92eb8: fadd v5.4s, v5.4s, v6.4s'));assert.equal(createHash('sha256').update(Buffer.from(p.code.bytesHex,'hex')).digest('hex'),p.code.sha256);
 assert.throws(()=>api.bakeNativeAngelaS3MeshPositions({...input,sourceRenderModeRaw:0},'unity-native'),/mode4/);assert.throws(()=>api.bakeNativeAngelaS3MeshPositions({...input,sourceNativePositions:[0,0,0]},'unity-native'),/24/);assert.throws(()=>api.bakeNativeAngelaS3MeshPositions(input),/coordinate/);
});
