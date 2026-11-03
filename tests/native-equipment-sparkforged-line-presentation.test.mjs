import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { createHash } from 'node:crypto';

const read = path => readFileSync(new URL('../' + path, import.meta.url));
const sha = bytes => createHash('sha256').update(bytes).digest('hex');
const proof = JSON.parse(read('public/reference/native-equipment/sparkforged-beam-presentation.json'));
const line = proof.line;
const byName = name => {
  const fixture = line.fixtures.find(f => f.name === name);
  assert.ok(fixture, name);
  return fixture;
};
const floatBits = value => {
  const bytes = Buffer.alloc(4);
  bytes.writeFloatLE(value);
  return bytes.readUInt32LE();
};
const fromBits = value => {
  const bytes = Buffer.alloc(4);
  bytes.writeUInt32LE(value);
  return bytes.readFloatLE();
};
const matrixBytes = values => {
  const bytes = Buffer.alloc(64);
  values.forEach((v, i) => bytes.writeFloatLE(v, i * 4));
  return bytes.toString('hex');
};

test('Sparkforged line presentation retains its source asset and exact serialized width keys', () => {
  assert.equal(sha(read(proof.dependency.path)), proof.dependency.sha256);
  const visual = JSON.parse(read(proof.dependency.path));
  const prefab = visual.assets.prefabs.find(p => p.join.kind === 'beam' && p.join.suffix === '_LOD4');
  const renderer = prefab.objects.find(o => o.type === 'LineRenderer');
  assert.deepEqual(line.sourceAsset.join, prefab.join);
  assert.equal(line.sourceAsset.rendererIdentity, renderer.identity);
  assert.equal(line.sourceAsset.widthMultiplier, 2);
  assert.deepEqual(line.sourceAsset.widthKeys, renderer.data.m_Parameters.widthCurve.m_Curve);
  assert.deepEqual(line.sourceAsset.widthKeys.map(k => [k.time, k.value, k.weightedMode]), [
    [0, 0.5000019073486328, 0], [1, 0.5151481628417969, 0],
  ]);
  const keys = Buffer.from(line.sourceAsset.packedKeyBytesHex, 'hex');
  assert.equal(keys.length, 56);
  for (const [i, key] of line.sourceAsset.widthKeys.entries()) {
    for (const [j, field] of ['time', 'value', 'inSlope', 'outSlope'].entries()) {
      assert.equal(keys.readUInt32LE(i * 28 + j * 4), floatBits(key[field]));
    }
    assert.equal(keys.readInt32LE(i * 28 + 16), key.weightedMode);
    assert.equal(keys.readUInt32LE(i * 28 + 20), floatBits(key.inWeight));
    assert.equal(keys.readUInt32LE(i * 28 + 24), floatBits(key.outWeight));
  }
  assert.equal(line.nativeImage.sha256, '85e7f264d19b79e356666b431e51d0f8a541062c7579d7baa53bd9d10fe39a31');
  assert.equal(line.nativeImage.recovery.output_sha256, line.nativeImage.sha256);
  assert.equal(line.nativeImage.recovery.target_executed, false);
});

test('Sparkforged source gradient reproduces every native RGBA, time and mode field', () => {
  const g = line.sourceGradient;
  const source = g.source.gradient;
  const packed = Buffer.from(g.packing.packedBytesHex, 'hex');
  assert.equal(packed.length, 0xa4);
  assert.equal(sha(packed), g.packing.packedSha256);
  assert.equal(g.packing.sourceAllFieldsEqualOriginalSetterPack, true);
  assert.equal(g.packing.packedSha256, '3f59b0ed3b6906bacabcefae66ec67c6582f274bd8dd1e6eccea476f5f2b1966');
  assert.deepEqual([g.packing.colorTimesOffset, g.packing.alphaTimesOffset,
    g.packing.numColorKeysOffset, g.packing.numAlphaKeysOffset,
    g.packing.modeOffset, g.packing.colorSpaceOffset], ['0x80', '0x90', '0xa0', '0xa1', '0xa2', '0xa3']);
  for (let i = 0; i < 8; i++) {
    for (const [j, field] of ['r', 'g', 'b', 'a'].entries()) {
      assert.equal(packed.readUInt32LE(i * 16 + j * 4), floatBits(source['key' + i][field]));
    }
    assert.equal(packed.readUInt16LE(0x80 + i * 2), source['ctime' + i]);
    assert.equal(packed.readUInt16LE(0x90 + i * 2), source['atime' + i]);
  }
  assert.deepEqual([...packed.subarray(0xa0)], [2, 2, 0, 255]);
  const registrations = new Map(g.icallRegistrations.map(r => [r.name, r.targetRva]));
  assert.equal(registrations.get('UnityEngine.Gradient::Init'), '0x9a1e4c');
  assert.equal(registrations.get('UnityEngine.LineRenderer::SetColorGradient'), '0x966140');
  assert.equal(registrations.get('UnityEngine.LineRenderer::GetColorGradientCopy'), '0x966090');
  assert.deepEqual(g.evaluate.filter(e => e.modeControl === undefined).map(e => e.rgbaBytes), [
    [4, 78, 255, 255], [98, 145, 255, 255], [193, 211, 255, 255],
    [255, 255, 255, 255], [255, 255, 255, 255],
  ]);
  assert.equal(g.evaluate.find(e => e.modeControl === 1).rgbaU32, 0xffffffff);
  assert.deepEqual(g.firstColor.f32Bits, [4, 78, 255, 255].map(b => floatBits(b / 255)));
});

