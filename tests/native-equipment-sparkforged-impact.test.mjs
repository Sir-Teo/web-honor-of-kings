import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { createHash } from 'node:crypto';

const read = path => readFileSync(new URL('../' + path, import.meta.url));
const sha = bytes => createHash('sha256').update(bytes).digest('hex');
const proof = JSON.parse(read('public/reference/native-equipment/sparkforged-impact.json'));
const { assets, modules, geometry, placement } = proof;
const lod4 = assets.prefabs.find(p => p.join.suffix === '_LOD4');
const particle = lod4.objects.find(o => o.type === 'ParticleSystem');
const renderer = lod4.objects.find(o => o.type === 'ParticleSystemRenderer');
const ps = particle.data;
const bits = value => { const b = Buffer.alloc(4); b.writeFloatLE(value); return b.readUInt32LE(); };
const byName = name => {
  const row = geometry.fixtures.find(c => c.name === name);
  assert.ok(row, name);
  return row;
};
const portablePath = path => path.includes('/public/') ? 'public/' + path.split('/public/')[1] : path;

function checkCode(rows) {
  const bytesByAddress = new Map();
  for (const row of rows) {
    const bytes = Buffer.from(row.bytesHex, 'hex');
    assert.equal(bytes.length, row.length, row.name ?? row.rva);
    assert.equal(sha(bytes), row.sha256, row.name ?? row.rva);
    const address = Number(row.rva);
    assert.ok(Number.isSafeInteger(address));
    assert.equal(address % 4, 0);
    for (let i = 0; i < bytes.length; i++) {
      if (bytesByAddress.has(address + i)) assert.equal(bytesByAddress.get(address + i), bytes[i], `overlap ${row.rva}+${i}`);
      bytesByAddress.set(address + i, bytes[i]);
    }
    assert.ok(Array.isArray(row.assembly) && row.assembly.length > 0);
  }
}

test('Sparkforged impact source graph binds the enabled E3 Tick to the retained LOD4 glow', () => {
  assert.equal(proof.sourceVersion, '12.1.1.6');
  assert.equal(proof.targetCalls, 0);
  assert.equal(sha(read(assets.proof.path)), assets.proof.sha256);
  assert.equal(sha(read(portablePath(assets.program.path))), assets.program.sha256);
  assert.equal(assets.program.e3.key, '7790c8cdc504625d');
  const tick = assets.program.e3.tracks[0];
  assert.equal(tick.eventClass, 'AGE::TriggerParticleTick');
  assert.equal(tick.enabled, true);
  assert.deepEqual(tick.events[0].properties.map(p => [p.name, p.value]), [
    ['targetId', 1], ['objectSpaceId', 1],
    ['resourceName', 'prefab_skill_effects/tongyong_effects/tongyong_hurt/zhuangbei_shandian_02'],
    ['bindPosOffset', [0, 1, 0]],
  ]);
  assert.equal(assets.program.e2DisabledParticle.enabled, false);
  assert.deepEqual(assets.prefabs.map(p => p.join.suffix), ['_LOD3', '_LOD4']);
  assert.equal(lod4.join.full64RegistryKey, '8de88e84ffc78bf2');
  assert.equal(lod4.source.sha256, '78e0b85af4cbe7dd36e0e2dd47d82eb4fceb29ff810bec406f1eb24360eaf829');
  assert.equal(particle.identity, '141fd50f06d26465:7998646135875495967');
  assert.equal(particle.sha256, '4c9cd6a3743e360b9e555b398cdec81cbc1db0592a42627addaab2c7cee24413');
  assert.equal(renderer.identity, '141fd50f06d26465:-8392689586731514363');
  assert.equal(renderer.sha256, 'f7ad26c77c3cac884b481d2a817c9c0dc2ca2c0620e447b7a1595d9cae6a0444');
  assert.equal(lod4.objects.filter(o => o.type === 'ParticleSystem').length, 1);
  assert.deepEqual(lod4.objects.filter(o => o.type === 'GameObject' && o.data.m_IsActive).map(o => o.data.m_Name).sort(), ['glow_01 (2)', 'zhuangbei_shandian_02', 'zhuangbei_shandian_02_LOD4']);
  assert.equal(lod4.objects.filter(o => ['Mesh', 'MeshFilter', 'MonoBehaviour'].includes(o.type)).length, 0);
  const material = assets.materials['09b7ea23fb5bd229:4579119006663583952'];
  assert.equal(Object.fromEntries(material.data.m_SavedProperties.m_Floats)._ZTestMode, 8);
  assert.equal(Object.fromEntries(material.data.m_SavedProperties.m_Floats)._TintColorMultiplier, 2);
  assert.deepEqual(Object.fromEntries(material.data.m_SavedProperties.m_Colors)._TintColor, { r: 0.501960813999176, g: 0.501960813999176, b: 0.501960813999176, a: 0.501960813999176 });
  const texture = assets.textures['183a693b0a5d5e1d:812159291947694009'];
  assert.deepEqual([texture.data.m_Width, texture.data.m_Height, texture.data.m_TextureFormat], [128, 128, 47]);
  assert.equal(texture.stream.extentSha256, 'e5c105df88739cf3b71c56977658c88fc6a6e82c0a26d1f77ce50022e661bf93');
});

