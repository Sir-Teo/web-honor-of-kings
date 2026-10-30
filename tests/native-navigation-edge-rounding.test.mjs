import test from'node:test';import assert from'node:assert/strict';import{readFileSync}from'node:fs';import{createHash}from'node:crypto';import{build}from'esbuild';
const p=JSON.parse(readFileSync('public/reference/native-navigation/edge-rounding.json')),mesh=JSON.parse(readFileSync('public/reference/native-navigation/solo-primary-native-cache.json'));
const b=await build({stdin:{contents:"export * from './src/native-navigation-edge-rounding';",resolveDir:process.cwd(),loader:'ts'},bundle:true,write:false,format:'esm',platform:'node'});const m=await import('data:text/javascript;base64,'+Buffer.from(b.outputFiles[0].text).toString('base64'));
test('final rational repair matches360 native leaves across all three outcomes',()=>{
 assert.equal(p.fixtures.length,360);const stages={};for(const f of p.fixtures){const tri=mesh.nodes[f.nodeIndex].indices.map(i=>mesh.vertices[i]),r=m.nativeNavFinalEdgeRounding(tri,f.currentRawInt3,f.edgeStartRawInt3,f.edgeEndRawInt3,f.signedOriginalTravel);assert.deepEqual(r.pointRawInt3,f.result.pointRawInt3);assert.deepEqual(r.offsetBounds,f.result.offsetBounds);stages[r.stage]=(stages[r.stage]??0)+1;}assert.deepEqual(stages,{current:87,rational:192,expanded:81});
});
test('source signed quotient bounds include exact and negative products without nearest rounding',()=>{
 assert.deepEqual(m.nativeNavRationalOffsetBounds(3,1000n,1000n),[3,4]);assert.deepEqual(m.nativeNavRationalOffsetBounds(-3,1000n,1000n),[-4,-3]);assert.deepEqual(m.nativeNavRationalOffsetBounds(-1,1n,1000n),[-1,0]);assert.deepEqual(m.nativeNavRationalOffsetBounds(0,1n,0n),[0,1]);
});
test('leaf and dependency bytes are pinned while whole resolver integration remains separate',()=>{
 assert.equal(p.admission.finalRationalBoundsAndOrderedRepairLeafPorted,true);for(const k of ['fullResolverIntegrationChanged','precedingFailureObservedInCurrentNativeExecution','flashProjectionEstablished','gameChangesMade'])assert.equal(p.admission[k],false);
 const sha=b=>createHash('sha256').update(b).digest('hex');for(const d of p.dependencies)assert.equal(sha(readFileSync('public'+d.url)),d.sha256);for(const h of p.helpers)assert.equal(sha(readFileSync(h.path)),h.sha256);for(const c of p.code)assert.equal(sha(Buffer.from(c.bytesHex,'hex')),c.sha256);
});
