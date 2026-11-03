import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
import {compileSimulation} from '../scripts/simulation.mjs';

const {BROWSER_SPARKFORGED_CHAIN_PROFILE:P,nativeSparkforgedCandidatePrepared:select,nativeSparkforgedBounceStepPrepared:step,nativeSparkforgedBounceAmountPrepared:amount}=await compileSimulation("export*from'./browser-sparkforged-chain-profile';export*from'./native-sparkforged-chain';");
const read=name=>JSON.parse(readFileSync(new URL('../public/reference/native-equipment/sparkforged-'+name+'.json',import.meta.url)));
const sha=bytes=>createHash('sha256').update(bytes).digest('hex');
const raw=([x,y,z])=>({x,y,z});

test('compact Sparkforged chain projection binds six retained source joins',()=>{
  assert.equal(Object.keys(P.proofs).length,6);
  for(const proof of Object.values(P.proofs))assert.equal(sha(readFileSync(new URL('../public'+proof.url,import.meta.url))),proof.sha256);
  assert.deepEqual([P.root.combineId,P.root.childId,P.damageCombineId],[911350,911356,911352]);
  assert.deepEqual([P.mark.triggerLayer,P.mark.costLayer,P.mark.lifetimeMs,P.searchRadiusRaw,P.maxEffectCount],[3,2,3000,5000,3]);
});

test('Sparkforged amount matches every original item-origin soul fallback case',()=>{
  for(const f of read('bounce-damage').growthFixtures.filter(f=>f.originatingSlot===1135))assert.equal(amount(f.sourceSoulLevel),f.selector10Baseline);
  assert.deepEqual([1,2,8,15,16].map(amount),[160,177,280,400,400]);
  for(const value of[0,-1,1.5,Infinity,2147483648])assert.throws(()=>amount(value),RangeError);
});

test('Sparkforged selector matches selected original hero/distance/tie/history/radius/vertical controls',()=>{
  for(const f of read('chain-runtime').targets.fixtures){
    const candidates=f.distances.map((x,i)=>({id:i,actorType:f.types[i],position:{x,y:f.vertical[i],z:0},hitCount:f.history[i]??0,rejected:f.rejected.includes(i)}));
    // The source projection fixes hero priority true; the explicit false
    // fixture is a counterfactual and is not an admitted runtime template.
    if(!f.heroPriority)continue;
    assert.equal(select({x:0,y:0,z:0},candidates)?.id,f.selectedIndex==='0x0'?undefined:f.selectedIndex);
  }
  const candidate={id:1,actorType:1,position:{x:1000,y:0,z:0},hitCount:0,rejected:false};
  for(const invalid of[{actorType:3},{hitCount:-1},{rejected:undefined}])assert.throws(()=>select({x:0,y:0,z:0},[{...candidate,...invalid}]),RangeError);
});

test('Sparkforged step matches ordinary original motion and rejects negative/wrapped/out-of-window clocks',()=>{
  const fixtures=read('bounce-flight').step.fixtures;
  let checked=0;
  for(const f of fixtures){
    if(f.oldTime<0||f.newTime<f.oldTime||f.newTime>P.motionDurationMs){assert.throws(()=>step(raw(f.start),raw(f.dest),f.oldTime,f.newTime),RangeError);continue;}
    const out=step(raw(f.start),raw(f.dest),f.oldTime,f.newTime);
    assert.deepEqual(out.position,raw(f.events[0].position));
    assert.equal(out.reached,f.events[0].kind==='snapSetter');assert.equal(out.previousMs,f.newTime);checked++;
  }
  assert.equal(checked,12);
  assert.throws(()=>step({x:0,y:0,z:0},{x:0,y:0,z:0},0,4951),RangeError);
});
