import test from'node:test';import assert from'node:assert/strict';import{readFileSync}from'node:fs';import{createHash}from'node:crypto';import{build}from'esbuild';
const p=JSON.parse(readFileSync('public/reference/native-navigation/prepared-same-mesh-path.json')),mesh=JSON.parse(readFileSync('public/reference/native-navigation/solo-primary-native-cache.json'));
const b=await build({stdin:{contents:"export * from './src/native-navigation-path-search';export * from './src/native-navigation-path-mesh-profile';",resolveDir:process.cwd(),loader:'ts'},bundle:true,write:false,format:'esm',platform:'node'});const m=await import('data:text/javascript;base64,'+Buffer.from(b.outputFiles[0].text).toString('base64'));
test('whole prepared native search matches every admitted corridor and visited record',()=>{
 assert.equal(p.fixtures.length,128);let admitted=0,rejected=0;for(const f of p.fixtures){const r=m.nativePreparedSameMeshSearch(mesh,f.startRawInt3,f.targetRawInt3);if(!f.pointEndpointsAdmitted){assert.equal(r.status,'unsupported');assert.equal(r.reason,'endpoint-point-query-not-admitted');rejected++;continue;}assert.equal(r.status,'resolved');assert.deepEqual(r.corridorNodeIds,f.search.corridorNodeIds);assert.equal(r.expandedCount,f.search.expandedCount);assert.equal(r.pathLayerFlags,f.search.pathLayerFlags);assert.deepEqual(r.records,f.search.records);admitted++;}assert.equal(admitted,124);assert.equal(rejected,4);
});
test('source search corridors feed exact native endpoint/portal/funnel output through runtime profile',()=>{
 assert.equal(m.NATIVE_PREPARED_PATH_MESH.nodes.length,1323);for(let n=0;n<mesh.nodes.length;n++){assert.deepEqual(m.NATIVE_PREPARED_PATH_MESH.nodes[n].neighborRawCostBits,mesh.nodes[n].neighborRawCostBits);assert.deepEqual(m.NATIVE_PREPARED_PATH_MESH.nodes[n].neighbors,mesh.nodes[n].neighbors);}
 for(const f of p.fixtures.filter(f=>f.pointEndpointsAdmitted)){const r=m.nativePreparedSameMeshPath(m.NATIVE_PREPARED_PATH_MESH,f.startRawInt3,f.targetRawInt3);assert.equal(r.status,'resolved');assert.deepEqual(r.pointsRawInt3,f.funnel.outputRawInt3);assert.equal(r.usedFunnel,f.funnel.usedFunnel);}
});
test('unadmitted point, mode and frame requests report unsupported rather than guessed fallback',()=>{
 assert.equal(m.nativePreparedSameMeshPath(mesh,[100001,0,0],[0,0,0]).status,'unsupported');assert.equal(m.nativePreparedSameMeshSearch(mesh,[13714,0,-15520],[19190,0,-15253],129,1).reason,'nonzero-camp-tag-needs-node24-profile');assert.equal(m.nativePreparedSameMeshSearch(mesh,[13714,0,-15520],[19190,0,-15253],1).status,'unsupported');assert.equal(m.nativePreparedSameMeshPath({...mesh,localTransform:true},[13714,0,-15520],[19190,0,-15253]).status,'unsupported');
 for(const k of ['currentNativeQueryObserved','nativeBotRequestProducerEstablished','arbitraryPooledRequestDefaultsEstablished','otherMeshOrFramePorted','wholeActorPathFollowerPorted','gameChangesMade'])assert.equal(p.admission[k],false);
});
test('whole path source, helper and historical dependency hashes stay pinned',()=>{
 const sha=b=>createHash('sha256').update(b).digest('hex');for(const d of p.dependencies)assert.equal(sha(readFileSync('public'+d.url)),d.sha256);for(const h of p.helpers)assert.equal(sha(readFileSync(h.path)),h.sha256);for(const c of p.code)assert.equal(sha(Buffer.from(c.bytesHex,'hex')),c.sha256);
});
