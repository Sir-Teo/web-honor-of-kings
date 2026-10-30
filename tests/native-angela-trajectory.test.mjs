import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import crypto from 'node:crypto';
const read=p=>fs.readFileSync(new URL(p,import.meta.url));
const hash=b=>crypto.createHash('sha256').update(b).digest('hex');
const p=JSON.parse(read('../public/reference/native-combat/angela-s1-trajectory.json'));
const props=t=>Object.fromEntries(t.events[0].properties.map(q=>[q.name,q.value]));
test('all five exact original child movement events begin at local200 and end858',()=>{
 assert.equal(p.source.children.length,5);
 assert.deepEqual(p.source.children.map(c=>c.rawTranslation),[[0,1000,-2000],[1000,1000,-2000],[2000,1000,-2000],[-1000,1000,-2000],[-2000,1000,-2000]]);
 for(const c of p.source.children){
  assert.equal(c.rootSpawnTrack.events[0].startMs,0);
  assert.equal(c.spawnObjectTrack.events[0].durationMs,1000);
  assert.deepEqual(c.movementTracks.map(t=>props(t).velocity),[13000,17000]);
  for(const t of c.movementTracks){assert.equal(t.events[0].startMs,200);assert.equal(t.events[0].durationMs,658);assert.equal(props(t).acceleration,20000);assert.equal(props(t).bReachDestStop,false);}
 }
});
test('raw collision records and exact gates remain qualified instead of invented geometry',()=>{
 for(const c of p.source.children){
  assert.deepEqual(props(c.collisionTrack),{targetId:2,type:0,Pos:[0,0,-500],Size:[1500,8000,1500],Radius:1500});
  assert.deepEqual(c.movementTracks.map(t=>t.flags),[0,1]);
  assert.equal(c.movementGateProducerTracks.length,3);
 }
 assert.ok(p.gaps.some(g=>g.topic==='final collision geometry'));
 assert.ok(p.gaps.some(g=>g.topic==='velocity/acceleration physical units and integration'));
});
test('native event update preserves event-relative delta and false skips guarded reach branch',()=>{
 assert.equal(p.slots['0x4ae0258'],'0x2ef4560');assert.equal(p.slots['0x4ae0238'],'0x2ef2b2c');
 const asm=p.runtimeCode.flatMap(c=>c.assembly).join('\n');
 assert.match(asm,/2ef4754: sub w22, w21, w8/);
 assert.match(asm,/2ef47ac: mov w2, w22/);
 assert.match(asm,/2ef35d0: add x0, x0, #0x141/);
 assert.match(asm,/2ef35dc: b #0x2ef36e8/);
});
test('source/native evidence receipts remain exact',()=>{
 assert.equal(p.source.graphSha256,hash(read('../public/reference/native-combat/skill-damage-types.json')));
 for(const c of Object.values(p.captures))assert.equal(hash(Buffer.from(c.bytesHex,'hex')),c.receipt.sha256);
 for(const c of [...p.code,...p.runtimeCode])assert.equal(hash(Buffer.from(c.bytesHex,'hex')),c.sha256);
 for(const r of p.priorProofs)assert.equal(hash(read('../'+r.path)),r.sha256);
});