test('Sparkforged false active-color-space field reaches the native job without a global dependency', () => {
  const field = line.applyActiveColorSpace;
  assert.equal(field.sourceValue, false);
  assert.equal(field.runtimeOffset, '0x28a');
  assert.equal(Buffer.from(field.literal.nameBytesHex, 'hex').toString(), 'm_ApplyActiveColorSpace\0');
  assert.equal(Buffer.from(field.literal.typeBytesHex, 'hex').toString(), 'bool\0');
  assert.deepEqual(field.fieldFixtures.map(f => [f.sourceByte, f.initialFieldPoison, f.fieldByteAfter]), [
    [false, '0xa5', 0], [true, '0xa5', 1],
  ]);
  for (const f of field.fieldFixtures) {
    assert.deepEqual(f.trace.map(t => t.kind), ['typed field registration', 'typed reader query']);
    assert.equal(f.trace[0].nameRva, '0x19265b');
    assert.equal(f.trace[0].fieldAddress, '0x2000128a');
    assert.equal(f.trace[1].typeLiteral, 'bool');
    assert.equal(f.trace[1].resultMode, 1);
  }
  assert.deepEqual(field.jobFixtures.map(f => f.jobColorConversion99), [false, false, false, true]);
  for (const f of field.jobFixtures.filter(f => !f.applyActiveColorSpace)) {
    assert.equal(f.activeSpaceControl, 'not read');
  }
  const reader = field.code.find(c => c.rva === '0x192d688');
  assert.ok(reader.assembly.includes('192d6f4: ldrb w8, [x8]'));
  assert.ok(reader.assembly.includes('192d6f8: strb w8, [x20]'));
  assert.equal(line.preparedInputs.incomingStackByte8, false);
});

test('Sparkforged alignment0 world-space job copies both explicit matrices and skips the local transform', () => {
  const first = [1, 0, 0, 0, 0, 0, 1, 0, 0, -1, 0, 0, 0, 0, 0, 1];
  const second = [1, 0, 0, 0, 0, 0, -1, 0, 0, 1, 0, 0, 0, 0, 0, 1];
  for (const f of line.applyActiveColorSpace.jobFixtures) {
    assert.equal(f.worldSpace, true);
    assert.equal(f.alignment, 0);
    assert.equal(f.firstMatrixBytes, matrixBytes(first));
    assert.equal(f.secondMatrixBytes, matrixBytes(second));
    assert.deepEqual(f.localMatrixTranslationIgnored, [101, 102, 103]);
  }
  assert.equal(byName('identity').vertexBytesHex, byName('cameraZ90').vertexBytesHex);
  assert.deepEqual(byName('cameraX90').vertices.map(v => v.position),
    byName('identity').vertices.map(v => [v.position[0], 0, -v.position[1]]));
  assert.deepEqual(byName('cameraTranslation').vertices.map(v => v.colorU32),
    [0xffff4e04, 0xffff4e04, 0xffffffff, 0xffffffff]);
  assert.equal(byName('identity').vertices[0].wordsU32[1], 0x3f00001f);
  assert.equal(byName('cameraTranslation').vertices[0].wordsU32[1], 0xbf000020);
  assert.match(line.preparedInputs.matrixAdmission, /no live camera/);
});

test('Sparkforged native line carriers preserve all vertex words and u16 indices', () => {
  assert.equal(line.fixtures.length, 12);
  for (const f of line.fixtures) {
    const bytes = Buffer.from(f.vertexBytesHex, 'hex');
    const indices = Buffer.from(f.indexBytesHex, 'hex');
    assert.equal(bytes.length, 96);
    assert.equal(sha(bytes), f.vertexBytesSha256);
    assert.equal(indices.length, 12);
    assert.deepEqual(Array.from({ length: 6 }, (_, i) => indices.readUInt16LE(i * 2)), [0, 1, 2, 1, 3, 2]);
    assert.deepEqual(f.indices, [0, 1, 2, 1, 3, 2]);
    f.vertices.forEach((v, i) => {
      const raw = bytes.subarray(i * 24, i * 24 + 24);
      assert.equal(v.bytesHex, raw.toString('hex'));
      assert.deepEqual(v.wordsU32, Array.from({ length: 6 }, (_, j) => raw.readUInt32LE(j * 4)));
      assert.equal(v.colorU32, raw.readUInt32LE(12));
      assert.deepEqual(v.uv, [raw.readFloatLE(16), raw.readFloatLE(20)]);
      if (f.name !== 'cameraRayCollinear') assert.deepEqual(v.position, [0, 4, 8].map(o => raw.readFloatLE(o)));
    });
    for (const event of f.events.filter(e => e.kind === 'free request')) {
      assert.equal(event.allocatorHandleX0, '0x1');
      assert.equal(event.memoryX1, '0x40000000');
      assert.equal(event.valueW2, 1);
    }
  }
});

