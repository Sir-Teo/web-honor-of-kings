import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {createHash} from 'node:crypto';
import {build} from 'esbuild';
const built=await build({stdin:{contents:"export * from './src/native-angela-s3-collision'; export * from './src/native-angela-s3-collision-profile';",resolveDir:process.cwd()},bundle:true,write:false,format:'esm',platform:'node'});
const api=await import(`data:text/javascript;base64,${Buffer.from(built.outputFiles[0].text).toString('base64')}`);
const bytes=await readFile('public/reference/native-combat/angela-s3-geometry.json'),proof=JSON.parse(bytes);
const input=f=>({...f,installedTriggerKind:1,installedTargetKind:2,triggerShapeFlags:0,targetShapeFlags:0,alreadyUpdatedGeometry:true,initializedCommonFrame:true});
test('exact U1 source profiles, direct3D and uncapped repeat policy retain hashed evidence',async()=>{
 assert.equal(createHash('sha256').update(bytes).digest('hex'),api.NATIVE_ANGELA_S3_COLLISION_SOURCE.proofSha256);
 for(const [name,hash]of Object.entries(proof.dependencies))assert.equal(createHash('sha256').update(await readFile('public/reference/native-combat/'+name)).digest('hex'),hash,name);
 assert.equal(proof.source.programKey,'f095c06a024f39f9');assert.deepEqual(proof.profiles.map(p=>[p.selectedCollisionTrack,p.fullSizeRaw,p.ordinaryBoundRaw]),[[24,{x:2000,y:8000,z:12500},8837],[25,{x:2000,y:8000,z:13500},9544],[26,{x:2000,y:8000,z:14000},9898],[27,{x:2000,y:8000,z:14250},10074]]);
 assert.deepEqual(proof.profiles.map(p=>p.axisAlignedForwardIntervalRaw),[[-250,12250],[-250,13250],[-250,13750],[-250,14000]]);
 assert.equal(proof.hitScheduling.defaults.bApplyIntersects2D,false);assert.equal(proof.hitScheduling.defaults.CollideMaxCount,-1);assert.equal(proof.hitScheduling.defaults.TriggerActorInterval,30);assert.equal(proof.hitScheduling.intervalMs,250);assert.equal(proof.emulation.targetInvocations,0);
});
test('48 retained native predicate/closestpoint fixtures cover four shapes and rotated/up-axis boundaries',()=>{
 assert.equal(proof.fixtures.length,48);
 for(const f of proof.fixtures){const value=input(f);assert.deepEqual(api.nativeAngelaS3BoxClosestPoint3D(value),f.closestPointRaw);assert.equal(api.nativeAngelaS3BoxSphere3D(value),f.overlap3D);}
});
test('source branch selection does not replace current installed-shape/frame/flags/size admission',()=>{
 const base=input(proof.fixtures[0]);
 for(const change of [{selectedCollisionTrack:25},{selectedCollisionTrack:99},{installedTriggerKind:0},{installedTargetKind:0},{triggerShapeFlags:4},{triggerShapeFlags:8},{targetShapeFlags:8},{targetShapeFlags:1},{alreadyUpdatedGeometry:false},{initializedCommonFrame:false},{boxBoundRaw:1500},{effectiveSphereRadiusRaw:-1}])assert.throws(()=>api.nativeAngelaS3BoxSphere3D({...base,...change}),RangeError);
 const copy=structuredClone(base);api.nativeAngelaS3BoxSphere3D(base);assert.deepEqual(base,copy);
});
