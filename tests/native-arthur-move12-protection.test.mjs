import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { createHash } from 'node:crypto';
import { build } from 'esbuild';
const b=await build({entryPoints:['src/native-arthur-move12-protection.ts'],bundle:true,write:false,format:'esm',platform:'node'});
const m=await import(`data:text/javascript;base64,${Buffer.from(b.outputFiles[0].text).toString('base64')}`);
const proof=JSON.parse(fs.readFileSync('public/reference/native-combat/arthur-move12-protection-state.json','utf8'));
const a={actualEnteredStateResolved:true,selectedNormalMove0:true,noMoveForwardWhenRot:true,zeroAcceleration:true,sameInitializedFrame:true,templateReferencesResolved:true,noInterveningStateMutation:true};
const state=()=>({locked80:false,destination94:[1583,0,0],direction58:[123,0,-456],directionReadyCC:true,remainingTravelMs19c:52,maxMoveDistance194:14500});
test('immutable source receipt and whole original lock fixtures',()=>{
 const digest=createHash('sha256').update(fs.readFileSync('public/reference/native-combat/arthur-move12-protection-state.json')).digest('hex');assert.equal(digest,m.NATIVE_ARTHUR_MOVE12_PROTECTION_SOURCE.sha256);
 for(const f of proof.emulation.fixtures.lock){const s={...state(),destination94:f.destination};const r=m.nativeArthurPreOffsetProtection(s,{currentPhysical:f.current,candidateOffset:[f.destination[0]+10000,f.destination[1],f.destination[2]],speed28:f.speed,protectDistance10000:10000},a);assert.equal(r.state.remainingTravelMs19c,f.remainingTravelMs19c);assert.equal(r.state.locked80,!!f.locked80);assert.deepEqual(r.state.direction58,f.direction58);assert.deepEqual(r.state.destination94,f.destination94);assert.equal(r.state.directionReadyCC,!!f.directionReadyCC);assert.equal(r.state.maxMoveDistance194,f.maxMoveDistance194);assert.equal(r.runDestinationResolution,true);assert.deepEqual(r.candidateForProjection,f.destination);}
});
test('locked clock caps and subtracts before movement; never uses realtime arrival clamp',()=>{
 for(const f of proof.emulation.fixtures.clock){const r=m.nativeArthurProtectionStepClock({...state(),locked80:true,remainingTravelMs19c:f.remaining},{eventDeltaMs:f.delta},a);assert.equal(r.effectiveDeltaMs,f.effectiveDelta);assert.equal(r.state.remainingTravelMs19c,f.nextRemaining);assert.equal(r.realtimeArrivalClampAllowed,false);assert.equal(r.retainDirection58,true);}
 const r=m.nativeArthurPreOffsetProtection({...state(),locked80:true},{currentPhysical:[0,0,0],candidateOffset:[20000,0,0],speed28:30000,protectDistance10000:10000},a);assert.equal(r.runDestinationResolution,false);
});
test('strict distance/time boundaries, source rate rounding, same-pass zero travel completion',()=>{
 for(const f of proof.emulation.fixtures.scaledProtect)assert.equal(m.nativeArthurScaledProtectionTime(f.protectTime,BigInt(f.rateNumerator),BigInt(f.rateDenominator)),f.scaledProtect);
 const post=(distance,current=0)=>m.nativeArthurPostStepProtection({...state(),destination94:[distance,0,0]},{currentPhysicalAfterStep:[0,0,0],speed28:30000,protectTimeMs66:66,eventDurationE4:200,currentEventRelativeMs:current,actionRateNumerator:11400n,actionRateDenominator:10000n,validTargetHandle:true,moveOutcome1a6:false},a);
 for(const f of proof.emulation.fixtures.distanceCompare)assert.equal(post(f.distance).lockTriggered,f.lockDistance);
 assert.equal(post(10000,125).lockTriggered,false);assert.equal(post(10000,126).lockTriggered,true);
 assert.equal(post(29).completionRequested19c,true);assert.equal(post(30).completionRequested19c,false);
 assert.throws(()=>m.nativeArthurProtectionStepClock(state(),{eventDeltaMs:1},{...a,actualEnteredStateResolved:false}),/Unproved/);
});
