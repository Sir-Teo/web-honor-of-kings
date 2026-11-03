import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {createHash} from 'node:crypto';

const read = path => readFileSync(new URL('../' + path, import.meta.url));
const sha = bytes => createHash('sha256').update(bytes).digest('hex');
const proof = JSON.parse(read('public/reference/native-equipment/sparkforged-bounce-event.json'));
const fields = JSON.parse(read(proof.dependency.path));

test('Sparkforged bounce event binds the retained concrete factory and phase virtuals', () => {
  assert.equal(sha(read(proof.dependency.path)), proof.dependency.sha256);
  assert.equal(proof.concreteVtable, '0x4760a50');
  assert.equal(proof.factorySizeHex, '0x198');
  assert.deepEqual(proof.phaseSlots, {Enter: '0xb0', Leave: '0xc0', Process: '0xd0'});
  const vt = new Map(proof.vtable.map(e => [e.offset, e.targetRva]));
  assert.deepEqual([vt.get('0xb0'), vt.get('0xc0'), vt.get('0xd0')], ['0x2ed8a90', '0x2ed93c8', '0x2ed8f70']);
  const slots = new Map(proof.relocations.map(e => [e.slotRva, e.targetRva]));
  for (const [slot, target] of Object.entries({
    '0x4b6dcc0': '0x39e2ebc', '0x49e49d0': '0x3a71a6c', '0x4b77708': '0x3a71a5c', '0x4a03480': '0x2ed8758',
    '0x4adf810': '0x2ed8a34', '0x4adf820': '0x2ed8a9c', '0x4adf830': '0x2ed8f7c',
  })) assert.equal(slots.get(slot), target);
  for (const code of proof.code) {
    const raw = Buffer.from(code.bytesHex, 'hex');
    assert.equal(raw.length, code.length);
    assert.equal(sha(raw), code.sha256);
  }
  const fresh = fields.capture.finalSummary.classes.find(c => c.classKind === 'event');
  const prefix = Buffer.from(fresh.factoryPrefixHex, 'hex');
  assert.equal(sha(prefix), proof.captureFactoryPrefix.sha256);
  assert.equal(proof.captureFactoryPrefix.bytesHex, prefix.toString('hex'));
  assert.equal(proof.captureFactoryPrefix.receipt.sha256, sha(prefix));
  assert.ok(prefix.subarray(0, 12).equals(Buffer.from(proof.code.find(c => c.rva === '0x39e2f74').bytesHex, 'hex')));
});

test('Sparkforged setup copies authored speed and Enter clears stop state before role/base callbacks', () => {
  assert.deepEqual(proof.selectedFields, fields.bounce.effectiveFields);
  const fixture = proof.setupEnterFixture;
  assert.equal(fixture.setup.velocity, 30000);
  assert.deepEqual([fixture.setup.gravity134, fixture.setup.waitRotateSpeed13c, fixture.setup.waitRadius140], [0, 0, 0]);
  assert.deepEqual([fixture.afterEnter.stopCondition, fixture.afterEnter.continueState178], [false, false]);
  assert.deepEqual(fixture.calls.map(c => c.leaf), ['shared setup', 'initial role binding', 'base Enter']);
});

test('Sparkforged Process stops for missing or stale required handles while preserving base callbacks', () => {
  assert.equal(proof.processFixtures.length, 9);
  for (const fixture of proof.processFixtures) {
    const valid = fixture.kind === 'valid';
    assert.equal(fixture.afterProcess.stopCondition, !valid);
    assert.equal(fixture.afterProcess.curEffectCount, fixture.effectCountInput);
    assert.deepEqual(fixture.calls.map(c => c.leaf), valid ? ['pre-movement', 'movement', 'base Process'] : ['base Process']);
  }
  assert.deepEqual(proof.processFixtures.filter(f => f.kind === 'valid').map(f => f.effectCountInput), [0, 3]);
  assert.deepEqual(proof.fixtureContract, {targetCalls: 0, wholeSetupEnterProcess: true, wholeTargetWorker78: true, wholeArrivalDispatcher: true, initialRoleBindingExecuted: false, movementExecuted: false, targetSelectionExecuted: false});
  assert.match(proof.limits.join(' '), /actual count admission\/mutation belongs to downstream/);
});

test('Sparkforged generic target worker78 retains its own count guard and parent context forwarding', () => {
  const cases = proof.targetDispatchFixtures;
  assert.deepEqual(cases.map(f => [f.effectCount, f.inputFlag, f.emitted.length]), [[0, 0, 6], [2, 1, 6], [3, 0, 0]]);
  for (const fixture of cases.slice(0, 2)) {
    assert.deepEqual(fixture.emitted.map(c => c.combineId), [0, 0, 0, 911352, 0, 0]);
    for (const call of fixture.emitted) {
      assert.equal(call.parentOrigin, 1135);
      assert.equal(call.parentRef, '0x208000');
      assert.equal(call.dispatcherW7, 0);
      assert.equal(call.stackFlag, !!fixture.inputFlag);
    }
  }
  assert.equal(proof.targetDispatchEndpoint.targetRva, '0x36b0c7c');
});

test('Sparkforged actual arrival forwards target911352 with extra-buff flag and preserves origin224', () => {
  assert.deepEqual(proof.arrivalEndpoints, [{slotRva: '0x4aec300', targetRva: '0x2fdb66c'}, {slotRva: '0x4aec310', targetRva: '0x2fdb714'}]);
  assert.deepEqual(proof.arrivalFixtures.map(f => [f.countInput, f.ownerFlagInput, f.extraBuffInput]), [[1, 0, true], [3, 1, true], [0, 0, false]]);
  for (const fixture of proof.arrivalFixtures) {
    assert.deepEqual(fixture.emitted.map(c => c.combineId), [0, 0, 0, 911352, 0, 0]);
    for (const [index, call] of fixture.emitted.entries()) {
      assert.equal(call.parentOrigin, 1135);
      assert.equal(call.parentRef, '0x207000');
      assert.equal(call.parent1eb, fixture.ownerFlagInput);
      assert.equal(call.parent190, fixture.countInput);
      assert.equal(call.parent194, fixture.countInput);
      if (index < 3) {
        assert.equal(call.kind, 'self');
        assert.equal(call.actorRef, '0x200050');
        assert.deepEqual([call.w4, call.w5], [0, 0]);
      } else {
        assert.equal(call.kind, 'target');
        assert.equal(call.actorRef, '0x200038');
        assert.deepEqual([call.w5, call.w6, call.w7, call.stackFlag], [Number(fixture.extraBuffInput), 0, 0, 0]);
      }
    }
  }
  assert.match(proof.limits.join(' '), /does not prove prior increment timing/);
});
