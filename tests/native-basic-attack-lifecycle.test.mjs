import test from'node:test';import assert from'node:assert/strict';import{readFile}from'node:fs/promises';import{createHash}from'node:crypto';import{build}from'esbuild';
const b=await build({entryPoints:['src/native-basic-attack-lifecycle.ts'],bundle:true,write:false,format:'esm',platform:'node'}),m=await import('data:text/javascript;base64,'+Buffer.from(b.outputFiles[0].text).toString('base64'));
const raw=await readFile('public/reference/native-combat/basic-attack-lifecycle.json'),p=JSON.parse(raw),hash=b=>createHash('sha256').update(b).digest('hex');
const admission={reachedFlag:1,hitTickAlreadyConsumed:false,originalChildContext:true,executionVictimMatchesDestination:true,nativeRecipientAndCombineAdmission:true};
test('lifecycle binds source proofs, result alias ARM64 fixtures, exact recipient/combine and stop order',async()=>{
 assert.equal(hash(raw),m.NATIVE_BASIC_ATTACK_LIFECYCLE_SOURCE.sha256);for(const d of p.dependencies)assert.equal(hash(await readFile('public'+d.url)),d.sha256);
 assert.deepEqual(p.fixtures.map(f=>f.encodedConditionResult),['0x3000100','0x3000101']);
 for(const profile of p.profiles){
  const i=m.NATIVE_BASIC_ATTACK_LIFECYCLE_INPUTS[profile.skillId];assert.equal(i.targetCombine,profile.targetCombine);assert.equal(i.moveEndMs,profile.moveWindowMs[1]);
  const program=p.programs.find(p=>p.key===profile.childKey),hit=program.tracks.find(t=>t.index===profile.hitTrack);
  assert.equal(hit.events[0].properties.find(p=>p.name==='TargetSkillCombine_1').value,i.targetCombine);
  assert.deepEqual(program.tracks.filter(t=>t.eventClass==='AGE::StopTrack').map(t=>t.events[0].properties.find(p=>p.name==='trackId').value),i.stopTrackOrder);
 }
 assert.equal(p.startup.immediateAuthored,false);assert.equal(p.recipient.templateDefaults.targetProbability1,100);
});
test('movement boundary uses supplied child clocks and never invents an overshoot final step',()=>{
 assert.deepEqual(m.nativeOrdinaryBasicMovementClock(14200,0,66,false),{kind:'update',deltaActionMs:66,previousRelativeMs:66});
 assert.equal(m.nativeOrdinaryBasicMovementClock(14200,4900,4950,false).deltaActionMs,50);
 assert.deepEqual(m.nativeOrdinaryBasicMovementClock(14200,4900,4951,false),{kind:'leave',previousRelativeMs:4900});
 assert.equal(m.nativeOrdinaryBasicMovementClock(16900,3000,3001,false).kind,'leave');
 assert.equal(m.nativeOrdinaryBasicMovementClock(16900,0,66,true).kind,'inactive');
 assert.throws(()=>m.nativeOrdinaryBasicMovementClock(16900,100,99,false),/Increasing/);
});
test('reached condition requests target victim once and preserves distinct HouYi source combines',()=>{
 assert.deepEqual(m.nativeOrdinaryBasicHitRequests(14200,admission).requests,[{combineId:142000,recipient:'execution-victim'}]);
 const r=m.nativeOrdinaryBasicHitRequests(16900,admission);assert.equal(r.damageCommitted,false);assert.deepEqual(r.requests,[{combineId:169920,recipient:'source'},{combineId:169910,recipient:'source'},{combineId:169000,recipient:'execution-victim'}]);
 assert.equal(m.nativeOrdinaryBasicHitRequests(16900,{...admission,hitTickAlreadyConsumed:true}).requests.length,0);
 assert.equal(m.nativeOrdinaryBasicHitRequests(14200,{...admission,reachedFlag:0}).hitTickConsumed,false);
 const failed=m.nativeOrdinaryBasicHitRequests(14200,{...admission,nativeRecipientAndCombineAdmission:false});assert.equal(failed.hitTickConsumed,true);assert.equal(failed.requests.length,0);
 assert.throws(()=>m.nativeOrdinaryBasicHitRequests(14200,{...admission,executionVictimMatchesDestination:false}),/guards/);
});
test('ordinaryfreshzeroDurationentryaddendumpreservesoriginalproofandwaitingseparatefromleave',async()=>{const raw=await readFile('public/reference/native-combat/basic-attack-zero-entry.json'),z=JSON.parse(raw);assert.equal(hash(raw),m.NATIVE_BASIC_ATTACK_ZERO_ENTRY_SOURCE.sha256);for(const d of z.dependencies)assert.equal(hash(await readFile('public'+d.url)),d.sha256);assert.equal(z.correction.historicalProofPreserved,true);for(const f of z.fixtures){const r=m.nativeOrdinaryBasicMovementClock(f.skillId,0,f.currentMs,false);assert.equal(r.kind,f.events.length?'update':'waiting');if(r.kind==='update')assert.equal(r.deltaActionMs,1);else assert.deepEqual(r,{kind:'waiting',previousRelativeMs:0});}for(const c of z.code)assert.equal(hash(Buffer.from(c.bytesHex,'hex')),c.sha256);});
const browserBundle=await build({entryPoints:['src/browser-basic-attack.ts'],bundle:true,write:false,format:'esm',platform:'node'}),browser=await import('data:text/javascript;base64,'+Buffer.from(browserBundle.outputFiles[0].text).toString('base64'));
test('ordinarybrowserflightzeroatdestinationcannotconsumehitandwaitdoesnotpoisonlatermovement',()=>{for(const id of[14200,16900]){const f=browser.createBrowserOrdinaryBasicFlight(id,7,{x:0,y:0,z:0});for(let i=0;i<2;i++){assert.deepEqual(browser.advanceBrowserOrdinaryBasicFlight(f,0,{x:0,y:0,z:0},true),[]);assert.equal(f.childMs,0);assert.equal(f.previousMovementMs,0);assert.equal(f.movementLeft,false);assert.equal(f.hitConsumed,false);assert.equal(f.ended,false);assert.deepEqual(f.positionRaw,{x:0,y:0,z:0});}assert.deepEqual(browser.advanceBrowserOrdinaryBasicFlight(f,1,{x:1000,y:0,z:0},true),[]);assert.equal(f.childMs,1);assert.equal(f.previousMovementMs,1);assert.equal(f.movementLeft,false);assert.equal(f.positionRaw.x,id===14200?12:18);}});
test('ordinarywaitingthenpositivearrivaldispatchesonceandactualendcrossingstillleaves',()=>{const f=browser.createBrowserOrdinaryBasicFlight(16900,9,{x:0,y:0,z:0});browser.advanceBrowserOrdinaryBasicFlight(f,0,{x:1,y:0,z:0},true);assert.equal(browser.advanceBrowserOrdinaryBasicFlight(f,1,{x:1,y:0,z:0},true).length,3);assert.equal(f.hitConsumed,true);assert.deepEqual(browser.advanceBrowserOrdinaryBasicFlight(f,1,{x:1,y:0,z:0},true),[]);const expired=browser.createBrowserOrdinaryBasicFlight(16900,9,{x:0,y:0,z:0});browser.advanceBrowserOrdinaryBasicFlight(expired,0,{x:1,y:0,z:0},true);assert.deepEqual(browser.advanceBrowserOrdinaryBasicFlight(expired,3001,{x:1,y:0,z:0},true),[]);assert.equal(expired.movementLeft,true);assert.equal(expired.hitConsumed,false);});
