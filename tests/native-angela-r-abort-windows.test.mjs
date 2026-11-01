import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
const read=p=>readFileSync(new URL('../'+p,import.meta.url)),sha=b=>createHash('sha256').update(b).digest('hex');
const p=JSON.parse(read('public/reference/native-combat/angela-r-abort-windows.json'));
test('Angela R abort-window proof authenticates original source and source-selected tracks',()=>{
 for(const r of [p.generator,...p.dependencies])assert.equal(sha(read(r.path)),r.sha256);
 for(const c of p.code){const b=Buffer.from(c.bytesHex,'hex');assert.equal(b.length,c.length);assert.equal(sha(b),c.sha256);}
 assert.deepEqual(p.root.tracks.map(t=>[t.index,t.events[0].startMs,t.events[0].durationMs]),[[9,0,3300],[10,0,500],[11,500,2800]]);
 assert.equal(p.relocations['0x4ae9e98'],'0x2fac28c');assert.equal(p.relocations['0x4a49ea0'],'0x22c3084');
});
test('original duration runner retains first abort mask at exact500 and later mask through exact3300',()=>{
 assert.equal(p.durationFixtures.length,18);
 const series=t=>p.durationFixtures.find(f=>f.track===t&&f.times.length===8).events;
 assert.ok(series(10).some(e=>e[0]==='update'&&e[1]===500));assert.deepEqual(series(10).at(-1),['leave',501]);
 assert.deepEqual(series(11)[0],['enter',501]);assert.ok(series(11).some(e=>e[0]==='update'&&e[1]===2800));assert.deepEqual(series(11).at(-1),['leave',3301]);
 const exact=p.durationFixtures.find(f=>f.track===11&&f.times.length===1&&f.times[0]===500);assert.deepEqual(exact.events,[]);
});
test('whole raw Forbid helper and actual Slot predicate allow reason3 only in the selected later stage',()=>{
 assert.equal(p.maskFixtures.length,12);
 for(const f of p.maskFixtures){const bytes=Buffer.from(f.maskBytes11Through1fHex,'hex');assert.equal(bytes.length,15);
  if(f.invalidHandle){assert.deepEqual(bytes,Buffer.alloc(15,1));assert.deepEqual(f.trace,[]);}
  else{const expected=Buffer.alloc(15);if(f.abortFilterSkill3)expected[3]=1;assert.deepEqual(bytes,expected);assert.deepEqual(f.trace,f.abortFilterSkill3?[{kind:'bulk-mask',argument:0},{kind:'allow-slot',slot:3}]:[{kind:'bulk-mask',argument:0}]);}
  for(const query of f.predicates)assert.equal(query.result,query.reason<=14&&!!bytes[query.reason]);
 }
 assert.match(p.limits.join(' '),/preserve the existing mask/);assert.match(p.contract.join(' '),/distinct from this abort predicate/);
});
