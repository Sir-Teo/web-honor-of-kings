import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import crypto from 'node:crypto';
const read = p => fs.readFileSync(new URL(p, import.meta.url));
const hash = b => crypto.createHash('sha256').update(b).digest('hex');
const p = JSON.parse(read('../public/reference/native-combat/angela-s23-eligibility.json'));
test('every selected S2/S3 hurt producer and auxiliary mark track uses proven normal-organ exclusion', () => {
  assert.deepEqual(p.selectedHurtProducers.map(r=>[r.skillId,r.programKey,r.track.index]),[[14220,'a6a86f9654e2f1e6',17],[14230,'f095c06a024f39f9',28]]);
  assert.deepEqual(p.auxiliaryMarkTracks.map(r=>r.track.index),[18,29]);
  for (const r of [...p.selectedHurtProducers,...p.auxiliaryMarkTracks]) {
    assert.equal(r.track.eventClass,'AGE::HitTriggerDuration'); assert.equal(r.excludeNormalOrgans,true);
    for (const e of r.track.events) {
      assert.equal(e.properties.find(q=>q.propertyIndex===28).value,true);
      assert.ok(e.properties.every(q=>q.propertyIndex!==29 && q.propertyIndex!==30));
    }
  }
});
test('reachable collision exceptions stay explicit and do not duplicate selected hurt combines', () => {
  const tracks=p.otherReachableCollisionTracks;
  assert.ok(tracks.some(r=>r.skillId===14220 && r.track.eventClass==='AGE::BulletTriggerDuration' && r.track.index===8));
  assert.ok(tracks.some(r=>r.skillId===14230 && r.track.eventClass==='AGE::HitTriggerTick' && r.track.index===5));
  const bulletOnly=tracks.find(r=>r.skillId===14230 && r.track.index===42);
  assert.equal(bulletOnly.track.events[0].properties.find(q=>q.name==='bOnlyTriggerBullet').value,true);
  for (const r of tracks) for (const e of r.track.events) for (const q of e.properties) assert.ok(![142200,142300].includes(q.value));
});
test('reachability and omitted-default reuse stay tied to source and immutable native consumer proof', () => {
  assert.equal(p.source.graphSha256,hash(read('../public/reference/native-combat/skill-damage-types.json')));
  assert.equal(p.source.consumerSha256,hash(read('../public/reference/native-combat/angela-s1-hit-filters.json')));
  for (const r of p.reachability) assert.equal(r.edges.at(-1).to,`combine:${r.combineId}`);
});
