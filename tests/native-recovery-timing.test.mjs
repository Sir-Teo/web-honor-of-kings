import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
import {nativeRecoveryPeriodicStepPrepared,nativeRecoveryHealthBaselinePrepared,nativeRecoveryCooldownStepPrepared} from '../src/native-recovery-timing.ts';
const proof=JSON.parse(readFileSync(new URL('../public/reference/native-combat/recovery-timing.json',import.meta.url)));

test('Recovery nominal HP amounts reproduce original ARM64 calculator outputs',()=>{
 for(const f of proof.amountFixtures)assert.equal(nativeRecoveryHealthBaselinePrepared(f.targetMaximumHp,f.selector,f.flat,true),f.rawBaseline);
 assert.equal(nativeRecoveryHealthBaselinePrepared(2147483647,1,5,true),107374182,'wide product precedes division');
 assert.equal(createHash('sha256').update(readFileSync(new URL('../src/native-recovery-timing.ts',import.meta.url))).digest('hex'),proof.helper.sha256);
});
test('frequency1000 normal periodic clock matches original Enter/update traces for both render branches',()=>{
 for(const trace of proof.periodicFixtures){
  const enter=trace.observations[0];assert.deepEqual(enter.phases,[0]);let state={previousRelativeMs:enter.previous,accumulatorMs:enter.accumulator};
  for(const f of trace.observations.slice(1)){
   const r=nativeRecoveryPeriodicStepPrepared(state,f.relativeMs,true);assert.deepEqual(r.state,{previousRelativeMs:f.previous,accumulatorMs:f.accumulator});assert.deepEqual(r.dispatchPhase1?[1]:[],f.phases);state=r.state;
  }
 }
});
test('late periodic updates emit once, discard overshoot and reject a backward clock',()=>{
 const first=nativeRecoveryPeriodicStepPrepared({previousRelativeMs:0,accumulatorMs:0},5000,true);assert.equal(first.dispatchPhase1,true);assert.equal(first.state.accumulatorMs,0);
 assert.equal(nativeRecoveryPeriodicStepPrepared(first.state,5000,true).dispatchPhase1,false);
 assert.throws(()=>nativeRecoveryPeriodicStepPrepared(first.state,4999,true));
});
test('ordinary slot5 cooldown matches original encoded countdown and exact equality readiness',()=>{
 for(const f of proof.cooldownFixtures){const before={remainingMs:f.before.remainingMs,ready:f.before.ready};assert.deepEqual(nativeRecoveryCooldownStepPrepared(before,f.deltaMs,true),{remainingMs:f.after.remainingMs,ready:f.after.ready});}
 assert.throws(()=>nativeRecoveryCooldownStepPrepared({remainingMs:100,ready:false},.066,true));
});
test('row duration and event span retain the original native rescaling distinction',()=>{
 assert.deepEqual(proof.baseDurationFixtures.map(f=>f.calculatedDurationMs),[5000,5000,5000]);
 assert.deepEqual(proof.durationFixtures.map(f=>[f.authoredActionMs,f.authoredEventMs,f.result.actionLength,f.result.eventDuration]),[[3000,3000,5000,5000],[10000,9966,5000,4983]]);
});
