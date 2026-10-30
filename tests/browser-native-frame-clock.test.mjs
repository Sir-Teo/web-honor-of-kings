import test from 'node:test';
import assert from 'node:assert/strict';
import {build} from 'esbuild';
const b=await build({stdin:{contents:"export*from'./src/browser-native-frame-clock';export{Game}from'./src/game';export{sourceToSimulation}from'./src/native-layout';",resolveDir:process.cwd()},bundle:true,write:false,format:'esm',platform:'node'});
const {BrowserNativeFrameClock,Game,sourceToSimulation}=await import('data:text/javascript;base64,'+Buffer.from(b.outputFiles[0].text).toString('base64'));
const kinds=r=>r.events.map(e=>e.kind);
test('selected wall clock emits configured66ms logic, then deferred actors on the next outer call',()=>{
 const c=new BrowserNativeFrameClock();assert.deepEqual(c.advance(0,true).events,[]);
 for(const now of[16.7,33.4,50.1,65.9])assert.deepEqual(c.advance(now,true).events,[]);
 assert.deepEqual(kinds(c.advance(66,true)),['counter','logic']);assert.equal(c.inspect().pendingMicrophase,true);
 assert.deepEqual(c.advance(83,true).events,[{kind:'micro',delta:66}]);
 assert.deepEqual(kinds(c.advance(132,true)),['counter','logic']);assert.equal(c.inspect().logicalMs,132);
});
test('wall stalls retain backlog but sentinel schedules at most one frame per outer call',()=>{
 const c=new BrowserNativeFrameClock();c.advance(0,true);
 const first=c.advance(10000,true);assert.deepEqual(kinds(first),['counter','logic','micro']);assert.equal(c.inspect().logicalMs,66);
 assert.deepEqual(kinds(c.advance(10016,true)),['counter','logic','micro']);assert.equal(c.inspect().logicalMs,132);
});
test('pause transition flushes pending actors; resume rebases without catching up paused time',()=>{
 const c=new BrowserNativeFrameClock();c.advance(0,true);c.advance(66,true);
 assert.deepEqual(c.advance(70,false).events,[{kind:'micro',delta:66}]);assert.equal(c.inspect().logicalMs,66);
 assert.deepEqual(c.advance(5000,false).events,[]);assert.equal(c.inspect().completedFrames,1);
 assert.equal(c.advance(5000,true).rebased,true);assert.equal(c.inspect().originMs,4934n);
 assert.deepEqual(c.advance(5065,true).events,[]);assert.deepEqual(kinds(c.advance(5066,true)),['counter','logic']);
});
function fixture(){const g=new Game('arthur'),p=g.player;g.units=[p];p.pos=sourceToSimulation({x:-20,z:-20});p.hp=1000;const c=new BrowserNativeFrameClock();
 const step=(now,running=true)=>{const r=c.advance(now,running);for(const event of r.events){if(event.kind==='logic')g.updateNativeLogic(event.delta);if(event.kind==='micro')g.updateNativeActors(event.delta);}return r;};
 return{g,p,c,step};}
test('Game consumes the whole66ms logical delta without the former40ms cap; actor delivery waits for the next Action pass',()=>{
 const f=fixture();f.step(0);f.step(66);assert.equal(f.g.logicalElapsedMs,66);assert.equal(f.g.snapshot().time,.066);
 assert.equal(f.g.renderState().frame.pendingActorMs,66);assert.equal(f.g.renderState().arthurPassive.deliveredPrograms,0);
 f.step(83);assert.equal(f.g.renderState().arthurPassive.deliveredPrograms,3);assert.equal(f.g.renderState().arthurPassive.healRequests,0);
 f.step(132);assert.equal(f.g.renderState().arthurPassive.healRequests,1);assert.equal(f.g.renderState().frame.logicFrames,2);assert.equal(f.g.renderState().frame.actorFrames,1);
 assert.equal(f.g.renderState().arthurPassive.phasePolicy,'source-d74-false-actions-before-actors');
});
test('native66ms manager input produces the prepared11400/10000 root75 rather than accumulated rAF fractions',()=>{
 const f=fixture();f.p.itemAttackSpeedRaw=1400;const t=f.g.createUnit('hero','red',sourceToSimulation({x:-14,z:-20}),{heroId:'angela',hp:50000,maxHp:50000,armor:0});
 f.g.castSkill(0);f.g.basicAttack(f.p,t);f.step(0);f.step(66);
 const cast=f.g.arthurChargedRoots[0];assert.equal(cast.root.rootMs,75);assert.equal(cast.motion.inspect().rootMs,75);
 assert.equal(f.g.movementRawPosition(f.p.pos).x,-17750);assert.equal(f.g.renderState().arthurCharged.unsupportedMotion,0);
});
test('pending actor phase may finish once after Game pause; no new logic/action time is created',()=>{
 const f=fixture();f.step(0);f.step(66);f.g.setPaused(true);f.step(70,false);
 assert.equal(f.g.renderState().frame.actorFrames,1);assert.equal(f.g.logicalElapsedMs,66);assert.equal(f.g.renderState().frame.pendingActorMs,null);
 f.step(9000,false);assert.equal(f.g.renderState().frame.actorFrames,1);assert.equal(f.g.renderState().arthurPassive.healRequests,0);
});
test('frame bridge rejects backwards timestamps, phase interleaving and mismatched actor deltas',()=>{
 const c=new BrowserNativeFrameClock();c.advance(10,true);assert.throws(()=>c.advance(9,true),RangeError);
 const f=fixture();f.step(0);f.step(66);assert.throws(()=>f.g.updateNativeLogic(66));assert.throws(()=>f.g.updateNativeActors(65),RangeError);assert.throws(()=>f.g.update(.016));
 f.g.updateNativeActors(66);assert.equal(f.g.updateNativeActors(66),false);
});