test('Sparkforged impact retains authored active and dormant particle fields', () => {
  const enabled = Object.entries(ps).filter(([, v]) => v && typeof v === 'object' && v.enabled).map(([k]) => k);
  assert.deepEqual(enabled, ['InitialModule', 'EmissionModule', 'SizeModule', 'ColorModule']);
  assert.equal(Object.values(ps).filter(v => v && typeof v === 'object' && v.enabled === false).length, 19);
  assert.equal(ps.lengthInSec, 0.10000000149011612);
  assert.equal(ps.looping, false);
  assert.equal(ps.playOnAwake, true);
  assert.equal(ps.autoRandomSeed, true);
  assert.equal(ps.InitialModule.maxNumParticles, 1);
  assert.equal(ps.InitialModule.size3D, false);
  assert.equal(ps.InitialModule.rotation3D, false);
  assert.deepEqual(['startLifetime', 'startSpeed', 'startSize'].map(k => [ps.InitialModule[k].minMaxState, ps.InitialModule[k].scalar]), [[0, 0.20000000298023224], [0, 0], [0, 4]]);
  assert.deepEqual([ps.InitialModule.startRotation.minMaxState, ps.InitialModule.startRotation.minScalar, ps.InitialModule.startRotation.scalar], [3, 6.283185005187988, -6.283185005187988]);
  assert.equal(ps.InitialModule.randomizeRotationDirection, 0);
  assert.equal(ps.SizeModule.separateAxes, false);
  assert.equal(ps.EmissionModule.m_BurstCount, 1);
  assert.deepEqual(ps.EmissionModule.m_Bursts.map(b => [b.time, b.countCurve.scalar, b.cycleCount, b.probability]), [[0, 1, 1, 1]]);
  assert.equal(ps.EmissionModule.rateOverTime.scalar, 0);
  assert.equal(ps.EmissionModule.rateOverDistance.scalar, 0);
  assert.equal(renderer.data.m_RenderMode, 0);
  assert.equal(renderer.data.m_RenderAlignment, 0);
  assert.equal(renderer.data.m_UseTextureCutout, true);
  assert.equal(renderer.data.m_HasCutoutMesh, true);
  assert.equal(renderer.data.m_CutoutMesh.length, 16);
  assert.equal(renderer.data.m_UseCustomVertexStreams, false);
  assert.equal(renderer.data.m_ApplyActiveColorSpace, false);
  assert.ok(JSON.stringify(assets.prefabs).includes('Infinity'), 'dormant nonfinite source fields remain explicit strings');
});

