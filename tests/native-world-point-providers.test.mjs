import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { createHash } from 'node:crypto';
import { build } from 'esbuild';
const bundle = await build({ entryPoints: ['src/native-world-point-providers.ts'], bundle: true, write: false, format: 'esm', platform: 'node' });
const api = await import(`data:text/javascript;base64,${Buffer.from(bundle.outputFiles[0].text).toString('base64')}`);
const bytes = await readFile('public/reference/native-combat/world-point-provider-loops.json'), proof = JSON.parse(bytes);
const admission = { actualProviderListResolved: true, actualProviderGeometryResultsResolved: true, sameInitializedNativeCell: true, providerListStableDuringCallbacks: true };
const vec = v => ({ x: v[0], y: v[1], z: v[2] });
const providers = ps => ps.map(p => ({ present: true, generationMatches: true, currentAccepted: true, destinationAccepted: true, ...p, projectedPoint: Array.isArray(p.projectedPoint) ? vec(p.projectedPoint) : p.projectedPoint }));
test('matches original ARM validator and projection fixtures including stale handles, nearest point, ties and immediate failure', () => {
  assert.equal(createHash('sha256').update(bytes).digest('hex'), api.NATIVE_WORLD_POINT_PROVIDER_SOURCE.sha256);
  assert.equal(proof.emulation.targetInvocations, 0);
  for (const f of proof.emulation.fixtures) {
    if (f.kind === 'validate') {
      const result = api.nativeWorldValidateFromRefreshedProviders(providers(f.providers), { ...admission, candidateRefreshForRadius1000Resolved: true });
      assert.equal(result.accepted, f.nativeResult);
      assert.deepEqual(result.calls, f.calls.filter(c => c.call !== 'refresh'));
      assert.deepEqual(f.calls[0], { call: 'refresh', radius: 1000, candidateAddressCorrect: true });
      assert.equal(result.actorPositionCommitted, false);
    } else {
      const result = api.nativeWorldProjectFromProviderResults({ current: vec(f.current), outputBefore: vec(f.outputBefore), providers: providers(f.providers) }, admission);
      assert.equal(result.success, f.nativeResult);
      assert.deepEqual(result.outputPoint, vec(f.nativeOutputPoint));
      assert.deepEqual(result.calls, f.calls);
      assert.equal(result.outputWritten, f.nativeResult);
      assert.equal(result.actorPositionCommitted, false);
      assert.equal(result.navigationSolvedByHelper, false);
    }
  }
});
test('requires actual refresh/provider results and rejects unsupported geometry assumptions', () => {
  const input = { current: vec([0,0,0]), outputBefore: vec([9,8,7]), providers: providers([{ destinationAccepted: false }]) };
  for (const key of Object.keys(admission)) assert.throws(() => api.nativeWorldProjectFromProviderResults(input, { ...admission, [key]: false }), RangeError);
  assert.throws(() => api.nativeWorldProjectFromProviderResults(input, admission), /Unresolved provider projection/);
  assert.throws(() => api.nativeWorldValidateFromRefreshedProviders([], { ...admission, candidateRefreshForRadius1000Resolved: false }), /refresh/);
  assert.throws(() => api.nativeWorldValidateFromRefreshedProviders([{ present: true, generationMatches: true }], { ...admission, candidateRefreshForRadius1000Resolved: true }), /Unresolved destination/);
  assert.throws(() => api.nativeWorldProjectFromProviderResults({ ...input, current: { x: .5, y: 0, z: 0 } }, admission), /signed32/);
});
