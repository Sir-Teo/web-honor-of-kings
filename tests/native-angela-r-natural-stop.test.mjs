import test from'node:test';import assert from'node:assert/strict';import{readFileSync}from'node:fs';import{createHash}from'node:crypto';
const sha=b=>createHash('sha256').update(b).digest('hex'),p=JSON.parse(readFileSync('public/reference/native-combat/angela-r-natural-stop.json'));
test('Angela R natural comparison and stop-track native source receipts remain exact',()=>{
 for(const r of[p.generator,...p.dependencies])assert.equal(sha(readFileSync(r.path)),r.sha256,r.path);
 for(const c of p.code){const b=Buffer.from(c.bytesHex,'hex');assert.equal(b.length,c.length);assert.equal(sha(b),c.sha256);assert.equal(c.instructions.length,c.length/4);}
 assert.equal(p.pointerFixups['0x4ad0370'],'0x2d26068');assert.equal(p.pointerFixups['0x4ad03b0'],'0x2d26e90');assert.equal(p.emulation.nativeComparisonAndFlagArithmeticStubs,0);
});
test('whole ActionUpdate natural stop requires strictly greater than3750 and updates clamped time before queueing',()=>{
 assert.equal(p.naturalFixtures.length,9);
 for(const f of p.naturalFixtures){let previous=f.previous;for(const pass of f.passes){const stopped=pass.inputLocalMs>3750;assert.equal(pass.current148,Math.min(pass.inputLocalMs,3750));assert.equal(pass.delta108,pass.current148-previous);previous=pass.current148;
  assert.deepEqual(pass.events.map(e=>e.kind),stopped?['track-update-request','ActionStop-entry','queued-stop-endpoint']:['track-update-request']);assert.equal(pass.events[0].requestedLocalMs,pass.current148);
  if(stopped){assert.equal(pass.events[1].forcedW1,0);assert.equal(pass.events[1].reasonW2,0);assert.equal(pass.events[2].flag231,1);assert.equal(pass.events[2].flag237,1);assert.equal(pass.events[2].flag23a,1);}
 }}
 const equal=p.naturalFixtures.find(f=>f.passes[0].inputLocalMs===3750);assert.equal(equal.passes[0].events.length,1);
});
test('forced stop preserves incoming reason and eligible track37 consumes full duration while restoring Action delta',()=>{
 assert.equal(p.stopFixtures.length,32);
 for(const f of p.stopFixtures){const expected=f.initialFlag23a&&f.reasonW2!==1;assert.equal(Boolean(f.flag23a),expected);assert.deepEqual(f.events[0],{kind:'ActionStop-entry',forcedW1:1,reasonW2:f.reasonW2});const enters=f.events.filter(e=>e.kind==='track37-event-entry');assert.equal(enters.length,Number(expected&&f.trackEnabled));assert.equal(f.delta108,66);assert.equal(f.current148,f.currentBefore);assert.equal(f.trackActive,false);
  if(enters.length){assert.equal(enters[0].actionDelta108,3750);assert.equal(f.trackCurrent68,3750);assert.equal(f.trackPrevious6c,0);assert.equal(f.trackStarts70,1);}
 }
});
test('queue timing and CD execution remain explicitly separate from natural stop request',()=>{
 assert.match(p.contract.queue,/drain timing.*NOT inferred/);assert.match(p.contract.event,/recorder/);assert.ok(p.limits.some(l=>l.includes('queued drain remains open')));
 const t=p.sourceRoot.cooldownTracks.find(t=>t.index===37);assert.ok(t);assert.equal(t.eventFlags9,1);assert.equal(t.eventClass,'AGE::SkillCDTriggerTick');
});
