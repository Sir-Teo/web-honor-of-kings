import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {createHash} from 'node:crypto';
import {build} from 'esbuild';
const compiled = await build({entryPoints:['src/native-projectile-hit-clock.ts'],bundle:true,write:false,format:'esm',platform:'node'});
const m = await import('data:text/javascript;base64,'+Buffer.from(compiled.outputFiles[0].text).toString('base64'));
const advance = m.advanceNativeProjectileHitClock;
const create = m.createNativeProjectileHitClock;

test('pure hit clock replays every native-ledger cadence fixture exactly', async () => {
  const raw = await readFile('public/reference/native-combat/angela-s1-hit-cadence.json');
  assert.equal(createHash('sha256').update(raw).digest('hex'),m.NATIVE_PROJECTILE_HIT_CLOCK_SOURCE.proofSha256);
  assert.equal(m.NATIVE_PROJECTILE_HIT_CLOCK_SOURCE.intervalMs,66);
  for (const fixture of JSON.parse(raw).schedulingFixtures) {
    let state = create();
    const events = [];
    for (const actionTime of fixture.actionTimes) {
      const previous = state;
      const eligible = !fixture.ineligibleActionTimes.includes(actionTime);
      const step = advance(state,actionTime,fixture.start,fixture.end,eligible);
      state = step.state;
      if (previous.left || actionTime < fixture.start) continue;
      if (state.left) events.push({kind:'leave',actionTime});
      else if (!eligible) events.push({kind:'ineligible',actionTime});
      else events.push({kind:'eligibleUpdate',actionTime,relative:actionTime-fixture.start,
        workerInvocations:step.workerInvocations,accumulatorAfter:state.accumulatorMs,
        previousAfter:state.previousEligibleRelativeMs});
    }
    assert.deepEqual(events,fixture.events);
  }
});

test('independent components and late first eligibility preserve native interval origins', () => {
  const initial = Object.freeze(create());
  const late = advance(initial,250,200,900,false);
  assert.equal(late.state.firstEligiblePending,true);
  const first = advance(late.state,300,200,900);
  assert.equal(first.workerInvocations,1);
  assert.equal(first.state.accumulatorMs,0);
  assert.equal(first.state.previousEligibleRelativeMs,100);
  const next = advance(first.state,366,200,900);
  assert.equal(next.workerInvocations,1);
  const other = advance(initial,366,200,900);
  assert.equal(other.workerInvocations,1);
  assert.equal(other.state.previousEligibleRelativeMs,166);
  assert.equal(initial.firstEligiblePending,true);
});

test('exact end does not force a check and crossing is terminal without catch-up', () => {
  const first = advance(create(),899,200,900);
  const end = advance(first.state,900,200,900);
  assert.equal(end.workerInvocations,0);
  assert.equal(end.state.accumulatorMs,1);
  assert.equal(end.state.left,false);
  const crossed = advance(end.state,901,200,900);
  assert.equal(crossed.workerInvocations,0);
  assert.equal(crossed.state.left,true);
  assert.equal(advance(crossed.state,1000,200,900).workerInvocations,0);
  assert.equal(advance(create(),901,200,900).workerInvocations,0);
});

test('signed32 accumulator addition wraps and one update cannot drain multiple intervals', () => {
  const backlog = advance(advance(create(),200,200,900).state,400,200,900);
  assert.equal(backlog.workerInvocations,1);
  assert.equal(backlog.state.accumulatorMs,134);
  const sameTime = advance(backlog.state,400,200,900);
  assert.equal(sameTime.workerInvocations,1);
  assert.equal(sameTime.state.accumulatorMs,68);
  const wrapped = advance({...create(),firstEligiblePending:false,accumulatorMs:2147483640},10,0,100);
  assert.equal(wrapped.state.accumulatorMs,-2147483646);
  assert.equal(wrapped.workerInvocations,0);
});

test('helper rejects unsupported action clocks and invalid windows without mutating input', () => {
  const state = Object.freeze(advance(create(),250,200,900).state);
  assert.throws(()=>advance(state,249,200,900),/Nondecreasing/);
  for (const time of [-1,1.5,NaN,Infinity,2147483648]) assert.throws(()=>advance(create(),time,200,900),/signed32/);
  assert.throws(()=>advance(create(),250,900,200),/endMs/);
  assert.throws(()=>advance(create(),250,-1,900),/signed32/);
  assert.equal(state.previousEligibleRelativeMs,50);
});
