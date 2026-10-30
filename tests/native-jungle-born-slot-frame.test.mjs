import test from'node:test';import assert from'node:assert/strict';import{readFile}from'node:fs/promises';import{createHash}from'node:crypto';import{build}from'esbuild';
const bytes=await readFile('public/reference/native-entities/jungle-born-slot-frame.json'),p=JSON.parse(bytes),b=await build({entryPoints:['src/native-jungle-born-slot-frame.ts'],bundle:true,write:false,format:'esm',platform:'node'}),api=await import('data:text/javascript;base64,'+Buffer.from(b.outputFiles[0].text).toString('base64'));
const g={actualSelectedOriginalSlotPrefixReadinessAndTimeMethods:true,actualCDF8OwnerIsSlotWith35Nonzero:true,actualNormalContextRowNullAndOverrideNull:true,actual50028ParametersEmptyConditionsCooldownDependencyAndSharing:true,actualOwnerSkillValidAndEventHandlePrepared:true,actualTimeStateFromInitializationOrSnapshot:true,actualActorDeltaMillisecondsAndNoReentrantMutation:true};
const fresh=()=>({time:{requestCount:0,elapsedMs:0},prefix150:{flag88:false,flag10:false,timer20:0}});
test('whole original Slot, selected Monster prefixes, readiness and Time match composed requests/state',()=>{
 for(const f of p.fixtures){let state={time:{requestCount:f.initialCount,elapsedMs:f.initialElapsed},prefix150:{flag88:f.prefixPaused88,flag10:f.prefixEnabled10,timer20:f.initialTimer20}};
 for(const sample of f.samples){const q=api.nativeJungleBornSlotFrameStepPrepared(state,sample.delta,sample.counter??0,true,g);assert.deepEqual(q.eventUpdateDeltaMs===null?[]:[q.eventUpdateDeltaMs],sample.eventDeltas);assert.deepEqual(q.actionRequest?[{passiveId:q.actionRequest.passiveId,elapsedAtRequest:q.state.time.elapsedMs}]:[],sample.requests);assert.deepEqual(q.state.time,{requestCount:sample.countCC,elapsedMs:sample.elapsedD0});assert.equal(q.state.prefix150.timer20,sample.timer20);if(q.actionRequest)assert.equal(q.actionRequest.actionInstalled,false);state=q.state;}}
});
test('source prefix20 is updated even if slot gate blocks Time; stale event also leaves count untouched',()=>{
 const state=fresh();state.prefix150.timer20=20;
 const q=api.nativeJungleBornSlotFrameStepPrepared(state,66,1,true,g);assert.equal(q.state.prefix150.timer20,-46);assert.deepEqual(q.state.time,state.time);assert.equal(q.actionRequest,null);assert.equal(state.prefix150.timer20,20);
 const stale=api.nativeJungleBornSlotFrameStepPrepared(fresh(),66,0,false,g);assert.equal(stale.eventUpdateDeltaMs,null);assert.deepEqual(stale.state.time,{requestCount:0,elapsedMs:0});
});
test('snapshot count1 is retained; source-unported prefix callbacks and normal readiness are rejected',()=>{
 const c=api.NATIVE_JUNGLE_CURRENT_JAG_BORN_SLOT_PROFILE;
 const q=api.nativeJungleBornSlotFrameStepPrepared({time:{...c.timeSnapshot},prefix150:{...c.prefix150}},66,0,true,g);assert.equal(q.actionRequest,null);assert.equal(q.state.time.elapsedMs,66);
 const active=fresh();active.prefix150.flag10=true;assert.throws(()=>api.nativeJungleBornSlotFrameStepPrepared(active,66,0,true,g),RangeError);
 assert.throws(()=>api.nativeJungleBornSlotFrameStepPrepared(fresh(),66,0,true,{...g,actualNormalContextRowNullAndOverrideNull:false}),RangeError);
 assert.throws(()=>api.nativeJungleBornSlotFrameStepPrepared({time:{requestCount:0,elapsedMs:1},prefix150:fresh().prefix150},66,1,true,g),RangeError);
});
test('new immutable proof joins actual selected owner/provider/slot/event with exact source row',()=>{
 assert.equal(createHash('sha256').update(bytes).digest('hex'),api.NATIVE_JUNGLE_BORN_SLOT_FRAME_SOURCE.sha256);
 assert.equal(p.currentSelectedProfile.passiveId,50028);assert.equal(p.currentSelectedProfile.actorMetaDifficulty,0);assert.equal(p.currentSelectedProfile.currentContextDifficulty,1);assert.equal(p.currentSelectedProfile.historicalExecutionObserved,false);assert.equal(p.captures[1].summary.providerRegistry.selection.targetRVA,'0x2a1baf4');
});