test('Sparkforged optimized size curve and active gradient retain original constructor outputs', () => {
  for (const key of ['originalCurveConstructor', 'originalKeyInsertion', 'originalTypedMinMaxConverter', 'optimized']) assert.equal(modules.size[key], true);
  assert.deepEqual(modules.size.sourceInfinityValues, [2, 2]);
  assert.deepEqual(modules.size.nativeWrapValues, [2, 2]);
  const keys = ps.SizeModule.curve.maxCurve.m_Curve;
  const rawKeys = Buffer.from(modules.size.curveKeyBytesHex, 'hex');
  assert.equal(rawKeys.length, keys.length * 28);
  for (const [i, key] of keys.entries()) {
    for (const [j, field] of ['time', 'value', 'inSlope', 'outSlope'].entries()) assert.equal(rawKeys.readUInt32LE(i * 28 + j * 4), bits(key[field]));
  }
  assert.equal(keys.length, 3);
  assert.deepEqual(keys.map(k => [k.time, k.value]), [[0, 1], [0.8382540345191956, 0.509629487991333], [1, 0]]);
  assert.deepEqual(modules.size.coefficients, [-1.181472659111023, 1.4854623079299927, -1, 1, 164.41697692871094, -39.890159606933594, -1.0001659393310547, 0.509629487991333, 0.8382540345191956]);
  const optimized = Buffer.from(modules.size.nativeCurveBytesHex, 'hex');
  assert.equal(optimized.length, 152);
  modules.size.coefficients.forEach((value, i) => assert.equal(optimized.readUInt32LE(112 + i * 4), bits(value)));
  assert.equal(Buffer.from(modules.size.moduleBytesHex, 'hex').readUInt16LE(0x14), 1);
  assert.equal(modules.size.evaluateControls[0].value, 1);
  assert.equal(modules.size.evaluateControls.at(-1).value, 0);
  for (const row of modules.size.evaluateControls) assert.equal(Buffer.from(row.cacheBytesHex, 'hex').length, 0x38);
  for (const key of ['originalGradientConstructor', 'originalActiveKeySetters', 'originalTypedMinMaxConverter', 'unusedSlotsAreNotKeys']) assert.equal(modules.color[key], true);
  const source = ps.ColorModule.gradient.maxGradient;
  const gradient = Buffer.from(modules.color.nativeGradientBytesHex, 'hex');
  assert.equal(gradient.length, 0xa4);
  assert.equal(sha(gradient), modules.color.nativeGradientSha256);
  assert.deepEqual([...gradient.subarray(0xa0)], [2, 3, 0, 255]);
  assert.equal(modules.color.mode, 1);
  for (let i = 0; i < 2; i++) {
    for (const [j, field] of ['r', 'g', 'b'].entries()) assert.equal(gradient.readUInt32LE(i * 16 + j * 4), bits(source['key' + i][field]));
    assert.equal(gradient.readUInt16LE(0x80 + i * 2), source['ctime' + i]);
  }
  for (let i = 0; i < 3; i++) {
    assert.equal(gradient.readUInt32LE(i * 16 + 12), bits(source['key' + i].a));
    assert.equal(gradient.readUInt16LE(0x90 + i * 2), source['atime' + i]);
  }
  assert.deepEqual(modules.currentValueControls.map(c => c.color), ['0xfffff1d7', '0xfffff1d7', '0xfffff1d7', '0xd5ffc9b4', '0x55ff504a', '0x45ff413c', '0x2aff2826', '0xff0003', '0xff0003']);
  assert.ok(modules.currentValueControls.at(-1).size > 0 && modules.currentValueControls.at(-1).size < 1e-6, 'native optimized endpoint residue is preserved');
});

test('Sparkforged first burst, padded birth RNG and age-step controls stay separate', () => {
  const birth = modules.birth;
  assert.deepEqual(birth.burstControls.map(c => c.burstCount), [0, 1, 0, 1, 1]);
  assert.ok(birth.burstControls.every(c => c.continuousCount === 0));
  assert.equal(birth.activeParticleCount, 1);
  assert.equal(birth.allocatedSimdLanes, 4);
  assert.equal(birth.overLifetimeModulesDisabledForBirthControl, true);
  assert.deepEqual(birth.rotationConstants, [6.283185005187988, -6.283185005187988]);
  assert.equal(birth.preparedFlipRotation, 0);
  assert.equal(birth.serializedRandomizeRotationDirection, 0);
  assert.equal(birth.serializedFlipRotationAliasProved, false);
  assert.equal(birth.preparedRotationOffset, 0);
  assert.equal(birth.fixtures.length, 4);
  assert.equal(birth.rngControls.length, 5);
  for (const row of [...birth.fixtures, ...birth.rngControls]) {
    assert.equal(row.rngBefore.length, 16);
    assert.equal(row.rngAfter.length, 16);
    assert.ok([...row.rngBefore, ...row.rngAfter].every(x => Number.isInteger(x) && x >= 0 && x <= 0xffffffff));
    assert.equal(row.rotationZ.length, 4);
    assert.deepEqual(row.size, [4, 4, 4, 4]);
    assert.deepEqual(row.reciprocalLifetime, [5, 5, 5, 5]);
    assert.deepEqual(row.color, Array(4).fill(0xffffffff));
    assert.deepEqual(row.velocity, Array.from({ length: 3 }, () => [0, 0, 0, 0]));
  }
  assert.deepEqual(birth.fixtures.map(c => c.age[0]), [0, 8, 33, 50]);
  assert.equal(birth.fixtures[0].rotationZ[0], 6.283165454864502);
  assert.deepEqual(birth.fixtures[0].rngAfter, [8233, 8234, 8235, 24700, 26728, 28784, 30840, 16, 13, 14, 15, 32896, 4220961, 8417506, 12613795, 16777524]);
  assert.deepEqual(birth.rngControls[0].rngAfter, Array(16).fill(0));
  assert.deepEqual(birth.rngControls[0].rotationZ, Array(4).fill(6.283185005187988));
  assert.deepEqual(birth.rngControls[1].rotationZ, Array(4).fill(-6.283185005187988));
  assert.deepEqual(birth.stepControls.map(c => [c.inputAgePercent, c.deltaSeconds, c.agePercent]), [[8, .016, 16], [33, .1, 83], [99, .066, 100.00000762939453], [100, .1, 100.00000762939453]]);
  assert.ok(birth.stepControls.every(c => c.stopRva === '0x15afa0c-before-retirement'));
  const getter = modules.icallRegistrations.find(r => r.name.endsWith('::get_flipRotation_Injected'));
  assert.equal(getter.targetRva, '0xaccccc');
  assert.ok(modules.code.find(c => c.rva === getter.targetRva).assembly.includes('acccf0: ldr s8, [x8, #0x180]'));
});

