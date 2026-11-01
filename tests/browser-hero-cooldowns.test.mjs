import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {build} from 'esbuild';
const b=await build({entryPoints:['src/browser-hero-cooldowns.ts'],bundle:true,write:false,format:'esm',platform:'node'});
const {BrowserHeroCooldowns:Clock}=await import('data:text/javascript;base64,'+Buffer.from(b.outputFiles[0].text).toString('base64'));
const neutral={flag10:0,flag11:0,rateCount:0,rateValue:10000},clocks=[neutral,neutral,neutral];
const make=(hero=142,cache=[5000,10000,25000])=>new Clock([hero*100+10,hero*100+20,hero*100+30],cache);
test('six ordinary roots queue one source CD request at the first positive Action pass',()=>{
 for(const hero of[142,166,169])for(const i of[0,1]){
  const c=make(hero);assert.equal(c.acceptOrdinaryRoot(i,'hero@1'),true);assert.equal(c.canCast(i),false);assert.equal(c.acceptOrdinaryRoot(i,'hero@1'),false);
  assert.equal(c.state(i).remainingMs,0);c.advanceActions(0,()=>true);assert.equal(c.inspect().starts,0);
  c.advanceActions(66,()=>true);assert.equal(c.state(i).remainingMs,i===0?5000:10000);assert.equal(c.state(i).ready,false);assert.equal(c.inspect().starts,1);
  c.advanceActions(66,()=>true);assert.equal(c.inspect().starts,1);
 }
});
test('Action start, Actor countdown, exact-zero readiness and cache refresh are independent state transitions',()=>{
 const c=make();c.acceptOrdinaryRoot(0,'hero@1');c.advanceActions(66,()=>true);c.advanceActors(66,clocks);assert.deepEqual(c.state(0),{remainingMs:4934,totalMs:5000,cachedCalculatedMs:5000,ready:false});
 c.refreshCalculatedCache(0,3000);assert.deepEqual(c.state(0),{remainingMs:4934,totalMs:5000,cachedCalculatedMs:3000,ready:false});
 c.advanceActors(4933,clocks);assert.equal(c.state(0).remainingMs,1);assert.equal(c.canCast(0),false);c.advanceActors(1,clocks);assert.equal(c.canCast(0),true);
 c.acceptOrdinaryRoot(0,'hero@1');c.advanceActions(66,()=>true);assert.equal(c.state(0).remainingMs,3000);assert.equal(c.state(0).totalMs,3000);
});
test('all96 original hero timer cases compose through the three-slot state without deriving readiness from remaining alone',()=>{
 const proof=JSON.parse(readFileSync('public/reference/native-combat/hero-cooldown-tick.json'));
 for(const f of proof.fixtures){const c=make(),i=f.slotIndex-1;c.installPreparedState(i,f.before,true);
  const input=[...clocks];input[i]={...f.flags,rateCount:f.rateCount,rateValue:f.rateValue};c.advanceActors(f.deltaMs,input);assert.deepEqual(c.state(i),f.after);
 }
});
test('all admitted native cache cases retain actual base IDs and do not reset other slot fields',()=>{
 const proof=JSON.parse(readFileSync('public/reference/native-combat/skill-cd-cache.json'));
 for(const f of proof.fixtures.filter(f=>f.slotIndex<=3)){
  const c=make(Math.trunc(f.skillId/100)),i=f.slotIndex-1;c.installPreparedState(i,f.before,true);
  const r=c.refreshCalculatedCache(i,f.preparedNativeCalculatedMs,f.notify,f.cacheDisabled38);assert.deepEqual(c.state(i),f.after);
  if(r.notification)assert.equal(r.notification.configSkillId,f.skillId);
 }
});
test('default CD start can leave remaining0 unready until its next Actor pass; repeated source requests are not silently blocked',()=>{
 const c=make(142,[0,10000,25000]);c.acceptOrdinaryRoot(0,'hero@1');c.advanceActions(66,()=>true);assert.equal(c.state(0).remainingMs,0);assert.equal(c.canCast(0),false);
 c.advanceActors(0,clocks);assert.equal(c.canCast(0),true);
 c.startFromSourceRequest(2,{ratio:0,elapsed:0,override:0});c.advanceActors(66,clocks);assert.equal(c.state(2).remainingMs,24934);
 c.startFromSourceRequest(2,{ratio:0,elapsed:0,override:0});assert.equal(c.state(2).remainingMs,25000);
});
test('browser owner replacement cancels pending requests without refunding already started cooldowns',()=>{
 const c=make();c.acceptOrdinaryRoot(0,'hero@1');c.acceptOrdinaryRoot(1,'hero@2');c.advanceActions(66,id=>id==='hero@2');assert.equal(c.state(0).remainingMs,0);assert.equal(c.state(1).remainingMs,10000);assert.equal(c.inspect().cancelledPending,1);
 assert.equal(c.cancelPendingForLife('hero@2'),0);assert.equal(c.state(1).remainingMs,10000);assert.equal(c.acceptOrdinaryRoot(0,'hero@3'),true);assert.equal(c.cancelPendingForLife('hero@3'),1);
});
test('ordinary-root adapter rejects unknown heroes, slots, clocks and unproven snapshots',()=>{
 assert.throws(()=>new Clock([14210,14220,16930],[1,2,3]),RangeError);const c=make();assert.throws(()=>c.acceptOrdinaryRoot(2,'hero@1'),RangeError);
 assert.throws(()=>c.advanceActions(.5,()=>true),RangeError);assert.throws(()=>c.advanceActors(-1,clocks),RangeError);assert.throws(()=>c.installPreparedState(0,c.state(0),false),RangeError);
});

test('scalar remaining reads match every original timer case without exposing mutable slot state',()=>{
 const proof=JSON.parse(readFileSync('public/reference/native-combat/hero-cooldown-tick.json'));
 for(const f of proof.fixtures){const c=make(),i=f.slotIndex-1;c.installPreparedState(i,f.before,true);
  assert.equal(c.remainingMs(i),f.before.remainingMs);const detached=c.state(i);detached.remainingMs=123456;
  assert.equal(c.remainingMs(i),f.before.remainingMs);
  const input=[...clocks];input[i]={...f.flags,rateCount:f.rateCount,rateValue:f.rateValue};c.advanceActors(f.deltaMs,input);
  assert.equal(c.remainingMs(i),f.after.remainingMs);
 }
 const c=make();for(const i of [-1,3,NaN,'0'])assert.throws(()=>c.remainingMs(i),RangeError);
});
