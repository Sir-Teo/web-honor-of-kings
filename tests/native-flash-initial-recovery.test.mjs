import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
import {build} from 'esbuild';
const p=JSON.parse(readFileSync('public/reference/native-combat/flash-initial-recovery.json'));
const sha=b=>createHash('sha256').update(b).digest('hex');
const bundle=await build({stdin:{contents:"export * from './src/native-flash-initial-recovery';",resolveDir:process.cwd()},bundle:true,write:false,format:'esm',platform:'node'});
const api=await import('data:text/javascript;base64,'+Buffer.from(bundle.outputFiles[0].text).toString('base64'));
const geometry={actualFiveMapRegistryResolved:true,key5And6InstalledConversionCopyResolved:true,key13And14ExcludedBySecondaryMask0:true,entityMasks129_0_0Resolved:true,frame0InitializedPoints:true,primaryFrozenGeometryResolved:true,noInterveningRegistryOrTransformMutation:true,currentPrimaryHeightReceiverWorldY0Resolved:true};
const admission={actualLiteralType2SameInitializedFrame:true,exactUnchangedFlashPrefixAndFreshC5True1acFalse:true,sourceInitialSpeed1000000AndNoCurveOrDurationOverrides:true,actorAndMoveEventCallbacksNonmutating:true,selectedRetainedFrame0WorldCountProfile:true,noNewCategory9Registrations:true,frozenTrigAndEmptyExcludedFrames:true};
const input=f=>{const initial=f.calls.find(c=>c.kind==='initial-prefix');return{current:f.current,initialDirection58:initial.direction58,initialDistance38:initial.distance38,initialDestination94:initial.destination94};};
test('full Flash initializer receipts join literal type2 recovery and retain explicit world/event providers',()=>{
 for(const r of [p.generator,p.helper,...p.dependencies])assert.equal(sha(readFileSync(r.path)),r.sha256,r.path);
 for(const c of p.code){const b=Buffer.from(c.bytesHex,'hex');assert.equal(b.length,c.length);assert.equal(sha(b),c.sha256);}
 assert.equal(p.pointerFixups['0x4b4aed8'],'0x3810d98');assert.equal(p.pointerFixups['0x4b4b148'],'0x381a3ac');assert.equal(p.pointerFixups['0x4a54c20'],'0x2384f1c');
 assert.equal(p.emulation.wholeOriginalInitializer,true);assert.equal(p.emulation.actualRegistryMapCount,5);
 for(const key of ['targetInvocations','pointOutputStubs','searchOutputStubs','groundOutputStubs'])assert.equal(p.emulation[key],0);
 assert.match(p.emulation.explicitProviders.join(' '),/World40fe138.*frozen.*not actualTLS/);
});
test('Flash recovery matches whole original initializer direction, distance, speed andC5 across direct/wall/boundary/failure cases',()=>{
 assert.equal(p.emulation.fixtures.length,6);
 for(const f of p.emulation.fixtures){
  assert.equal(f.carrier.actorEntityExpectedGeneration,f.carrier.entityGeneration);assert.ok(f.carrier.entityGeneration>0);
  assert.equal(f.carrier.actorTransformExpectedGeneration,f.carrier.transformGeneration);assert.ok(f.carrier.transformGeneration>0);
  const r=api.nativeFlashInitialRecoveryPrepared(input(f),geometry,admission);
  assert.equal(r.status,'resolved');assert.equal(r.initializerAccepted,Boolean(f.success));
  assert.deepEqual(r.destination94,f.destination);assert.deepEqual(r.direction58,f.retainedDirection);assert.equal(r.distance38,f.distance);
  assert.equal(r.moveSpeed28,f.speed);assert.equal(r.initializer19c,f.remaining);assert.equal(r.initializer1a0,f.initialDuration);assert.equal(r.C5,Boolean(f.C5));assert.equal(r.special1ac,Boolean(f.oneac));
  assert.equal(r.worldProfileOnly,true);assert.equal(r.actualTlsSelectionObserved,false);assert.equal(r.actorPositionCommitted,false);
  const world=f.calls.find(c=>c.kind==='world-accept');assert.deepEqual(world.point,r.destination94);assert.equal(world.arg2,0);assert.equal(world.arg3,0);
 }
 const [direct,wall,reverse,boundary,negative,failed]=p.emulation.fixtures;
 assert.equal(direct.distance,4000);assert.equal(direct.remaining,0);
 assert.deepEqual(wall.retainedDirection,[3989,-70,-397]);assert.equal(wall.distance,4008);assert.equal(wall.speed,1002000);
 assert.equal(reverse.distance,4246);assert.equal(reverse.speed,1061500);
 assert.equal(boundary.distance,150);assert.equal(boundary.speed,37500);assert.equal(negative.distance,100);assert.equal(negative.speed,25000);
 assert.equal(failed.C5,0);assert.deepEqual(failed.destination,input(failed).initialDestination94);assert.deepEqual(failed.retainedDirection,input(failed).initialDirection58);
});
test('initializer refuses missing callback, profile, physical frame or source-prefix admissions',()=>{
 const good=input(p.emulation.fixtures[1]);
 for(const key of Object.keys(admission))assert.throws(()=>api.nativeFlashInitialRecoveryPrepared(good,geometry,{...admission,[key]:false}),RangeError);
 assert.throws(()=>api.nativeFlashInitialRecoveryPrepared({...good,initialDistance38:3999},geometry,admission),RangeError);
 assert.throws(()=>api.nativeFlashInitialRecoveryPrepared({...good,initialDirection58:[1000,70,0]},geometry,admission),RangeError);
});
