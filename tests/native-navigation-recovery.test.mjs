import test from 'node:test';import assert from 'node:assert/strict';import{readFileSync}from'node:fs';import{createHash}from'node:crypto';import{build}from'esbuild';
const p=JSON.parse(readFileSync('public/reference/native-navigation/recovery-addendum.json')),base=JSON.parse(readFileSync('public/reference/native-navigation/flat-resolver.json')),mesh=JSON.parse(readFileSync('public/reference/native-navigation/solo-primary-native-cache.json'));
const b=await build({stdin:{contents:"export * from './src/native-navigation-recovery';export * from './src/native-flat-navigation-resolver-recovery';export * from './src/native-navigation-recovery-profile';",resolveDir:process.cwd(),loader:'ts'},bundle:true,write:false,format:'esm',platform:'node'});const m=await import('data:text/javascript;base64,'+Buffer.from(b.outputFiles[0].text).toString('base64'));
test('segment-node fallback matches332 native DDA queries without projecting actor position',()=>{
 assert.equal(p.segmentFixtures.length,332);assert.equal(p.coverage.segmentCasesWithUnadmittedStart,84);
 for(const f of p.segmentFixtures)assert.deepEqual(m.nativeFlatNavSegmentNode(mesh,f.startRawInt3,f.endRawInt3),f.result);
 assert.deepEqual(m.nativeFlatNavSegmentNode(mesh,[-100000,0,-100000],[0,0,0]),{nodeIndex:null,edgeHint:-1});
});
test('ordered4..8 ring matches1089 native cases including590 admitted central-fail recoveries',()=>{
 assert.equal(p.repairRingFixtures.length,1089);assert.equal(p.coverage.ringCasesCentralFailedThenSucceeded,590);
 for(const f of p.repairRingFixtures){const tri=mesh.nodes[f.nodeIndex].indices.map(i=>mesh.vertices[i]);assert.deepEqual(m.nativeNavRepairRectangle(tri,f.pointRawInt3,-4,4,-4,4),f.nativeCentralResult);assert.deepEqual(m.nativeNavRepairRing(tri,f.pointRawInt3),f.result);}
});
test('five-mesh initial admission matches336 source queries and preserves bbox gates',()=>{
 assert.equal(p.initialQueryFixtures.length,336);assert.deepEqual(m.NATIVE_NAV_RECOVERY_SCENE.candidateOrder,[0,5,6]);assert.deepEqual(m.NATIVE_NAV_RECOVERY_SCENE.excludedByRegionMask,[13,14]);
 for(const f of p.initialQueryFixtures){const r=m.nativeCurrentArenaInitialNode(mesh,f.startRawInt3,f.endRawInt3);assert.notEqual(r.kind,'unsupported');assert.equal(r.nodeIndex,f.result.nodeIndex);assert.equal(r.edgeHint,f.result.edgeHint);}
 const controls=p.initialQueryFixtures.filter(f=>f.segmentLeafResult);assert.equal(controls.length,4);for(const f of controls){assert.notEqual(f.segmentLeafResult.nodeIndex,null);assert.equal(m.nativeCurrentArenaInitialNode(mesh,f.startRawInt3,f.endRawInt3).kind,'none');}
});
test('recovery resolver preserves656 landed cases and25 newly admitted outside-point entries',()=>{
 for(const f of base.fixtures){const r=m.nativeFlatNavResolveRecovered(mesh,f.initialNode,f.startRawInt3,f.requestedRawInt3,f.preparedState);assert.equal(r.status,'resolved');assert.deepEqual(r.position,f.resolvedRawInt3);assert.deepEqual(r.state,f.outputState);assert.equal(r.contacted,f.contacted);}
 let admitted=0,rejected=0;for(const f of p.unadmittedEntryFixtures){const r=m.nativeFlatNavResolveFromPointOrSegment(mesh,f.startRawInt3,f.requestedRawInt3,f.preparedState);if(!f.withinPortStepDomain){assert.equal(r.status,'unsupported');rejected++;continue;}assert.equal(r.status,'resolved');assert.deepEqual(r.position,f.resolvedRawInt3);assert.deepEqual(r.state,f.outputState);assert.equal(r.contacted,f.contacted);admitted++;}assert.equal(admitted,25);assert.equal(rejected,2);
});
test('no-node copy is a distinct nav-stage result and historical proofs stay immutable',()=>{
 assert.equal(p.noNodeStageFixtures.length,20);for(const f of p.noNodeStageFixtures){assert.deepEqual(f.positionRawInt3,f.startRawInt3);assert.equal(f.noNodeFlag35,1);assert.equal(f.stateUnchanged,true);}
 for(const k of ['allPostRingRationalNudgeRecoveryPorted','arbitraryOtherFramesOrMeshesPorted','flashProducerProjectionEstablished','fullActorStandstillEstablished','currentNativeQueryObserved','gameChangesMade'])assert.equal(p.admission[k],false);
 const sha=b=>createHash('sha256').update(b).digest('hex');for(const d of Object.values(p.historicalDependencies))assert.equal(sha(readFileSync('public'+d.url)),d.sha256);for(const h of p.helpers)assert.equal(sha(readFileSync(h.path)),h.sha256);for(const c of p.code)assert.equal(sha(Buffer.from(c.bytesHex,'hex')),c.sha256);
});
