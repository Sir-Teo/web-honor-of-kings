import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {createHash} from 'node:crypto';

const read = path => readFileSync(new URL('../' + path, import.meta.url));
const sha = bytes => createHash('sha256').update(bytes).digest('hex');
const proof = JSON.parse(read('public/reference/native-equipment/sparkforged-bounce.json'));
const pointer = value => value & 0xffffffffffffffn;
const original = JSON.parse(read('public/reference/native-equipment/sparkforged-program.json'));
const fieldMap = new Map(proof.capture.schema.classes.find(c => c.name === 'AGETemplate::BounceBulletDuration').members.map((f, i) => [f.name, {...f, index: i}]));
const verifyCarrier = (entry, length, expectedSha) => {
  const raw = Buffer.from(entry.bytesHex, 'hex');
  assert.equal(raw.length, length);
  assert.equal(sha(raw), expectedSha);
  return raw;
};

test('Sparkforged bounce reflection retains passive raw carriers and selected lifetime limits', () => {
  for (const dependency of proof.dependencies) assert.equal(sha(read(dependency.path)), dependency.sha256);
  assert.equal(fieldMap.size, 63);
  assert.equal(proof.capture.schema.classes.find(c => c.name === 'AGE::BounceBulletDuration').memberCount, 4);
  const carriers = new Map(proof.capture.rawSchemaCarriers.map(c => [c.file, c]));
  const at = (address, length) => {
    const carrier = carriers.get(`${address.toString(16)}-${length}.bin`);
    assert.ok(carrier);
    assert.equal(carrier.receipt.pid, 4036);
    assert.equal(carrier.receipt.address, `0x${address.toString(16)}`);
    return verifyCarrier(carrier, length, carrier.receipt.sha256);
  };
  for (const cls of proof.capture.schema.classes) {
    const descriptor = at(BigInt(cls.descriptorPointer), 224);
    assert.equal(descriptor.readUInt32LE(24), Number(cls.typeHash));
    assert.equal(descriptor.readUInt32LE(0xcc), cls.memberCount);
    const array = at(pointer(descriptor.readBigUInt64LE(0xb0)), cls.memberCount * 8);
    for (const [index, field] of cls.members.entries()) {
      assert.equal(pointer(array.readBigUInt64LE(index * 8)), BigInt(field.memberPointer));
      const member = at(BigInt(field.memberPointer), 96);
      assert.equal(pointer(member.readBigUInt64LE(8)), BigInt(cls.descriptorPointer));
      assert.equal(member.readInt32LE(76), field.nativeFieldOffset);
      assert.equal(pointer(member.readBigUInt64LE(64)), BigInt(field.typeInfoPointer));
      const type = at(BigInt(field.typeInfoPointer), 96);
      const nativeClass = at(pointer(type.readBigUInt64LE(40)), 32);
      const typeLength = nativeClass.readUInt32LE(8), typeFlags = nativeClass.readUInt32LE(12);
      const typeName = typeFlags < 2 ? nativeClass.subarray(16, 16 + typeLength) : at(pointer(nativeClass.readBigUInt64LE(16)), typeLength);
      assert.equal(typeName.toString(), field.nativeValueTypeName);
      const n = member.readUInt32LE(16), flags = member.readUInt32LE(20);
      const name = flags < 2 ? member.subarray(24, 24 + n) : at(pointer(member.readBigUInt64LE(24)), n);
      assert.equal(name.toString(), field.name);
    }
  }
  assert.equal(proof.capture.finalSummary.registryAndArraysStable, true);
  assert.match(proof.capture.limits.join(' '), /not all repeated/);
  assert.match(proof.capture.limits.join(' '), /truncated at 256/);
});

test('Sparkforged authored bounce overrides join exact property bytes to original constructor defaults', () => {
  const bounce = proof.bounce;
  const program = original.programs.find(p => p.key === bounce.programKey);
  assert.equal(program.sha256, bounce.programSha256);
  const bytes = Buffer.from(program.bytesHex, 'hex');
  assert.deepEqual([bounce.startMs, bounce.durationMs], [0, 4950]);
  const template = Buffer.from(bounce.constructor.templateBytesHex, 'hex');
  for (const [name, value] of Object.entries(bounce.constructor.defaults)) {
    const field = fieldMap.get(name), offset = field.nativeFieldOffset;
    if (field.nativeValueTypeName === 'bool') assert.equal(value, !!template[offset]);
    else if (field.nativeValueTypeName === 'StringId') assert.equal(value.bytesHex, template.subarray(offset, offset + 16).toString('hex'));
    else assert.equal(value, template.readInt32LE(offset));
  }
  for (const prop of bounce.overrides) {
    const field = fieldMap.get(prop.name), offset = prop.sourceByteOffset;
    assert.equal(prop.index, field.index);
    assert.equal(prop.nativeFieldOffset, field.nativeFieldOffset);
    const raw = Buffer.from(prop.rawHex, 'hex');
    assert.equal(bytes[offset], prop.index);
    assert.equal(bytes.readUInt32LE(offset + 1), raw.length);
    assert.ok(bytes.subarray(offset + 5, offset + 5 + raw.length).equals(raw));
    assert.equal(prop.value, prop.nativeType === 'bool' ? !!raw[1] : raw.readInt32LE(1));
  }
  assert.deepEqual(Object.fromEntries(bounce.overrides.map(p => [p.name, p.value])), {
    targetId: 2, attackId: 0, destId: 1, velocity: 30000, searchRadius: 5000, TargetSkillCombine_1: 911352, bExtraBuff: true,
  });
  assert.deepEqual([bounce.constructor.defaults.velocity, bounce.constructor.defaults.searchRadius], [15000, 50000]);
  assert.deepEqual([bounce.effectiveFields.maxTargetCount, bounce.effectiveFields.maxEffectCount, bounce.effectiveFields.bHeroWithPrioritySelection], [1, 3, true]);
  for (const c of bounce.constructor.captures) verifyCarrier(c, c.length, c.sha256);
  assert.equal(bounce.constructor.fixtureContract.targetCalls, 0);
});

