import test from 'node:test';import assert from 'node:assert/strict';import {readFileSync} from 'node:fs';import {createHash} from 'node:crypto';import {spawnSync} from 'node:child_process';import {build} from 'esbuild';
const built=await build({stdin:{contents:"export*from'./src/browser-angela-pool-query';export*from'./src/native-angela-mode0-selection';export*from'./src/browser-angela-auxiliary-profile';",resolveDir:process.cwd()},bundle:true,write:false,platform:'node',format:'esm'});
const {BrowserAngelaPoolQuery:Pool,nativeAngelaMode0SelectedIndicesPrepared:select,BROWSER_ANGELA_AUXILIARY_SOURCE:source}=await import('data:text/javascript;base64,'+Buffer.from(built.outputFiles[0].text).toString('base64'));
const admission={unchangedMode0AndSourcePositiveBudget:true,suppliedVectorAndRangeSample:true,noDynamicSelectionOverrides:true};
test('mode0 budgets1/32 match all20 original whole dispatcher fixtures and bind exact source inputs',()=>{
 const sha=b=>createHash('sha256').update(b).digest('hex');for(const r of [...source.dependencies,source.generator])assert.equal(sha(readFileSync(r.path)),r.sha256);
 const p=JSON.parse(readFileSync(source.dependencies[0].path));for(const r of [...p.dependencies,p.generator])assert.equal(sha(readFileSync(r.path)),r.sha256);
 assert.equal(p.fixtures.length,20);for(const f of p.fixtures)assert.deepEqual(select(f.candidateCount,f.budget,f.preparedRandomStart,admission),f.selectedIndices);
 for(const c of p.code){const b=Buffer.from(c.bytesHex,'hex');assert.equal(b.length,c.length);assert.equal(sha(b),c.sha256);}
 const before=readFileSync('src/browser-angela-auxiliary-profile.ts'),run=spawnSync('python3',[source.generator.path],{encoding:'utf8'});assert.equal(run.status,0,run.stderr);assert.deepEqual(readFileSync('src/browser-angela-auxiliary-profile.ts'),before);
});
test('both independently admitted pool components match all three original cadence schedules',()=>{
 const proof=JSON.parse(readFileSync(source.dependencies[2].path));for(const fixture of proof.cadenceFixtures.filter(f=>f.kind==='pool')){const c=new Pool();for(let i=0;i<fixture.times.length;i++){
  const q=c.advance(fixture.times[i]);for(const s of c.inspect().tracks){assert.equal(q.includes(s.track),fixture.results[i].workerInvoked);assert.equal(s.accumulatorMs,fixture.results[i].accumulatorAfter);assert.equal(s.previousRelativeMs,fixture.results[i].previousAfter);}
 }}
});
test('source225416 stop cannot be replaced by candidate marks or later absence',()=>{
 const c=new Pool();assert.deepEqual(c.advance(66),[17,18]);c.advance(500,1);assert.deepEqual(c.advance(566,0),[17]);assert.equal(c.inspect().tracks[1].stopped,true);assert.equal(c.acceptCandidate(18,7),false);
});
test('independent eligible origins, raw actor-ID histories and strict30ms timestamp gate',()=>{
 const c=new Pool();assert.deepEqual(c.advance(66,0,{17:true,18:false}),[17]);assert.equal(c.acceptCandidate(17,7),true);assert.equal(c.acceptCandidate(18,7),false);
 assert.deepEqual(c.advance(500),[18]);assert.equal(c.acceptCandidate(18,7),true);assert.deepEqual(c.advance(566),[17]);assert.equal(c.acceptCandidate(17,7),true);
 c.advance(2066);assert.equal(c.acceptCandidate(17,7),true);c.advance(2096);assert.equal(c.acceptCandidate(17,7),false);c.advance(2097);assert.equal(c.acceptCandidate(17,7),true);
 assert.ok(c.inspect().tracks.every(s=>s.accepted[0].actorId===7));
});
test('selection precedes repeat rejection without refill from the remaining candidate vector',()=>{
 const c=new Pool();c.advance(1);assert.deepEqual(c.selectedIndices(17,65,64),[64,...Array.from({length:31},(_,i)=>i)]);
 for(const i of c.selectedIndices(17,65,0))assert.equal(c.acceptCandidate(17,i),true);c.advance(2001);for(const i of c.selectedIndices(17,65,0))assert.equal(c.acceptCandidate(17,i),true);
 c.advance(2001);for(const i of c.selectedIndices(17,65,0))assert.equal(c.acceptCandidate(17,i),false);
 assert.equal(c.inspect().tracks[0].accepted.length,32);assert.equal(c.inspect().tracks[1].accepted.length,0);
});
test('exact3000 retains query state; strict crossing and stop cannot force a final query',()=>{
 const c=new Pool();c.advance(66);assert.deepEqual(c.advance(3000),[17,18]);assert.equal(c.inspect().ended,false);assert.deepEqual(c.advance(3001),[]);assert.equal(c.acceptCandidate(17,7),false);
 const stopped=new Pool();stopped.advance(66);stopped.stop();assert.deepEqual(stopped.advance(500),[]);
});
test('prepared selection rejects unknown domains and pool clocks do not accept life-token history keys',()=>{
 for(const[count,budget,start]of[[-1,32,0],[65536,32,0],[65,2,0],[65,32,null],[65,32,65]])assert.throws(()=>select(count,budget,start,admission),RangeError);
 for(const k of Object.keys(admission))assert.throws(()=>select(65,32,0,{...admission,[k]:false}),RangeError);
 const c=new Pool();for(const t of [-1,.5,NaN])assert.throws(()=>c.advance(t),RangeError);c.advance(66);assert.throws(()=>c.advance(65),RangeError);assert.throws(()=>c.acceptCandidate(17,'7@2'),RangeError);
});
