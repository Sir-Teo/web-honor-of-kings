import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {createHash} from 'node:crypto';

const read = path => readFileSync(new URL('../' + path, import.meta.url));
const sha = bytes => createHash('sha256').update(bytes).digest('hex');
const proof = JSON.parse(read('public/reference/native-equipment/sparkforged-bounce-flight.json'));

test('Sparkforged ordinary objectSpace0 birth uses actor0 physical pose independently of authored target reference', () => {
  for (const dep of [...proof.dependencies, ...proof.birth.dependencies, proof.step.sourceProof]) assert.equal(sha(read(dep.path)), dep.sha256);
  assert.deepEqual(proof.birth.selectedSource.fields, {targetId: 2, objectSpaceId: 0, targetPosition: {reference: '_TargetPos'}});
  assert.equal(proof.birth.ordinaryFlags.bTargetPosition145, false);
  const poses = proof.birth.fixtures;
  assert.notDeepEqual(poses[0].target, poses[1].target);
  assert.deepEqual(poses.map(f => f.outputPosition), [[1000, 200, 3000], [1000, 200, 3000], [0, 0, 0], [9000, 100, 8000]]);
  for (const f of poses.slice(0, 2)) assert.deepEqual(f.outputForward, f.forward);
  for (const f of proof.birth.roleCopyFixtures) {
    assert.equal(f.execution130, f.source);
    assert.equal(f.execution118, f.target);
    assert.notEqual(f.execution130, f.execution118);
  }
  assert.match(proof.birth.actorRoles.creation, /not Execution-clone Target4AEC310/);
});

test('Sparkforged actual runner supplies event-relative timestamps through the concrete Process thunk', () => {
  assert.deepEqual(proof.step.runnerFixtures.map(f => [f.trackCurrent, f.eventStart, f.processTimestamp]), [[250, 100, 150], [3300, 3300, 0]]);
  const cases = proof.step.fixtures;
  assert.equal(cases[9].oldTime, 1234);
  assert.equal(cases[9].newTime, 1334);
  assert.deepEqual(cases[9].events[0], {kind: 'snapSetter', position: [3000, 0, 0]});
  for (const f of cases) assert.equal(f.lastTime, f.newTime);
});

test('Sparkforged original travel reaches horizontally at equality and normalizes the full3D remaining vector', () => {
  const cases = proof.step.fixtures;
  assert.equal(cases.length, 15);
  assert.deepEqual(cases.slice(0, 5).map(f => f.events[0]), [
    {kind: 'travelSetter', position: [0, 0, 0]}, {kind: 'travelSetter', position: [30, 0, 0]},
    {kind: 'travelSetter', position: [2970, 0, 0]}, {kind: 'snapSetter', position: [3000, 0, 0]},
    {kind: 'snapSetter', position: [3000, 0, 0]},
  ]);
  assert.deepEqual(cases[5].events[0], {kind: 'travelSetter', position: [1782, 2376, 0]});
  assert.deepEqual(cases[6].events[0], {kind: 'snapSetter', position: [3000, 4000, 0]});
  assert.deepEqual(cases[7].events[0], {kind: 'snapSetter', position: [0, 4000, 0]});
  assert.deepEqual(cases[13].events[0], {kind: 'travelSetter', position: [18, 0, 24]});
  for (const f of cases) assert.equal(f.events.length, f.events[0].kind === 'snapSetter' ? 2 : 1);
  for (const f of cases.filter(f => f.events.length === 2)) assert.equal(f.events[1].count, 1);
});

test('Sparkforged wrapping controls remain source arithmetic evidence with explicit ordinary-subset limits', () => {
  const cases = proof.step.fixtures;
  assert.deepEqual(cases[8].events[0].position, [-30, 0, 0]);
  assert.deepEqual(cases[10].events[0].position, [600, 0, 0]);
  assert.deepEqual(cases[11].events[0].position, [-2147477, 0, 0]);
  for (const section of [proof.birth, proof.step]) for (const code of [...section.code, ...(section.roleCode ?? [])]) {
    const raw = Buffer.from(code.bytesHex, 'hex');
    assert.equal(raw.length, code.length);
    assert.equal(sha(raw), code.sha256);
  }
  assert.equal(proof.step.targetCalls, 0);
  assert.equal(proof.fixtureContract.actualActorAllocation, false);
  assert.equal(proof.fixtureContract.actualDamage, false);
  assert.match(proof.limits.join(' '), /bounded nonnegative event time/);
});

test('Sparkforged original consumer overwrites initializer category16 while keeping equipment origin1135 distinct', () => {
  const category = proof.childCategory;
  assert.equal(category.targetCalls, 0);
  assert.equal(category.fixtures.length, 18);
  for (const dep of category.dependencies) assert.equal(sha(read(dep.path)), dep.sha256);
  for (const f of category.fixtures) {
    const use = f.consumer.childUses[0], expected = f.useMode === 1 || f.useMode === 4 ? 2 : f.origin;
    assert.equal(f.consumer.afterInitializer[0].use54, 16);
    assert.equal(f.consumer.input.hurt178, 0);
    assert.equal(use.use54, expected);
    assert.equal(use.useC8, 1135);
    assert.equal(f.categoryCopy.hurt178, expected);
  }
  for (const code of category.code) {
    const raw = Buffer.from(code.bytesHex, 'hex');
    assert.equal(raw.length, code.length);
    assert.equal(sha(raw), code.sha256);
  }
});

test('Sparkforged whole motion retargets once, preserves time and stops after the third actual arrival',()=>{
  for(const dep of proof.tail.dependencies)assert.equal(sha(read(dep.path)),dep.sha256);
  const cases=proof.tail.fixtures;
  assert.equal(cases.length,6);
  assert.deepEqual(cases.map(f=>[f.countAfter,f.destAfter,f.cache80After,f.stop118]),[
    [1,'0x0','0x0',false],[1,'0x210000','0x210000',false],
    [2,'0x0','0x0',false],[2,'0x210000','0x210000',false],
    [3,'0x205000','0x205000',true],[3,'0x205000','0x205000',true],
  ]);
  for(const f of cases){
    assert.equal(f.lastTime,1000);assert.deepEqual(f.positionAfter,[3000,0,0]);
    assert.equal(f.events.filter(e=>e.kind==='arrivalReceiver').length,1);
    assert.equal(f.events.filter(e=>e.kind==='selector').length,f.countAfter<3?1:0);
  }
  for(const code of proof.tail.code){const raw=Buffer.from(code.bytesHex,'hex');assert.equal(raw.length,code.length);assert.equal(sha(raw),code.sha256);}
});
