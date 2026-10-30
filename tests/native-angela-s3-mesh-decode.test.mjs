import test from'node:test';import assert from'node:assert/strict';import{readFile}from'node:fs/promises';import{createHash}from'node:crypto';import{build}from'esbuild';
const bytes=await readFile('public/reference/native-projectiles/angela-s3-mesh-decode.json'),p=JSON.parse(bytes),vertices=JSON.parse(await readFile('public/reference/native-projectiles/angela-s3-vertex-positions.json','utf8'));
const b=await build({entryPoints:['src/native-angela-s3-mesh-decode.ts'],bundle:true,write:false,platform:'node',format:'esm'}),api=await import(`data:text/javascript;base64,${Buffer.from(b.outputFiles[0].text).toString('base64')}`);
test('fixed-source packed decode matches every native ARM64 output bit',()=>{
 assert.equal(api.NATIVE_ANGELA_S3_MESH_DECODE_PROOF.sha256,createHash('sha256').update(bytes).digest('hex'));const a=api.decodeNativeAngelaS3MainMeshPositions(),words=new Uint32Array(a.buffer);
 assert.deepEqual([...words],p.hostFixture.decodedFloat32Words);assert.equal(Buffer.from(a.buffer).toString('hex'),p.hostFixture.decodedBytesHex);assert.equal(a.length,24);
 assert.equal(p.source.packedVertices.m_BitSize,16);assert.equal(p.source.packedVertices.m_NumItems,24);assert.equal(p.source.packedVertices.m_Data.length,48);assert.equal(p.source.ordinaryVertexPositionChannelDimension,0);
 const raw=Buffer.from(p.source.packedBytesHex,'hex');assert.deepEqual(Array.from({length:24},(_,i)=>raw.readUInt16LE(i*2)),p.source.quantizedUInt16);
 assert.equal(p.previousPreparedComparison.sameAfterFloat32Rounding,true);assert.equal(p.admitted.originalEightSourcePositionsNativeDecoderMatched,true);assert.equal(p.admitted.arbitraryPackedInputDecoder,false);assert.equal(p.admitted.liveMeshBytesObserved,false);
});
test('source decoder composes with exact final CPU writer; reflection only follows decoded/native arithmetic',()=>{
 for(const f of vertices.hostFixtures.fixtures){const o=api.bakeSourceNativeAngelaS3MainMeshPositions(f.sourceNativeMatrix,'unity-native');assert.deepEqual([...o.positions],f.nativePackedPositionFloat32.flat());assert.equal(o.nativeCompressedMeshDecodeMatched,true);assert.equal(o.instanceMatrixBaked,true);assert.equal(o.sourceMeshIdentity,p.source.identity);}
 const matrix=vertices.hostFixtures.fixtures[7].sourceNativeMatrix,a=api.bakeSourceNativeAngelaS3MainMeshPositions(matrix,'unity-native'),r=api.bakeSourceNativeAngelaS3MainMeshPositions(matrix,'reflected-x');for(let i=0;i<24;i++)assert.equal(r.positions[i],i%3===0?-a.positions[i]:a.positions[i]);
 const a0=api.decodeNativeAngelaS3MainMeshPositions();a0.fill(99);assert.notEqual(api.decodeNativeAngelaS3MainMeshPositions()[0],99);
});
test('source decoder arithmetic preserves double FMA and named serialized-field receipts',()=>{
 const decoder=p.code.find(x=>x.name==='packed float decoder');assert.ok(decoder.assembly.includes('e33a24: fmadd d1, d2, d0, d1'));assert.ok(decoder.assembly.includes('e33a28: fcvt s1, d1'));
 assert.deepEqual(Object.values(p.fieldBindings.literalNames).sort(),['m_BitSize','m_Data','m_NumItems','m_Range','m_Start']);
 assert.equal(p.fieldBindings.nativeOffsets.m_Range,'0x4');assert.equal(p.fieldBindings.nativeOffsets.m_Start,'0x8');assert.equal(p.fieldBindings.nativeOffsets.m_BitSize,'0xc');
 for(const c of p.code)assert.equal(createHash('sha256').update(Buffer.from(c.bytesHex,'hex')).digest('hex'),c.sha256);
});
