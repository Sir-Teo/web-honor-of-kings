import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {createHash} from 'node:crypto';
import {compileSimulation} from '../scripts/simulation.mjs';
const {BrowserAngelaInputCache,NATIVE_ANGELA_INPUT_CACHE_SOURCE}=await compileSimulation("export*from'./browser-angela-input-cache';");
const raw=await readFile('public'+NATIVE_ANGELA_INPUT_CACHE_SOURCE.url),proof=JSON.parse(raw);
test('cache policy binds source records, native consumers and exact GlobalInfo defaults',async()=>{
 const sha=b=>createHash('sha256').update(b).digest('hex');assert.equal(sha(raw),NATIVE_ANGELA_INPUT_CACHE_SOURCE.sha256);
 for(const f of [proof.generator,proof.harness])assert.equal(sha(await readFile(f.path)),f.sha256);
 for(const d of proof.dependencies)assert.equal(sha(await readFile('public'+d.url)),d.sha256,d.url);
 for(const c of proof.code){const bytes=Buffer.from(c.bytesHex,'hex');assert.equal(bytes.length,c.length);assert.equal(sha(bytes),c.sha256);}
 assert.deepEqual(proof.globalInfo.rows.map(r=>[r.key,r.value]),[[1197,2],[1198,5000]]);
 for(const r of proof.globalInfo.rows){const b=Buffer.from(r.bytesHex,'hex');assert.equal(b.readUInt32LE(),r.key);assert.equal(b.readUInt32LE(4),r.value);}
 assert.equal(proof.templateDefaultStores.allBoolFieldsFalse,true);assert.equal(proof.templateDefaultStores.maxCacheNum,0);assert.equal(proof.templateDefaultStores.dynamicMask77Through7aHex,'00000000');
 for(const r of proof.roots){const t=r.tracks.find(t=>t.eventClass==='AGE::SkillUseCacheTick');assert.equal(t.events[0].startMs,r.skillId===14210?350:300);assert.deepEqual(t.events[0].properties.map(p=>[p.name,p.value]),[['targetId',0]]);}
});

for(const fixture of proof.fixtures)test('native cache trace: '+fixture.name,()=>{
 const cache=new BrowserAngelaInputCache(),frames=new Map();
 for(const row of fixture.trace){
  const a=row.args,replayed=[];
  if(row.operation==='enter')cache.enter(a[0],a[1]);
  else if(row.operation==='leave')cache.leave();
  else if(row.operation==='store'){
   if(!frames.has(a[1]))frames.set(a[1],{slot:a[0],tag:a[1]});cache.store(frames.get(a[1]),a[2]);
  }else cache.consume(a[0],()=>a[1]??true,frame=>{replayed.push({slot:frame.slot,tag:frame.tag,queueSlots:cache.inspect().frames.map(f=>f.slot)});return a[2]??true;});
  const {frames:stored,stored:count,replaced,appended,full,duplicates,uses,replayed:replayCount,accepted,rejected,unready,expired,...state}=cache.inspect();
  assert.deepEqual({...state,slots:stored.map(f=>f.slot),tags:stored.map(f=>f.tag)},row.after,fixture.name+' '+row.operation+JSON.stringify(a));
  assert.deepEqual(replayed,row.calls.filter(c=>c.kind==='controller-replay').map(({slot,tag,queueSlots})=>({slot,tag,queueSlots})));
 }
});

test('closed and full buffers cannot replace retained entries; source callback occurs before removal',()=>{
 const c=new BrowserAngelaInputCache(),a={slot:2,target:{x:1,y:2}},b={slot:3,target:{x:4,y:5}};
 assert.equal(c.store(a,0),'closed');c.enter(14210,66);assert.equal(c.store(a,77),'appended');assert.equal(c.store(b,78),'appended');assert.equal(c.store({slot:1},79),'full');assert.deepEqual(c.inspect().frames,[a,b]);c.leave();
 assert.equal(c.consume(396,()=>true,p=>{assert.equal(p,a);assert.deepEqual(c.inspect().frames,[a,b]);return true;}),'accepted');assert.deepEqual(c.inspect().frames,[b]);assert.equal(c.consume(397,()=>false,()=>assert.fail('unready frame must not execute')),'unready');assert.equal(c.inspect().frames.length,0);
});

test('logical clocks are unsigned integers and selected skill/slot guards reject ambiguity',()=>{
 const c=new BrowserAngelaInputCache();for(const n of [-1,.1,NaN,Infinity,0x100000000]){assert.throws(()=>c.enter(14210,n),/clock/);assert.throws(()=>c.store({slot:2},n),/clock/);assert.throws(()=>c.consume(n,()=>true,()=>true),/clock/);}
 assert.throws(()=>c.enter(14230,0),/ordinary/);assert.throws(()=>c.store({slot:0},0),/slot/);c.enter(14210,0xfffffff8);assert.equal(c.inspect().listStartsAt,2);assert.equal(c.store({slot:2},0xfffffff9),'appended');assert.equal(c.consume(0,()=>true,()=>true),'accepted');
});