test('Sparkforged mode0 geometry preserves selected raw vertex buffers and source cutout packing', () => {
  assert.equal(geometry.fixtures.length, 21);
  assert.equal(geometry.route.selectedWriterRva, '0x1a7d81c');
  assert.equal(geometry.route.jumpTableBytesHex, '001a1e22');
  assert.deepEqual(geometry.sourceAsset.selectedFields.m_CutoutMesh, renderer.data.m_CutoutMesh);
  const uv = renderer.data.m_CutoutMesh;
  const order = [0, 1, 2, 3, 0, 3, 4, 5, 0, 5, 6, 7];
  for (const row of geometry.fixtures) {
    const bytes = Buffer.from(row.bytesHex, 'hex');
    assert.equal(row.completedPc, '0x201f0000');
    assert.deepEqual(row.trace, ['0x1a7d81c', '0x1a83360', '0x1a83834']);
    assert.equal(row.vertices.length, row.inputs.cutout ? 12 : 4);
    assert.equal(bytes.length, row.vertices.length * 36);
    assert.deepEqual(row.wordBits, Array.from({ length: bytes.length / 4 }, (_, i) => bytes.readUInt32LE(i * 4)));
    assert.equal(row.paddedVertexCount, row.vertices.length * 4);
    // The proof retains only selected-particle bytes; padded SIMD lanes have their own digest.
    assert.match(row.paddedBytesSha256, /^[0-9a-f]{64}$/);
    for (const [i, vertex] of row.vertices.entries()) {
      assert.deepEqual(vertex.position.map(bits), [0, 4, 8].map(o => bytes.readUInt32LE(i * 36 + o)));
      assert.equal(Number(vertex.color), bytes.readUInt32LE(i * 36 + 24));
      assert.equal(vertex.color, row.inputs.color);
      assert.deepEqual(vertex.uv.map(bits), [28, 32].map(o => bytes.readUInt32LE(i * 36 + o)));
      if (row.inputs.cutout) assert.deepEqual(vertex.uv, uv.slice(order[i] * 2, order[i] * 2 + 2));
    }
    assert.equal(row.nativeRollWordsU32[0], bits(row.nativeRollCorrection));
  }
  assert.equal(sha(Buffer.from(byName('source-cutout-neutral-zero-quaternion').bytesHex, 'hex')), '858b8b6c46a3b3724b83e26c9a8e32a3b1195c07ebc4b534ddfcf3030b7d8d39');
  assert.equal(byName('source-cutout-neutral-zero-quaternion').paddedBytesSha256, 'fcea6ac6724a235d28ce0c2dbc963d5ad41bea51353093a32268e3d977600221');
  assert.equal(sha(Buffer.from(byName('supplied-browser-candidate-physical-frame').bytesHex, 'hex')), '18163be7ad310fb4658d55bf6387b1ab21d8a30baf1751204d510f708fe97b55');
  assert.equal(sha(Buffer.from(byName('physical42-active-clip-guard8').bytesHex, 'hex')), '81347604507b515a27f1ae439330488ac4a53108b41dff83b1a2704e6a751df2');
  assert.ok(byName('size-zero-zero-quaternion').vertices.every(v => v.position.every((x, i) => x === [0, 0, -10][i])));
  assert.ok(byName('guard100-zero-quaternion').vertices.every(v => v.position.every((x, i) => x === [0, 0, -10][i])));
});

