import test from'node:test';import assert from'node:assert/strict';import{readFileSync}from'node:fs';import{createHash}from'node:crypto';
const sha=b=>createHash('sha256').update(b).digest('hex'),p=JSON.parse(readFileSync('public/reference/native-combat/angela-r-queued-stop.json'));
test('queued-stop append, manager pre/post drains and full Action source receipts remain exact',()=>{
 for(const r of[p.generator,p.harnessDefinition,...p.dependencies])assert.equal(sha(readFileSync(r.path)),r.sha256,r.path);
 for(const c of p.code){const b=Buffer.from(c.bytesHex,'hex');assert.equal(b.length,c.length);assert.equal(sha(b),c.sha256);assert.equal(c.instructions.length,c.length/4);}
 assert.equal(p.pointerFixups['0x4b23fd0'],'0x3502c18');assert.equal(p.pointerFixups['0x4b240a0'],'0x3504510');assert.equal(p.pointerFixups['0x4a7e6f8'],'0x26b6f34');assert.equal(p.pointerFixups['0x4ad0380'],'0x2d265f8');assert.equal(p.pointerFixups['0x4ad0390'],'0x2d267d0');assert.equal(p.emulation.queueAppendOrDrainSelectionStubs,0);assert.equal(p.emulation.completeOriginalManagerUpdate,true);assert.equal(p.emulation.completeOriginalActionStop,true);
});
test('ordinary natural stop drains after active updates within the same original manager invocation',()=>{
 assert.equal(p.fixtures.length,11);
 for(const f of p.fixtures.filter(f=>f.kind==='natural-during-update')){
  const stop=f.previous+f.inputDelta>3750;assert.equal(f.queueCountBeforeManager,0);assert.equal(f.queueCountAfter,0);assert.equal(f.current148,Math.min(f.previous+f.inputDelta,3750));assert.equal(f.delta108,f.current148-f.previous);
  assert.equal(f.events[0].kind,'manager-enter');assert.equal(f.events[1].kind,'original-action-wrapper');assert.equal(f.events[1].incomingDelta,f.inputDelta);assert.equal(f.events[2].kind,'track-update-request');
  const stops=f.events.filter(e=>e.kind==='ActionStop-entry'),entries=f.events.filter(e=>e.kind==='track37-event-entry');assert.equal(stops.length,stop?2:0);assert.equal(entries.length,Number(stop));
  if(stop){assert.deepEqual(stops.map(e=>[e.forcedW1,e.reasonW2,e.phase]),[[0,0,'active-action-updates'],[1,0,'post-action-drain']]);assert.equal(entries[0].phase,'post-action-drain');assert.equal(entries[0].actionDelta108,3750);assert.equal(entries[0].actionCurrent148,3750);assert.ok(f.events.findIndex(e=>e.kind==='original-queue-append-exit')<f.events.indexOf(stops[1]));assert.ok(f.events.indexOf(stops[1])<f.events.indexOf(entries[0]));}
 }
 const frame=p.fixtures.find(f=>f.kind==='natural-during-update'&&f.inputDelta===66);assert.equal(frame.current148,3750);assert.equal(frame.delta108,54);
});
test('original appender stores the generation-valid handle and clears it after enabled drain',()=>{
 for(const f of p.fixtures){const entries=f.events.filter(e=>e.kind==='original-queue-append-entry'),exits=f.events.filter(e=>e.kind==='original-queue-append-exit');assert.equal(entries.length,exits.length);
  for(const e of exits){assert.equal(e.queueCountAfter,1);assert.equal(e.storedPointer,'0x200000');assert.equal(e.storedGeneration,7);const b=Buffer.from(e.storedHandleHex,'hex');assert.equal(b.length,24);assert.equal(b.readBigUInt64LE(),0x200000n);assert.equal(b.readUInt32LE(8),7);}
  assert.equal(f.queueCountAfter,f.managerEnabled?0:f.queueCountBeforeManager);
 }
});
test('prequeued stops drain before active updates; reason1 survives only as false23a, not a stored queue reason',()=>{
 for(const f of p.fixtures.filter(f=>f.kind==='prequeued'&&f.managerEnabled)){
  assert.equal(f.queueCountBeforeManager,1);const stops=f.events.filter(e=>e.kind==='ActionStop-entry');assert.deepEqual(stops.map(e=>[e.forcedW1,e.reasonW2,e.phase]),[[0,f.incomingReasonBeforeQueue,'external-before-manager'],[1,0,'pre-action-drain']]);
  const enabled=f.incomingReasonBeforeQueue!==1;assert.equal(Boolean(f.flag23a),enabled);assert.equal(Boolean(f.events.find(e=>e.kind==='original-queue-append-exit').flag23aAtQueue),enabled);
  const enters=f.events.filter(e=>e.kind==='track37-event-entry');assert.equal(enters.length,Number(enabled));if(enabled)assert.equal(enters[0].phase,'pre-action-drain');assert.ok(!f.events.some(e=>e.kind==='original-action-wrapper'));
 }
 const paused=p.fixtures.find(f=>!f.managerEnabled);assert.equal(paused.queueCountAfter,1);assert.ok(!paused.events.some(e=>e.kind==='track37-event-entry'));assert.equal(paused.events.filter(e=>e.kind==='ActionStop-entry').length,1);
});
test('fixture scope preserves event/CD and later-map lifetime boundaries',()=>{
 assert.ok(p.limits.some(l=>l.includes('manager dictionary removal is a recorder')));assert.ok(p.limits.some(l=>l.includes('not an arbitrary render frame')));assert.match(p.contract.track,/Eventbody remains a recorder/);assert.match(p.contract.reason,/not by a stored reason field/);
});
