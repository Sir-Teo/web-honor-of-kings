import test from 'node:test';
import assert from 'node:assert/strict';
import{readFile}from'node:fs/promises';
import{createHash}from'node:crypto';
import{compileSimulation}from'../scripts/simulation.mjs';
const{BrowserAngelaInputCache,NATIVE_ANGELA_MOVE_TICK_SOURCE}=await compileSimulation("export*from'./browser-angela-input-cache';");
const raw=await readFile('public'+NATIVE_ANGELA_MOVE_TICK_SOURCE.url),proof=JSON.parse(raw),sha=b=>createHash('sha256').update(b).digest('hex');
test('composed movement Tick retains source/default/stop dependencies and original entry boundaries',async()=>{
 assert.equal(sha(raw),NATIVE_ANGELA_MOVE_TICK_SOURCE.sha256);
 for(const f of [proof.generator,proof.harness])assert.equal(sha(await readFile(f.path)),f.sha256);
 for(const d of proof.dependencies)assert.equal(sha(await readFile('public'+d.url)),d.sha256,d.url);
 for(const c of proof.code){const b=Buffer.from(c.bytesHex,'hex');assert.equal(b.length,c.length);assert.equal(sha(b),c.sha256);}
 assert.equal(proof.fixtures.length,16);assert.equal(proof.entryFixtures.length,6);
 for(const f of proof.entryFixtures)assert.equal(f.reachesEnter,f.nowMs>f.beginMs);
});
for(const f of proof.fixtures)test(`native default movement Tick: ${f.skillId} ${f.mode}`,()=>{
 const skill=f.mode.startsWith('skill-'),abort=!skill&&!['mask-denied','rotation-forbidden'].includes(f.mode),moves=f.calls.filter(c=>c.kind==='movement-state-endpoint');
 assert.equal(f.after.visitedD5,true);assert.equal(f.after.retainedFrame,true);assert.equal(f.after.actionStopQueued,abort);assert.equal(f.after.skillActionCleared,abort);
 assert.deepEqual(moves,f.mode==='held'?[{kind:'movement-state-endpoint',args:[2,0,0,0]}]:[]);
 if(f.mode==='released'){assert.equal(f.before.currentMove,false);assert.ok(f.calls.some(c=>c.kind==='ActionStop'));}
 assert.ok(f.repeatedCalls.every(c=>!['mask-query','ActionStop','movement-state-endpoint'].includes(c.kind)));
 if(f.mode==='rotation-forbidden')return; // Game profile has no external native counter250 writer.
 const c=new BrowserAngelaInputCache();c.enter(f.skillId,66);assert.equal(c.storeMove(f.skillId,proof.profile.moveCacheStartMs[f.skillId]+1),true);c.leave();let queries=0;
 assert.equal(c.consumeMove(skill,()=>{queries++;return f.mode!=='mask-denied';}),skill?'skill-priority':'attempted');assert.equal(queries,Number(!skill));
 assert.equal(c.consumeMove(false,()=>assert.fail('retained movement must receive one visit')),'inactive');assert.equal(c.inspect().movement.visited,true);
});
test('movement admission uses strict start, inclusive end and resets only on a new stored request',()=>{
 for(const id of [14210,14220]){
  const c=new BrowserAngelaInputCache(),start=proof.profile.moveCacheStartMs[id],end=proof.profile.moveCacheEndMs[id];
  for(const n of [start-1,start,end+1])assert.equal(c.storeMove(id,n),false);assert.equal(c.used,false);
  assert.equal(c.storeMove(id,start+1),true);assert.equal(c.consumeMove(false,()=>false),'attempted');assert.equal(c.storeMove(id,end),true);assert.equal(c.consumeMove(true,()=>assert.fail('skill priority')),'skill-priority');
  assert.deepEqual(c.inspect().movement,{stored:2,visited:true,attempts:1,suppressed:1});
 }
 const c=new BrowserAngelaInputCache();assert.throws(()=>c.storeMove(14230,250),/ordinary/);for(const n of [-1,.1,NaN,Infinity])assert.throws(()=>c.storeMove(14210,n),/clock/);
});
