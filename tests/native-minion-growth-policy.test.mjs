import test from 'node:test';
import assert from 'node:assert/strict';
import {build} from 'esbuild';
const compiled = await build({entryPoints:['src/native-minion-growth-policy.ts'], bundle:true, write:false, format:'esm', platform:'node'});
const api = await import(`data:text/javascript;base64,${Buffer.from(compiled.outputFiles[0].text).toString('base64')}`);

test('native search keeps preceding row at exact thresholds and clamps endpoints', () => {
  assert.equal(api.selectNativeMinionGrowthRow(516, 0).sourceRowIndex, 592);
  assert.equal(api.selectNativeMinionGrowthRow(516, 60000).sourceRowIndex, 592);
  assert.equal(api.selectNativeMinionGrowthRow(516, 60001).sourceRowIndex, 593);
  assert.equal(api.selectNativeMinionGrowthRow(576, 60000).iHP, 8800);
  assert.equal(api.selectNativeMinionGrowthRow(576, 60001).iHP, 9510);
  assert.equal(api.selectNativeMinionGrowthRow(516, 4000000).dwVarPara1, 3600000);
});

test('signed source coefficient division truncates without floating point rounding', () => {
  assert.equal(api.applyNativeMinionGrowthCoefficient(1860, 11000), 2046);
  assert.equal(api.applyNativeMinionGrowthCoefficient(1860, 11396), 2119);
  assert.equal(api.applyNativeMinionGrowthCoefficient(-1860, 11396), -2119);
  assert.equal(api.applyNativeMinionGrowthCoefficient(2147483647, 120000), -12);
});
