import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {createHash} from 'node:crypto';
import {compileSimulation} from '../scripts/simulation.mjs';
const {nativeRecoveryHealthBaselinePrepared, nativeRecoveryManaRequestPrepared} = await compileSimulation(
  "export{nativeRecoveryHealthBaselinePrepared}from'./native-recovery-timing';export{nativeRecoveryManaRequestPrepared}from'./native-recovery-mana';");
const bytes = await readFile('public/reference/native-combat/fountain-amount.json'), proof = JSON.parse(bytes);
const hash = b => createHash('sha256').update(b).digest('hex');

test('fountain90015 amount evidence pins exact row, handler registrations, original code and generator inputs', async () => {
  assert.equal(hash(bytes), 'a13bc8e78678b906d802d18f70d4729e9ae1ca91ba7599223d19295e6aa7901b');
  for (const entry of [proof.generator, ...proof.harnessInputs, ...proof.dependencies]) assert.equal(hash(await readFile(entry.path)), entry.sha256, entry.path);
  assert.equal(hash(Buffer.from(proof.row.bytesHex, 'hex')), proof.row.rowSha256);
  assert.equal(proof.row.combineId, 90015);
  assert.deepEqual(proof.row.functions.map(f => [f.functionType, f.parameters.slice(0, 2)]), [[3, [1, 5]], [58, [1, 500]], [77, [1, 500]]]);
  for (const code of proof.addedCode) assert.equal(hash(Buffer.from(code.bytesHex, 'hex')), code.sha256);
  for (const capture of proof.registration.pairedCaptures) assert.equal(hash(Buffer.from(capture.bytesHex, 'hex')), capture.receipt.sha256);
  for (const lookup of proof.amountLookupTables) assert.equal(hash(Buffer.from(lookup.bytesHex, 'hex')), lookup.receipt.sha256);
});
test('native nominal HP request truncates5% of maximum rather than missing HP, even at full HP', () => {
  for (const fixture of proof.hpBaselineFixtures) assert.equal(nativeRecoveryHealthBaselinePrepared(fixture.targetMaximumHp, 1, 5, true), fixture.rawBaseline);
  const at = maximum => proof.hpBaselineFixtures.find(f => f.targetMaximumHp === maximum).rawBaseline;
  assert.equal(at(19), 0); assert.equal(at(20), 1); assert.equal(at(99), 4); assert.equal(at(4578), 228);
  for (const fixture of proof.hpBaselineFixtures.filter(f => f.targetCurrentHp === f.targetMaximumHp && f.targetMaximumHp > 0)) assert.equal(fixture.rawBaseline, Math.trunc(fixture.targetMaximumHp * .05));
});
test('Magic58 matches native5%-of-maximum requests, while NoEnergy and fixed-kind3 function77 remain excluded', () => {
  const admission = {actualFunction58AndLiteralParameters: true, validTargetAndResourceHandles: true,
    noOtherAmountTermsOrParameterOverrides: true, neutralEnergyPreSetterHooks: true};
  for (const fixture of [...proof.energyRequestFixtures, ...proof.phaseControls]) {
    if (fixture.input.functionType === 77) {
      assert.equal(fixture.input.resolvedConfigKind, 3); assert.equal(fixture.request, null);
    } else assert.deepEqual(nativeRecoveryManaRequestPrepared(fixture.input, admission), fixture.request);
  }
  const full = proof.energyRequestFixtures.find(f => f.input.currentMana === 600 && f.input.maximumMana === 600);
  assert.deepEqual(full.request, {desiredMana: 630, notify: 0}, 'final clamp/permission remains a separate setter stage');
  assert.equal(proof.energyRequestFixtures.filter(f => f.input.resourceKind === 1).length, 2);
});
