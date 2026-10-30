import test from 'node:test';import assert from 'node:assert/strict';import {readFile} from 'node:fs/promises';import {createHash} from 'node:crypto';import {build} from 'esbuild';
const raw=await readFile('public/reference/native-entities/passive-battle-gold.json'),p=JSON.parse(raw),sha=b=>createHash('sha256').update(b).digest('hex');
const bundle=await build({entryPoints:['src/native-passive-gold.ts'],bundle:true,platform:'node',format:'esm',write:false});const api=await import('data:text/javascript;base64,'+Buffer.from(bundle.outputFiles[0].text).toString('base64'));
const gates={dynamicPausedF8:false,battleLogic38aEnabled:true},actor={validActorAndHeroProperty:true,goldGrowthDisabledAD:false,ordinaryScale1000AndNoIncomeModifiers:true};
test('global pulse clock replays101 original tick/interval cases, independent incomingdt and retained backlog',()=>{
 assert.equal(p.clockFixtures.length,101);
 for(const f of p.clockFixtures){const r=api.advanceNativePassiveGoldClock({lastLogicalMs:f.lastLogicalMs,elapsedMs:f.elapsedMs},f.logicalMs,{dynamicPausedF8:f.dynamicPausedF8,battleLogic38aEnabled:f.battleLogic38aEnabled});assert.deepEqual(r.state,{lastLogicalMs:f.nextLastLogicalMs,elapsedMs:f.nextElapsedMs});assert.equal(r.workerInvocations,f.workerRowIndices.length);if(f.workerRowIndices.length)assert.equal(r.rowIndex,f.workerRowIndices[0]);}
 const late=api.advanceNativePassiveGoldClock(api.createNativePassiveGoldClock(),30000,gates);assert.equal(late.workerInvocations,1);assert.equal(late.state.elapsedMs,29000);assert.equal(late.baseGoldAmount,3);
 const drain=api.advanceNativePassiveGoldClock(late.state,30000,gates);assert.equal(drain.workerInvocations,1);assert.equal(drain.state.elapsedMs,28000);
 assert.deepEqual(api.createNativePassiveGoldClock(1234),{lastLogicalMs:1234,elapsedMs:0});
});
test('prepared policy has zero early income and gold3 at first eligible30s pulse; actor suppression leaves global clock independent',()=>{
 let state=api.createNativePassiveGoldClock(),gold=0;
 for(let now=1000;now<=29000;now+=1000){const r=api.advanceNativePassiveGoldClock(state,now,gates);state=r.state;gold+=api.nativePassiveGoldForEligibleActor(r,actor);assert.equal(r.baseGoldAmount,0);}
 assert.equal(gold,0);const r=api.advanceNativePassiveGoldClock(state,30000,gates);assert.equal(r.rowIndex,1);assert.equal(r.rawSoulXp,2);assert.equal(api.nativePassiveGoldForEligibleActor(r,actor),3);
 assert.equal(api.nativePassiveGoldForEligibleActor(r,{...actor,goldGrowthDisabledAD:true}),0);assert.equal(api.nativePassiveGoldForEligibleActor(r,{...actor,validActorAndHeroProperty:false}),0);
 assert.equal(p.admission.xpAwardedByHelper,false);assert.equal(p.profile.initialGold,300);assert.equal(p.profile.currentInstalledProfileObserved,false);
});
test('original actor worker authenticates BYTEAD gating, XPzero early return and unsigned scaled gold requests',()=>{
 assert.equal(p.actorFixtures.length,8);
 for(const f of p.actorFixtures){assert.equal(f.originalPerActorWorker,true);assert.equal(f.payoutCommitted,false);const expected=f.rawSoulXp===0||f.goldGrowthDisabledAD||!f.validActor?[]:[{amount:Math.floor(((f.scaleF4*f.autoGoldByte)>>>0)/1000),reasonW4:6}];assert.deepEqual(f.goldRequests,expected);}
 assert.deepEqual(p.actorFixtures.find(f=>f.goldGrowthDisabledAD).xpRequests,[2]);assert.deepEqual(p.actorFixtures.find(f=>f.rawSoulXp===0).xpRequests,[]);
});
test('source mode remains explicit and immutable, with validated code/row/dependency hashes and input words',async()=>{
 assert.equal(sha(raw),'476b71a057f49f1fd5562878af09795afcdfb5e324c14b6f6924b4ec12565b5b');assert.equal(api.NATIVE_PASSIVE_GOLD_SOURCE.sha256,sha(raw));
 for(const d of p.dependencies)assert.equal(sha(await readFile(d.path)),d.sha256);
 for(const c of p.code){const b=Buffer.from(c.bytesHex,'hex');assert.equal(b.length,c.length);assert.equal(sha(b),c.sha256);}
 for(const r of p.table.rows){const b=Buffer.from(r.rawHex,'hex');assert.equal(sha(b),r.sha256);assert.equal(b[4],2);assert.equal(b.readUInt32LE(0),1);assert.equal(b[62],r.autoGoldByte);}
 assert.equal(p.admission.currentInstalledDynamicManager,false);assert.equal(p.admission.actualGoldPayoutObserved,false);
 for(const v of [-1,0.5,4294967296,NaN])assert.throws(()=>api.createNativePassiveGoldClock(v));
 assert.throws(()=>api.advanceNativePassiveGoldClock(api.createNativePassiveGoldClock(),1000,{}));assert.throws(()=>api.nativePassiveGoldForEligibleActor(api.advanceNativePassiveGoldClock(api.createNativePassiveGoldClock(),1000,gates),{...actor,ordinaryScale1000AndNoIncomeModifiers:false}));
});