test('Sparkforged physically supplied42 frame proves active and inactive clipping at age guards8/33', () => {
  const physical = byName('supplied-browser-candidate-physical-frame');
  assert.equal(physical.nativeRollCorrection, 0);
  assert.deepEqual(physical.inputs.position, [0, 1, 0]);
  for (const guard of [8, 33]) {
    const inactive = byName(`physical42-source-inactive-clip-guard${guard}`);
    const active = byName(`physical42-active-clip-guard${guard}`);
    for (const row of [inactive, active]) {
      assert.equal(row.inputs.guard3c8, guard);
      assert.equal(row.nativeDepthDot, -17.330869674682617);
      assert.equal(row.nativeRollCorrection, 0);
      assert.deepEqual(row.inputs.cameraQuaternion, physical.inputs.cameraQuaternion);
      assert.deepEqual(row.inputs.worldToCamera, physical.inputs.worldToCamera);
    }
    assert.deepEqual(inactive.inputs.sizeClipCoefficients, [0, -0.5358983874320984, 0, 0]);
    assert.equal(inactive.nativeClipRatio, .5);
    assert.equal(inactive.nativeHalfSizeX, 2);
    assert.equal(inactive.nativeHalfSizeY, 2);
    assert.equal(active.nativeClipRatio, 0.21663586795330048);
    assert.equal(active.nativeHalfSizeX, 0.8665434718132019);
    assert.equal(active.nativeHalfSizeY, 0.8665434718132019);
  }
});

test('Sparkforged cutout indices retain their shared original prefix and qualified draw count', () => {
  const index = proof.indexBuffer;
  assert.equal(sha(read(index.dependency.path)), index.dependency.sha256);
  const dependency = JSON.parse(read(index.dependency.path));
  const { dependency: ignored, ...selected } = index;
  assert.deepEqual(selected, dependency.indexBuffer);
  assert.equal(index.writerRva, '0x1a6b7f8');
  assert.equal(index.sixteenBit, true);
  assert.equal(index.actualDrawCountObserved, false);
  assert.deepEqual(index.selectedThreeQuadIndices, [0, 1, 2, 0, 2, 3, 4, 5, 6, 4, 6, 7, 8, 9, 10, 8, 10, 11]);
});

test('Sparkforged Tick placement keeps defaults, context-map controls and root-scale qualification', () => {
  assert.equal(placement.selectedSource.track.eventClass, 'AGE::TriggerParticleTick');
  assert.deepEqual(placement.constructor.bindRotation, [0, 0, 0, 1]);
  assert.equal(placement.constructor.bools.bAdjustPosOffsetY, true);
  assert.equal(placement.constructor.bools.bUseActorBulletHeightOffset, false);
  assert.equal(placement.joins.rootScale.effectiveValueAdmitted, false);
  assert.equal(placement.emptyContextClone.cloneCount, 0);
  assert.deepEqual(placement.adjustmentControls.map(c => c.outputBindPosOffset), [[0, 1, 0], [0, 1, 0], [0, 1.2000000476837158, 0], [0, -.25, 0]]);
  assert.deepEqual(placement.roleControls.map(c => [c.info68TargetVirtualID, c.info6cObjectSpaceVirtualID]), [[101, 101], [101, 201]]);
  assert.deepEqual(placement.poseControls[0].calculatedWorldPosition, [10, 21, 30]);
  assert.match(placement.constructor.qualification, /Effective Tick rootScale is not admitted/);
});

test('Sparkforged native carriers, source literals and helper dependencies remain authenticated', () => {
  assert.equal(modules.nativeImage.sha256, '85e7f264d19b79e356666b431e51d0f8a541062c7579d7baa53bd9d10fe39a31');
  assert.equal(geometry.nativeImage.sha256, modules.nativeImage.sha256);
  checkCode([...modules.code, ...geometry.code]);
  checkCode(placement.nativeCode);
  checkCode(placement.managedCode);
  assert.equal(placement.managedImage.sha256, 'b862fcfcd3732eba0bb6e7a7f442d8a175b80524bcccf1193906d13abc6daa86');
  for (const literal of placement.sourceLiterals) assert.equal(sha(Buffer.from(literal.bytesHex, 'hex')), literal.sha256);
  for (const [name, digest] of Object.entries(proof.extractionHelpers)) assert.equal(sha(read('tools/extraction/' + name)), digest, name);
  assert.equal(proof.fixtureContract.actualNativeParticle, false);
  for (const key of ['nativeTargetOperations', 'activeLod', 'actualNativeCamera', 'jointRendererAgeOrActorAttachment', 'actualGpuDraw']) assert.equal(proof.fixtureContract[key], false, key);
  assert.equal(proof.fixtureContract.sourceNonfiniteValuesRetainedAsStrings, true);
  assert.match(modules.limits.join(' '), /Transfer alias is not authenticated/);
  assert.match(modules.limits.join(' '), /rounding residue/);
  assert.match(placement.limits.join(' '), /No final emitted\/effective Tick root scale/);
  assert.match(proof.limits.join(' '), /not an observed native camera/);
  assert.match(proof.limits.join(' '), /native retirement remain separate/);
});
