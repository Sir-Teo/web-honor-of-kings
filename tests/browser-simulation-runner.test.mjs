import test from'node:test';import assert from'node:assert/strict';import{compileSimulation}from'../scripts/simulation.mjs';
const{Game,SimulationSession,SIMULATION_FRAME_LIMIT,runSimulationToFrame,replaySimulation}=await compileSimulation(
 "export{Game}from'./game';export{SimulationSession,SIMULATION_FRAME_LIMIT}from'../tools/interaction/simulation-session';export*from'../tools/interaction/simulation-runner';");
const config=(scenario='arthur-basic',hero='arthur',seed=42)=>({scenario,hero,seed,rank:6,spinTarget:'minion'});
function options(extra={}){let time=0;return{signal:new AbortController().signal,now:()=>time+=10,yieldControl:async()=>{},...extra};}
test('absolute frame run reaches the ordinary hit exactly with no scheduled work after completion',async()=>{
 const s=new SimulationSession(config());s.command('attack-once');let yields=0;
 assert.equal(await runSimulationToFrame(s,6,options({yieldControl:async()=>{yields++;}})),'reached');
 assert.equal(s.frames,6);assert.equal(s.report().basic.targetHealth,1790);assert.equal(s.report().basic.targetControl.remainingActionMs,434);assert.equal(yields,0);
 assert.equal(SimulationSession.fromReplay(s.toReplay()).matched,true);assert.equal(await runSimulationToFrame(s,6,options()),'reached');assert.equal(s.frames,6);
});
test('all six scenarios retain exact synchronous replay state and endpoint command ordering across asynchronous batches',async()=>{
 for(const scenario of ['world','fountain','arthur-basic','arthur-s2','angela-s2','hou-yi-s2']){
  const s=new SimulationSession(config(scenario,'hou-yi'));
  if(scenario==='fountain')s.command('drain-resources');
  if(scenario==='arthur-basic'){s.command('cast-charge');s.advance(1);s.command('attack-once');}
  if(scenario==='arthur-s2')s.command('cast-spin');
  if(scenario.endsWith('-s2')&&scenario!=='arthur-s2')s.command('cast-s2');
  s.advance(70);
  if(scenario==='fountain'){s.command('leave-fountain');s.command('enter-fountain');}
  if(scenario==='arthur-basic'){s.command('ally-attack');s.command('attack-once');}
  if(scenario==='arthur-s2'){s.command('move-spin-caster');s.command('move-spin-caster');}
  if(scenario.endsWith('-s2')&&scenario!=='arthur-s2')s.command('remove-pool');
  const recipe=s.toReplay(),result=await replaySimulation(recipe,options());assert.equal(result.status,'reached',scenario);assert.equal(result.matched,true,scenario);
  assert.equal(result.session.fingerprint(),SimulationSession.fromReplay(recipe).session.fingerprint(),scenario);assert.deepEqual(result.session.toReplay(),recipe,scenario);
 }
});
test('cancellation preserves the last complete paired frame, portable replay and surrounding RNG',async()=>{
 const s=new SimulationSession(config('world')),baseline=new SimulationSession(config('world')),controller=new AbortController(),random=Math.random;let yields=0;
 const status=await runSimulationToFrame(s,300,options({signal:controller.signal,onProgress:()=>assert.equal(Math.random,random),yieldControl:async()=>{assert.equal(Math.random,random);yields++;controller.abort();}}));
 assert.equal(status,'cancelled');assert.equal(s.frames,16);assert.equal(yields,1);assert.equal(s.report().nativePhases.pendingActorMs,null);assert.equal(Math.random,random);
 baseline.advance(s.frames);assert.equal(s.fingerprint(),baseline.fingerprint());assert.equal(SimulationSession.fromReplay(s.toReplay()).matched,true);
 await runSimulationToFrame(s,64,options());baseline.advance(64-baseline.frames);assert.equal(s.fingerprint(),baseline.fingerprint());
});
test('invalid targets and initially cancelled tasks do not advance or schedule work',async()=>{
 const s=new SimulationSession(config());s.advance(2);const before=s.fingerprint();let yields=0;
 for(const target of [-1,1,2.5,NaN,Infinity,SIMULATION_FRAME_LIMIT+1])await assert.rejects(runSimulationToFrame(s,target,options()),/Target frame/);
 const controller=new AbortController();controller.abort();assert.equal(await runSimulationToFrame(s,100,options({signal:controller.signal,yieldControl:async()=>{yields++;}})),'cancelled');
 assert.equal(s.fingerprint(),before);assert.equal(yields,0);await assert.rejects(replaySimulation({version:999},options()),/Unsupported replay version/);
});
test('independent simulation work between yields cannot steal either seeded RNG stream',async()=>{
 const a=new SimulationSession(config('world','angela',42)),b=new SimulationSession(config('world','hou-yi',7));
 const expectedA=new SimulationSession(config('world','angela',42)),expectedB=new SimulationSession(config('world','hou-yi',7)),random=Math.random;let yields=0;
 await runSimulationToFrame(a,80,options({yieldControl:async()=>{assert.equal(Math.random,random);b.advance(3);yields++;assert.equal(Math.random,random);}}));
 expectedA.advance(80);expectedB.advance(yields*3);assert.equal(a.fingerprint(),expectedA.fingerprint());assert.equal(b.fingerprint(),expectedB.fingerprint());
});
test('cancelled replay is explicitly unverified and leaves the original displayed session intact',async()=>{
 const displayed=new SimulationSession(config());displayed.command('cast-charge');displayed.advance(1);displayed.command('attack-once');displayed.advance(100);
 const before=displayed.fingerprint(),controller=new AbortController();
 const result=await replaySimulation(displayed.toReplay(),options({signal:controller.signal,yieldControl:async()=>controller.abort()}));
 assert.equal(result.status,'cancelled');assert.equal(result.session.frames,0);assert.equal(result.session.report().commands.length,1);
 assert.equal(result.matched,null);assert.equal(result.difference,null);assert.equal(displayed.fingerprint(),before);
});
test('large same-frame command groups yield to cancellation and retain every final-frame command on completion',async()=>{
 const s=new SimulationSession(config());for(let i=0;i<40;i++)s.command('attack-once');const recipe=s.toReplay();let yields=0;
 const result=await replaySimulation(recipe,options({yieldControl:async()=>{yields++;}}));assert.equal(result.matched,true);assert.equal(result.session.frames,0);assert.equal(result.session.report().commands.length,40);assert.ok(yields>0);
 assert.equal(result.session.report().basic.attackPending,true);
 const controller=new AbortController(),partial=await replaySimulation(recipe,options({signal:controller.signal,yieldControl:async()=>controller.abort()}));
 assert.equal(partial.status,'cancelled');assert.ok(partial.session.report().commands.length<40);assert.equal(partial.matched,null);
});
test('asynchronous replay keeps first-field mismatch explanations and unverified recipe status',async()=>{
 const s=new SimulationSession(config());s.command('attack-once');s.advance(6);const recipe=s.toReplay(),expected=JSON.parse(recipe.expectedFingerprint);expected.scene.units[1].hp++;
 recipe.expectedFingerprint=JSON.stringify(expected);const result=await replaySimulation(recipe,options());assert.equal(result.matched,false);
 assert.deepEqual(result.difference,{path:'$.scene.units[1].hp',reason:'value',expected:'1791',actual:'1790'});
 delete recipe.expectedFingerprint;const unverified=await replaySimulation(recipe,options());assert.equal(unverified.matched,null);assert.equal(unverified.difference,null);
});
test('ended matches stop ordinary runs and reject unreachable strict replay frames or commands',async()=>{
 const s=new SimulationSession(config());s.game.result='blue';assert.equal(await runSimulationToFrame(s,100,options()),'ended');assert.equal(s.frames,0);
 const descriptor=Object.getOwnPropertyDescriptor(Game.prototype,'matchResult');
 try{
  Object.defineProperty(Game.prototype,'matchResult',{configurable:true,get:()=> 'blue'});
  const recipe={version:1,config:config(),frames:10,commands:[]};await assert.rejects(replaySimulation(recipe,options()),/continues after the match ended/);
  recipe.commands=[{frame:5,kind:'attack-once'}];await assert.rejects(replaySimulation(recipe,options()),/command occurs after the match ended/);
 }finally{Object.defineProperty(Game.prototype,'matchResult',descriptor);}
});
