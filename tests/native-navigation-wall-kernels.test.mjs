import test from 'node:test';import assert from 'node:assert/strict';import {readFileSync} from 'node:fs';import {createHash} from 'node:crypto';import {build} from 'esbuild';
const p=JSON.parse(readFileSync('public/reference/native-navigation/wall-kernels.json'));
const b=await build({entryPoints:['src/native-navigation-wall-kernels.ts'],bundle:true,write:false,platform:'node',format:'esm'});const m=await import('data:text/javascript;base64,'+Buffer.from(b.outputFiles[0].text).toString('base64'));
test('native segment classification matches162 isolated ARM64 fixtures including boundary/overflow cases',()=>{
 assert.equal(p.segmentFixtures.length,162);for(const f of p.segmentFixtures)assert.equal(m.nativeNavSegmentsCrossXZ(...f.pointsRawInt3),f.result,JSON.stringify(f));
 assert.equal(m.nativeNavSegmentsCrossXZ([0,0,0],[100,0,0],[50,0,0],[150,0,0]),false);
});
test('wall direction smoothing matches128 ARM64 fixtures with exact signed rounding and tags',()=>{
 assert.equal(p.blendFixtures.length,128);for(const f of p.blendFixtures){assert.deepEqual(m.nativeNavWallDirectionBlend(f.previousRawInt3,f.candidateRawInt3),f.outputRawInt3);assert.deepEqual(f.outputTag,[0,1]);}
 assert.deepEqual(m.nativeNavWallDirectionBlend([0,0,0],[2,0,-2]),[1,0,-1]);
 assert.throws(()=>m.nativeNavWallDirectionBlend([0.5,0,0],[0,0,0]),RangeError);
});
test('first crossed edge preserves authored order and full wall resolver remains unported',()=>{
 const t=[[0,0,0],[100,0,0],[0,0,100]];const from=[25,0,25],to=[125,0,25];assert.equal(m.nativeNavFirstCrossedEdgeXZ(t,from,to),1);
 assert.equal(m.nativeNavFirstCrossedEdgeXZ(t,from,[30,0,30]),-1);
 for(const k of ['fullWallResolverPorted','currentWallCollisionObserved','geometricRadius129Claim','gameMovementChanged'])assert.equal(p.admission[k],false);
 const sha=b=>createHash('sha256').update(b).digest('hex');for(const c of p.source)assert.equal(sha(Buffer.from(c.bytesHex,'hex')),c.sha256);assert.equal(sha(readFileSync('public'+p.dependency.url)),p.dependency.sha256);
});
test('within-edge slide arithmetic matches128 source fixtures without inventing its caller admission',()=>{
 assert.equal(p.slideFixtures.length,128);
 for(const f of p.slideFixtures)assert.deepEqual(m.nativeNavWithinEdgeSlideRaw(f.anchorRawInt3,f.edgeTangent1000,f.signedMilliRawDistance),f.outputRawInt3);
 assert.deepEqual(m.nativeNavWithinEdgeSlideRaw([0,0,0],[1000,0,0],500),[1,0,0]);
 assert.deepEqual(m.nativeNavWithinEdgeSlideRaw([0,0,0],[1000,0,0],-500),[-1,0,0]);
 assert.equal(p.admission.fullWallResolverPorted,false);
});
test('MoveDirectionState update matches80 host fixtures and preserves strict source threshold',()=>{
 assert.equal(p.stateUpdateFixtures.length,80);assert.equal(p.stateOwner.class,'Physics::MoveDirectionState');assert.equal(p.stateOwner.playerMovementField,'0xa8');
 for(const f of p.stateUpdateFixtures)assert.deepEqual(m.nativeMoveDirectionStateUpdate({active:f.active,vectors:f.vectorsRawInt3},f.commandRawInt3),{active:f.outputActive,vectors:f.outputVectorsRawInt3});
 const state={active:true,vectors:[[1,0,0],[2,0,0],[1,0,0],[3,0,0]]};
 assert.equal(m.nativeMoveDirectionStateUpdate(state,[990267,0,0]).active,false);
 assert.equal(m.nativeMoveDirectionStateUpdate(state,[990268,0,0]).active,true);
});
