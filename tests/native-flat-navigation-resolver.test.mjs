import test from 'node:test';import assert from 'node:assert/strict';import {readFileSync} from 'node:fs';import {createHash} from 'node:crypto';import {build} from 'esbuild';
const p=JSON.parse(readFileSync('public/reference/native-navigation/flat-resolver.json'));const mesh=JSON.parse(readFileSync('public/reference/native-navigation/solo-primary-native-cache.json'));
const b=await build({stdin:{contents:"export * from './src/native-flat-navigation-resolver';export * from './src/native-flat-navigation-mesh-profile';",resolveDir:process.cwd(),loader:'ts'},bundle:true,write:false,format:'esm',platform:'node'});const m=await import('data:text/javascript;base64,'+Buffer.from(b.outputFiles[0].text).toString('base64'));
test('native flat resolver matches656 whole ARM64 cases including160 sequential state updates',()=>{
 assert.equal(p.fixtures.length,656);assert.equal(p.coverage.statefulSequenceCases,160);assert.ok(p.coverage.casesWithResolverRecursion>0);assert.ok(p.coverage.casesWithVertexFan>0);assert.ok(p.coverage.casesWithWallHandler>0);
 for(const f of p.fixtures){const before=JSON.stringify(f.preparedState);const r=m.nativeFlatNavResolve(mesh,f.initialNode,f.startRawInt3,f.requestedRawInt3,f.preparedState);assert.equal(r.status,'resolved',JSON.stringify([f.index,r]));assert.deepEqual(r.position,f.resolvedRawInt3,`position fixture${f.index}`);assert.deepEqual(r.state,f.outputState,`state fixture${f.index}`);assert.equal(r.contacted,f.contacted,`contact fixture${f.index}`);assert.equal(JSON.stringify(f.preparedState),before);}
});
test('point-node supplier preserves296 native grid/candidate-order fixtures',()=>{
 assert.deepEqual([mesh.grid.columns,mesh.grid.rows,mesh.grid.cellSize,mesh.grid.minimumX,mesh.grid.minimumZ],[30,30,4000,-59858,-59858]);assert.equal(mesh.gridSource.allExternalCandidatesEndEqual,true);
 assert.equal(p.pointFixtures.length,296);for(const f of p.pointFixtures)assert.equal(m.nativeFlatNavPointNode(mesh,f.pointRawInt3,f.includeMask,f.excludeMask),f.nodeIndex);
 assert.equal(m.nativeFlatNavPointNode(mesh,[-100000,0,-100000]),null);
});
test('guarded contract rejects other frames, links, large steps and nonadmitted initial nodes',()=>{
 const f=p.fixtures[0];for(const variant of [{...mesh,frame:1},{...mesh,localTransform:true},{...mesh,linkedKeys:[0,5]}])assert.equal(m.nativeFlatNavResolve(variant,f.initialNode,f.startRawInt3,f.requestedRawInt3,f.preparedState).status,'unsupported');
 const r=m.nativeFlatNavResolve(mesh,f.initialNode,f.startRawInt3,[f.startRawInt3[0]+3001,f.startRawInt3[1],f.startRawInt3[2]],f.preparedState);assert.equal(r.status,'unsupported');assert.deepEqual(r.state,f.preparedState);
 assert.equal(p.admission.currentNativeQueryObserved,false);assert.equal(p.admission.allNativeRecoveryBranchesPorted,false);assert.equal(p.admission.multiMeshInitialSelectionPorted,false);assert.equal(p.admission.gameIntegrationChanged,false);
});
test('native node ordering, source bytes, helper and proof dependencies remain hash-bound',()=>{
 const sha=b=>createHash('sha256').update(b).digest('hex');for(const c of p.code)assert.equal(sha(Buffer.from(c.bytesHex,'hex')),c.sha256);for(const d of Object.values(p.dependencies))assert.equal(sha(readFileSync('public'+d.url)),d.sha256);assert.equal(sha(readFileSync(p.helper.path)),p.helper.sha256);assert.equal(sha(readFileSync(p.helper.meshProfilePath)),p.helper.meshProfileSha256);assert.equal(sha(readFileSync('tools/extraction/native_navigation_resolver_oracle.py')),p.oracleBoundary.functionSourceSha256);
 assert.deepEqual(m.NATIVE_FLAT_NAV_MESH.vertices,mesh.vertices);assert.deepEqual(m.NATIVE_FLAT_NAV_MESH.grid,mesh.grid);assert.deepEqual(m.NATIVE_FLAT_NAV_MESH.nodes,mesh.nodes.map(({indices,flags,neighbors})=>({indices,flags,neighbors})));assert.equal(m.NATIVE_FLAT_NAV_MESH_SOURCE.proofSha256,p.dependencies['solo-primary-native-cache.json'].sha256);assert.equal(m.NATIVE_FLAT_NAV_MESH_SOURCE.activeNativeQueryObserved,false);
 assert.equal(mesh.vertices.length,1132);assert.equal(mesh.nodes.length,1323);for(const n of mesh.nodes)for(const j of n.neighbors)assert.ok(j>=0&&j<1323);assert.equal(mesh.admission.currentQueryObserved,false);
});