test('Sparkforged FRECPE table and exponent controls retain the original intrinsic input domain', () => {
  const reciprocal = line.reciprocalEstimate;
  assert.equal(reciprocal.instructionRva, '0xd80504');
  assert.equal(reciprocal.instructionBytesHex, '03d8a14e');
  assert.equal(reciprocal.table.length, 256);
  const tableBytes = Buffer.alloc(256 * 4);
  reciprocal.table.forEach((word, i) => {
    tableBytes.writeUInt32LE(word, i * 4);
    assert.ok(Number.isFinite(fromBits(word)) && fromBits(word) > 0);
    if (i) assert.ok(word <= reciprocal.table[i - 1]);
  });
  assert.equal(sha(tableBytes), '12db807ed924e92fbef6caf1139ff28cec64ad1c5586b7947881dd1d5301dd66');
  assert.equal(reciprocal.table[0], 0x3f7f8000);
  assert.equal(reciprocal.table.at(-1), 0x3f000000);
  assert.equal(reciprocal.controls.length, 42);
  assert.deepEqual([...new Set(reciprocal.controls.map(c => (c.inputBits >>> 23) & 255))], [80, 100, 107, 120, 127, 140, 160]);
  for (const c of reciprocal.controls) {
    const exponent = (c.inputBits >>> 23) & 255;
    assert.equal(c.estimateBits, reciprocal.table[(c.inputBits & 0x7fffff) >>> 15] - (exponent - 127) * 0x800000);
    assert.ok(Number.isFinite(fromBits(c.estimateBits)) && fromBits(c.estimateBits) > 0);
  }
  const geometry = line.code.find(c => c.rva === '0xd80290');
  assert.equal(Buffer.from(geometry.bytesHex, 'hex').subarray(0x274, 0x278).toString('hex'), reciprocal.instructionBytesHex);
  assert.match(reciprocal.contract, /exceptional FPCR\/domain behavior not claimed/);
});

test('Sparkforged zero, nearzero and projection-collinear outputs keep their native scope', () => {
  const zero = byName('zeroLength');
  assert.deepEqual(zero.vertices[0].position, zero.vertices[2].position);
  assert.deepEqual(zero.vertices[1].position, zero.vertices[3].position);
  assert.deepEqual(zero.vertices.map(v => v.uv[0]), [0, 0, 0, 0]);
  assert.ok(zero.vertices.every(v => v.colorU32 === 0xffff4e04));
  assert.equal(byName('nearLength1e-10').vertices[2].wordsU32[4], 0x38d1b718);
  assert.equal(byName('nearLength1e-16').vertices[2].wordsU32[4], 0x2edbe700);
  const radial = byName('cameraRayCollinear');
  for (const v of radial.vertices) {
    assert.deepEqual(v.wordsU32.slice(0, 3), [0x7fc00000, 0x7fc00000, 0x7fc00000]);
    assert.ok(v.wordsU32.slice(0, 3).every(word => Number.isNaN(fromBits(word))));
    assert.deepEqual(v.position, ['nan', 'nan', 'nan']);
  }
  assert.equal(proof.fixtureContract.targetHelperCalls, 0);
  assert.equal(proof.fixtureContract.activeCommandJournalAcceptance, false);
  assert.equal(proof.fixtureContract.actualNativeBeamRender, false);
  assert.equal(proof.fixtureContract.actualLiveCameraSelection, false);
  assert.match(proof.limits.join(' '), /explicit policy/);
});

test('Sparkforged line, gradient and Transfer code retain exact source bytes and bounds', () => {
  for (const code of [...line.code, ...line.sourceGradient.code, ...line.applyActiveColorSpace.code]) {
    const bytes = Buffer.from(code.bytesHex, 'hex');
    assert.equal(bytes.length, code.length, code.rva);
    assert.equal(sha(bytes), code.sha256, code.rva);
    if (code.fdeLength !== undefined) assert.equal(code.length, code.fdeLength);
  }
  assert.equal(line.icallRegistrations.find(r => r.name === 'UnityEngine.LineRenderer::BakeMesh').targetRva, '0x9656f8');
  assert.ok(line.code.find(c => c.rva === '0x9656f8').assembly.includes('965d88: bl #0xd80290'));
});
