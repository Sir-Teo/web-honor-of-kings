import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { createHash } from 'node:crypto';
const proof = JSON.parse(readFileSync(new URL('../public/reference/native-camera/current-tutorial-state.json', import.meta.url)));
test('current typed-camera proof keeps render/input admission separate', () => {
  assert.equal(proof.context.currentMobaCameraIdentityEstablished, true);
  assert.equal(proof.observed.camera.namespace, 'UnityEngine');
  assert.equal(proof.observed.camera.name, 'Camera');
  assert.equal(proof.context.activeRenderSubmissionCameraEstablished, false);
  assert.equal(proof.context.currentInputCameraEstablished, false);
  assert.equal(proof.nearestBlockers.length, 3);
});
test('matrix admission preserves dirty view qualification and validates current projection', () => {
  const state = proof.observed.matrixState;
  assert.equal(state.projectionDirty, 0);
  assert.equal(state.projectionMode, 1);
  assert.equal(state.viewUsesTransform, 1);
  assert.equal(state.xrGlobal, '0x0');
  assert.equal(state.viewCacheStable, true);
  assert.equal(state.projectionCacheStable, true);
  assert.ok(proof.comparison.viewGeometricCorroborationMaxAbsError < 1e-5);
  assert.ok(proof.comparison.projectionGeometricCorroborationMaxAbsError < 1e-6);
  assert.equal(proof.observed.lens.fov, 30);
  assert.ok(Math.abs(proof.comparison.observedPivotPitchDegrees - 42) < 1e-4);
  assert.equal(proof.comparison.observedAnchorHeight, 1);
  assert.ok(proof.comparison.observedPivotLength > 18);
});
test('retained current-camera source bytes and receipt payloads stay hash-bound', () => {
  const sha = hex => createHash('sha256').update(Buffer.from(hex, 'hex')).digest('hex');
  for (const code of proof.sourceCode) assert.equal(sha(code.bytesHex), code.sha256, code.name);
  for (const [name, capture] of Object.entries(proof.captures)) {
    assert.equal(sha(capture.bytesHex), capture.receipt.sha256, name);
    assert.equal(capture.receipt.pid, 3236);
  }
  assert.equal(proof.context.mapsGuardsPassed, true);
  assert.equal(proof.context.atomic, false);
});
test('new fountain camera preserves explicit host identity and prior admission limits', () => {
  const fountain = JSON.parse(readFileSync(new URL('../public/reference/native-camera/post-victory-fountain-state.json', import.meta.url)));
  assert.equal(fountain.context.hostActor, '0x6ee5d13948');
  assert.equal(fountain.context.currentMobaCameraIdentityEstablished, true);
  assert.equal(fountain.context.activeRenderSubmissionCameraEstablished, false);
  assert.equal(fountain.observed.camera.object, '0x6f07c8fc80');
  assert.equal(fountain.observed.lens.fov, 30);
  assert.equal(fountain.comparison.observedAnchorHeight, 1);
  const anchor = fountain.observed.transformChain[2].position;
  assert.ok(Math.abs(anchor[0] - (-56299 / 1000)) < 0.00001);
  assert.ok(Math.abs(anchor[2] - (-52382 / 1000)) < 0.00001);
  assert.ok(fountain.captures['root-cell-before']);
  assert.ok(fountain.captures['root-cell-after']);
});
test('guided core-match capture binds fresh host and executable loaded images independently from raw aliases',()=>{
 const guided=JSON.parse(readFileSync(new URL('../public/reference/native-camera/guided-core-match-state.json',import.meta.url)));
 assert.equal(guided.context.hostActor,'0x6ec753e470');assert.equal(guided.context.hostGeneration,13);
 assert.equal(guided.observed.camera.object,'0x6eecd821f0');
 assert.equal(guided.context.processImages.il2cppBias,'0x714e820000');
 assert.equal(guided.context.processImages.unityBias,'0x7176451000');
 assert.equal(guided.context.activeRenderSubmissionCameraEstablished,false);
 assert.equal(guided.observed.lens.fov,30);assert.ok(Math.abs(guided.comparison.observedPivotPitchDegrees-42)<1e-4);
 for(const [name,c]of Object.entries(guided.captures))assert.equal(createHash('sha256').update(Buffer.from(c.bytesHex,'hex')).digest('hex'),c.receipt.sha256,name);
});
test('solo HouYi camera guards config169 and fresh generation14 independently',()=>{
 const solo=JSON.parse(readFileSync(new URL('../public/reference/native-camera/solo-houyi-state.json',import.meta.url)));
 assert.equal(solo.context.hostActor,'0x6ee8d00438');assert.equal(solo.context.hostGeneration,14);assert.equal(solo.context.hostConfigId,169);
 assert.equal(solo.observed.camera.object,'0x6eefcacb80');assert.equal(solo.observed.lens.fov,30);
 assert.ok(Math.abs(solo.comparison.observedAnchorHeight-1.2)<1e-6);
 assert.equal(solo.context.activeRenderSubmissionCameraEstablished,false);assert.equal(solo.context.currentInputCameraEstablished,false);
 for(const c of Object.values(solo.captures))assert.equal(createHash('sha256').update(Buffer.from(c.bytesHex,'hex')).digest('hex'),c.receipt.sha256);
});
