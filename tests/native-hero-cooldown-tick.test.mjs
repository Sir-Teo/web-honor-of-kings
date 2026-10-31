import test from'node:test';import assert from'node:assert/strict';import{readFileSync}from'node:fs';import{createHash}from'node:crypto';import{build}from'esbuild';
const sha=b=>createHash('sha256').update(b).digest('hex'),p=JSON.parse(readFileSync('public/reference/native-combat/hero-cooldown-tick.json'));
const built=await build({stdin:{contents:"export{nativeTickHeroCooldown}from'./src/native-hero-cooldown-tick';",resolveDir:process.cwd()},bundle:true,write:false,format:'esm',platform:'node'});
const{nativeTickHeroCooldown:tick}=await import('data:text/javascript;base64,'+Buffer.from(built.outputFiles[0].text).toString('base64'));
const admission={ordinaryHeroSlotOwnerAndSkillComponentValid:true,actualEffectiveIntegerActorDelta:true,notificationListenersNonmutating:true};
const input=f=>({slotIndex:f.slotIndex,...f.flags,rateCount:f.rateCount,rateValue:f.rateValue});
test('hero timer source, actual rate and ready-callback receipts remain exact',()=>{
 for(const r of[p.generator,p.helper,p.harnessDefinition,...p.dependencies])assert.equal(sha(readFileSync(r.path)),r.sha256,r.path);
 for(const c of p.code){const b=Buffer.from(c.bytesHex,'hex');assert.equal(b.length,c.length);assert.equal(sha(b),c.sha256);assert.equal(c.instructions.length,c.length/4);}
 assert.equal(p.pointerFixups['0x4b36130'],'0x368bf74');assert.equal(p.pointerFixups['0x4ac61a8'],'0x2c47540');assert.equal(p.emulation.rateOutputStubs,0);assert.equal(p.emulation.completeOriginalReadyCallback,true);
});
test('hero timer helper matches96 original whole clock/owner/callback executions',()=>{
 assert.equal(p.fixtures.length,96);
 for(const f of p.fixtures){const r=tick(f.before,f.deltaMs,input(f),admission);assert.deepEqual(r.state,f.after,JSON.stringify(f));assert.equal(r.effectiveDeltaMs,f.effectiveDeltaMs);const readyCall=f.calls.some(c=>c.rva==='0x2c47540');assert.equal(r.readyCallbackRequested,readyCall);
  assert.equal(f.after.totalMs,f.before.totalMs);assert.equal(f.after.cachedCalculatedMs,f.before.cachedCalculatedMs);
  const decode=w=>(w>>>13|w<<19)|0;assert.equal(decode(f.encodedWordsAfter['0x3c']),r.state.remainingMs);assert.equal(decode(f.encodedWordsAfter['0x40']),r.state.totalMs);assert.equal(decode(f.encodedWordsAfter['0x44']),r.state.cachedCalculatedMs);
  const events=f.calls.filter(c=>c.kind==='cooldown-event');assert.equal(events.length,Number(r.cooldownEvent!==null));if(events.length){assert.equal(events[0].event,r.cooldownEvent==='ready'?501:481);assert.equal(events[0].remaining,r.state.remainingMs);assert.equal(events[0].total,r.state.totalMs);assert.equal(events[0].slotIndex,f.slotIndex);assert.equal(events[0].configId,900000+f.slotIndex);assert.ok(f.calls.some(c=>c.rva==='0x2fabf84'));assert.ok(f.calls.some(c=>c.rva==='0x2d2c1d8'));}
  if(readyCall){assert.equal(f.readyCallbackBefore.slotReady,1);assert.equal(f.readyCallbackBefore.encodedRemaining,0);}
 }
});
test('rate count, MULW wrap and signed division act before remaining subtraction',()=>{
 const fs=p.fixtures.filter(f=>f.slotIndex===1&&f.deltaMs===67);
 const find=(count,rate)=>fs.find(f=>f.rateCount===count&&f.rateValue===rate);
 assert.equal(find(0,1).effectiveDeltaMs,67);assert.equal(find(-1,5000).effectiveDeltaMs,67);assert.equal(find(1,5000).effectiveDeltaMs,33);assert.equal(find(1,15000).effectiveDeltaMs,100);assert.equal(find(1,-5000).after.remainingMs,133);assert.equal(find(1,-1).effectiveDeltaMs,0);assert.equal(find(1,40000000).effectiveDeltaMs,-161496);
 const huge=p.fixtures.find(f=>f.slotIndex===1&&f.deltaMs===2147483647);assert.equal(huge.effectiveDeltaMs,-1);assert.equal(huge.after.remainingMs,101);
});
test('ready bit and timer guards are distinct from controller ready-state flags',()=>{
 for(const index of[1,2,3]){
  const fs=p.fixtures.filter(f=>f.slotIndex===index),equal=fs.find(f=>f.before.remainingMs===100&&f.deltaMs===100),overshoot=fs.find(f=>f.before.remainingMs===100&&f.deltaMs===101);assert.equal(equal.after.ready,true);assert.equal(overshoot.after.ready,true);
  for(const f of fs.filter(f=>f.flags.flag10&1||f.flags.flag11||f.before.ready)){assert.deepEqual(f.after,f.before);assert.deepEqual(f.calls,[]);}
  const notPaused=fs.find(f=>f.flags.flag10===2);assert.equal(notPaused.after.remainingMs,34);
  const controller=fs.filter(f=>f.owner.controller50===1);assert.ok(controller.length>=6);for(const f of controller){assert.equal(f.after.remainingMs,0);assert.equal(f.after.ready,true);}
  assert.ok(controller.some(f=>f.readyStateFlagsAfter===2));assert.ok(controller.some(f=>f.readyStateFlagsAfter===0));
  const unranked=fs.find(f=>f.owner.rank===0);assert.equal(unranked.readyStateFlagsAfter,4);assert.equal(unranked.after.ready,true);
 }
});
test('ordinary hero timer requires exact owner, integer Actor delta and nonmutating listeners',()=>{
 const f=p.fixtures[0];for(const key of Object.keys(admission))assert.throws(()=>tick(f.before,66,input(f),{...admission,[key]:false}),RangeError);
 for(const delta of[-1,66.5])assert.throws(()=>tick(f.before,delta,input(f),admission),RangeError);assert.throws(()=>tick(f.before,66,{...input(f),slotIndex:0},admission),RangeError);assert.throws(()=>tick(f.before,66,{...input(f),flag11:256},admission),RangeError);
});
