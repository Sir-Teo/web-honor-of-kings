import test from'node:test';import assert from'node:assert/strict';import{readFileSync}from'node:fs';import{createHash}from'node:crypto';import{build}from'esbuild';
const p=JSON.parse(readFileSync('public/reference/native-navigation/path-funnel.json')),mesh=JSON.parse(readFileSync('public/reference/native-navigation/solo-primary-native-cache.json'));
const b=await build({stdin:{contents:"export * from './src/native-navigation-path-funnel';",resolveDir:process.cwd(),loader:'ts'},bundle:true,write:false,format:'esm',platform:'node'});const m=await import('data:text/javascript;base64,'+Buffer.from(b.outputFiles[0].text).toString('base64'));
test('ordered source corridor endpoint and funnel output matches520 native fixtures',()=>{
 assert.equal(p.fixtures.length,520);let used=0;for(const f of p.fixtures){const r=m.nativePreparedCorridorFunnel(mesh,f.corridorNodeIds,f.startRawInt3,f.endRawInt3);assert.equal(r.status,'resolved');assert.deepEqual(r.pointsRawInt3,f.result.outputRawInt3);assert.equal(r.usedFunnel,f.result.usedFunnel);assert.deepEqual(r.corridorNodeIds,f.corridorNodeIds);if(r.usedFunnel)used++;}assert.equal(used,364);assert.equal(p.fixtures.filter(f=>f.deliberateMissingPortal).length,20);
});
test('native pre-pruning handedness and signed area funnel matches200 direct portal fixtures',()=>{
 assert.equal(p.leafFixtures.length,200);for(const f of p.leafFixtures){const r=m.nativePreparedPortalFunnel(f.leftRawInt3,f.rightRawInt3);assert.equal(r.status==='resolved',f.result.success);assert.deepEqual(r.pointsRawInt3,f.result.outputRawInt3);}
});
test('parent chain reverses to ordered node IDs and all captured cached centers equal derived centers',()=>{
 assert.equal(p.chainFixtures.length,100);for(const f of p.chainFixtures){assert.deepEqual(f.result.corridorNodeIds,f.inputNodeIds);assert.deepEqual(f.result.centersRawInt3,f.inputNodeIds.map(n=>p.capturedNodeCentersRawInt3[n]));}assert.equal(p.capturedNodeCentersRawInt3.length,1323);for(let n=0;n<1323;n++){const vs=mesh.nodes[n].indices.map(v=>mesh.vertices[v]);assert.deepEqual(p.capturedNodeCentersRawInt3[n],[0,1,2].map(k=>Math.trunc((vs[0][k]+vs[1][k]+vs[2][k])/3)));}
});
test('unsupported frame and corridor inputs remain distinct from source fallback',()=>{
 for(const ids of [[],[-1],[mesh.nodes.length],Array(513).fill(0)])assert.equal(m.nativePreparedCorridorFunnel(mesh,ids,[0,0,0],[0,0,0]).status,'unsupported');assert.equal(m.nativePreparedCorridorFunnel({...mesh,frame:1},[0],[0,0,0],[0,0,0]).status,'unsupported');assert.equal(m.nativePreparedPortalFunnel([[0,0,0]],[]).status,'unsupported');assert.equal(p.admission.nativeSearchAndQueueIntegrated,false);assert.equal(p.admission.nativeBotRequestProducerEstablished,false);assert.equal(p.admission.currentNativePathObserved,false);
});
test('corridor/funnel source and historical dependencies remain byte bound',()=>{
 const sha=b=>createHash('sha256').update(b).digest('hex');for(const d of p.dependencies)assert.equal(sha(readFileSync('public'+d.url)),d.sha256);for(const h of p.helpers)assert.equal(sha(readFileSync(h.path)),h.sha256);for(const c of p.code)assert.equal(sha(Buffer.from(c.bytesHex,'hex')),c.sha256);
});