test('Sparkforged guard uses signed equality to one and retains both authored condition branches', () => {
  const tracks = original.programs.find(p => p.logicalPath === 'Prefab_Gear/Attack/1135E5').tracks;
  const values = track => Object.fromEntries(track.events[0].properties.map(p => [p.name, p.value]));
  assert.deepEqual(values(tracks[0]), {targetId: 0, bFilterBufferLayers: true, buffId: 911357, buffLayers: 1});
  assert.deepEqual(tracks[1].conditions, [{id: 0, value: false}]);
  assert.deepEqual(values(tracks[1]), {SkillFuncType: 28});
  assert.deepEqual(tracks[2].conditions, [{id: 0, value: true}]);
  assert.deepEqual(values(tracks[2]), {targetId: 0, buffIds: [911357]});
  assert.deepEqual(proof.filter.fixtures.map(f => [f.buff911357Layers, f.constructorOperatorType, f.selectedStagesResult]), [
    [0, 3, false], [1, 3, true], [2, 3, false], [3, 3, false], [-1, 3, false],
  ]);
  assert.deepEqual(proof.filter.conditionBranches, {true: 'RemoveBuff911357', false: 'Function28 ADDMARK911350'});
  for (const code of proof.filter.code) verifyCarrier(code, code.length, code.sha256);
});

test('Sparkforged ADDMARK dispatch and mark threshold retain distinct operation and combine identities', () => {
  const mark = proof.mark;
  assert.equal(mark.jump.bytesHex, '00231332');
  assert.equal(mark.selectedSource.combine.functionType, 28);
  const combine = verifyCarrier(mark.selectedSource.combine, 1048, mark.selectedSource.combine.rowSha256);
  assert.equal(combine.readInt16LE(0xb8), 28);
  assert.equal(combine.readInt32LE(0xc0), 911350);
  const row = verifyCarrier(mark.selectedSource.mark, 272, mark.selectedSource.mark.rowSha256);
  assert.equal(row.readInt32LE(0), 911350);
  assert.deepEqual([row[0x21], row.readInt32LE(0x24), row.readInt32LE(0x2c), row.readInt32LE(0x30), row.readInt32LE(0x38)], [1, 3, 2, 3, 3000]);
  assert.deepEqual(mark.dispatchFixtures[0].payloads, [{markId: 911350, operation: 0, groupByCamp: false, param3: 0, param4: 0}]);
  assert.equal(mark.dispatchFixtures[0].insertionRequests[0].markId, 911350);
  for (const control of mark.dispatchFixtures.slice(1)) assert.deepEqual(control.insertionRequests, []);
  assert.deepEqual(mark.markFixtures[0].steps.map(s => [s.layer, s.newRequests]), [[2, 0], [1, 1], [2, 0], [1, 1], [2, 0]]);
  assert.deepEqual(mark.markFixtures[1].steps.map(s => [s.layer, s.newRequests]), [[1, 0], [2, 0], [1, 1]]);
  assert.deepEqual(mark.markFixtures.slice(2).map(f => f.steps[0]), [{layer: 3, newRequests: 0}, {layer: 2, newRequests: 0}, {layer: 2, newRequests: 0}]);
  assert.equal(mark.fixtureContract.targetCalls, 0);
  for (const code of mark.code) verifyCarrier(code, code.length, code.sha256);
  for (const capture of mark.captureInputs) verifyCarrier(capture, capture.receipt.length, capture.receipt.sha256);
});

test('Sparkforged mark action retains exact P2 bytes and two distinct self children', () => {
  const action = proof.mark.actionProgram;
  const bytes = verifyCarrier(action, 204, action.sha256);
  assert.equal(action.logicalPath, 'Prefab_Gear/Attack/1135P2');
  assert.deepEqual([action.durationMs, action.startMs], [100, 0]);
  assert.deepEqual(Object.fromEntries(action.properties.map(p => [p.name, p.value])), {targetId: 0, SelfSkillCombineID_1: 911355, SelfSkillCombineID_2: 911357});
  for (const p of action.properties) {
    const raw = Buffer.from(p.rawHex, 'hex'), offset = p.sourceByteOffset;
    assert.equal(bytes[offset], p.index);
    assert.equal(bytes.readUInt32LE(offset + 1), raw.length);
    assert.ok(bytes.subarray(offset + 5, offset + 5 + raw.length).equals(raw));
    assert.equal(raw.readInt32LE(1), p.value);
  }
  assert.match(proof.limits.join(' '), /no bounce runtime fidelity/);
});
