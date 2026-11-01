import test from 'node:test';import assert from 'node:assert/strict';import {build} from 'esbuild';import {readFileSync} from 'node:fs';import {createHash} from 'node:crypto';import {spawnSync} from 'node:child_process';
const b=await build({stdin:{contents:"export*from'./src/browser-angela-beam-query';export*from'./src/browser-angela-beam-query-profile';",resolveDir:process.cwd()},bundle:true,write:false,format:'esm',platform:'node'}),{BrowserAngelaBeamQuery:Beam,BROWSER_ANGELA_BEAM_QUERY_SOURCE:source}=await import('data:text/javascript;base64,'+Buffer.from(b.outputFiles[0].text).toString('base64'));
test('staged R pair binds source dependencies and matches all six original whole-cadence schedules',()=>{
 const sha=b=>createHash('sha256').update(b).digest('hex');for(const r of [...source.dependencies,source.generator])assert.equal(sha(readFileSync(r.path)),r.sha256);
 const proof=JSON.parse(readFileSync(source.dependencies[0].path));
 for(const fixture of proof.cadenceFixtures){const c=new Beam();for(let i=0;i<fixture.times.length;i++){
  const t=fixture.times[i],eligible=!fixture.ineligible.includes(t);const queries=c.advance(t+300,{28:eligible,29:eligible});
  for(const state of c.inspect().tracks){assert.equal(queries.includes(state.track),fixture.results[i].workerCalls===1);assert.equal(state.previousRelativeMs,fixture.results[i].previous);assert.equal(state.accumulatorMs,fixture.results[i].accumulator);}
 }}
 const before=readFileSync('src/browser-angela-beam-query-profile.ts');const run=spawnSync('python3',[source.generator.path],{encoding:'utf8'});assert.equal(run.status,0,run.stderr);assert.deepEqual(readFileSync('src/browser-angela-beam-query-profile.ts'),before);
});
test('independent beam components wait until300 and first late entry does not consume overshoot',()=>{
 const c=new Beam();assert.deepEqual(c.advance(299),[]);assert.deepEqual(c.advance(400),[28,29]);assert.deepEqual(c.advance(649),[]);assert.deepEqual(c.advance(650),[28,29]);assert.ok(c.inspect().tracks.every(s=>s.accumulatorMs===0));
});
test('each component retains its own eligibility, first-update origin and interval remainder',()=>{
 const c=new Beam();assert.deepEqual(c.advance(300,{28:false,29:true}),[29]);assert.deepEqual(c.advance(400),[28]);assert.deepEqual(c.advance(550),[29]);assert.deepEqual(c.advance(650),[28]);
 assert.deepEqual(c.inspect().tracks.map(s=>s.accumulatorMs),[0,100]);
});
test('coarse updates invoke each worker once and can retain backlog while same-clock target acceptance is rejected',()=>{
 const c=new Beam();c.advance(300);assert.equal(c.acceptCandidate(28,7),true);assert.equal(c.acceptCandidate(29,7),true);
 assert.deepEqual(c.advance(1300),[28,29]);assert.equal(c.acceptCandidate(28,7),true);assert.equal(c.inspect().tracks[0].accumulatorMs,750);
 assert.deepEqual(c.advance(1300),[28,29]);assert.equal(c.acceptCandidate(28,7),false);assert.equal(c.acceptCandidate(29,8),true);assert.equal(c.inspect().tracks[0].accumulatorMs,500);
 c.advance(1330);assert.equal(c.acceptCandidate(28,7),false);c.advance(1331);assert.equal(c.acceptCandidate(28,7),true);
});
test('source default histories do not invent a per-target one-hit or32-candidate cap',()=>{
 const c=new Beam();c.advance(300);for(let i=0;i<65;i++)assert.equal(c.acceptCandidate(28,i),true);
 c.advance(550);assert.equal(c.acceptCandidate(28,0),true);assert.equal(c.inspect().tracks[0].accepted.length,65);assert.equal(c.inspect().tracks[0].accepted[0].count,2);assert.equal(c.inspect().tracks[1].accepted.length,0);
});
test('exact3300 remains eligible; crossing stops both workers without forced final dispatch',()=>{
 const exact=new Beam();exact.advance(300);exact.advance(3050);assert.deepEqual(exact.advance(3300),[28,29]);assert.equal(exact.inspect().ended,false);
 const cross=new Beam();cross.advance(300);assert.deepEqual(cross.advance(3301),[]);assert.equal(cross.inspect().ended,true);assert.equal(cross.acceptCandidate(28,9),false);
 const stop=new Beam();stop.advance(501);stop.stop();assert.deepEqual(stop.advance(502),[]);
});
test('the component rejects ambiguous clocks and invalid actor/query use',()=>{
 const c=new Beam();for(const value of [-1,.5,3751,NaN])assert.throws(()=>c.advance(value),RangeError);assert.equal(c.acceptCandidate(28,1),false);assert.throws(()=>c.acceptCandidate(28,-1),RangeError);
 c.advance(300);assert.throws(()=>c.advance(299),RangeError);assert.throws(()=>c.advance(300,{28:true,29:0}),RangeError);
 for(const id of [-1,0x100000000,.5,NaN,'7@2'])assert.throws(()=>c.acceptCandidate(28,id),RangeError);
});
