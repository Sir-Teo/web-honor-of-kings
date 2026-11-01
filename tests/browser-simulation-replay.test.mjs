import test from 'node:test';
import assert from 'node:assert/strict';
import {mkdtemp,writeFile,rm} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {spawnSync} from 'node:child_process';
import {compileSimulation,simulate} from '../scripts/simulation.mjs';
const {Game,SimulationSession,validateReplay,replayFingerprintsMatch}=await compileSimulation("export{Game}from'./game';export*from'../tools/interaction/simulation-session';");
const config=(scenario='arthur-s2',extra={})=>({scenario,hero:'angela',seed:42,rank:1,spinTarget:'minion',...extra});
const json=value=>JSON.parse(JSON.stringify(value));

test('portable minion replay retains birth timing, same-frame ordering and endpoint commands',()=>{
  const session=new SimulationSession(config());session.command('cast-spin');session.advance(4);
  assert.equal(session.report().spin.targetHealth,1873);assert.equal(session.report().spin.targetControl.remainingActionMs,434);
  session.command('move-spin-caster');session.command('move-spin-caster');session.command('move-spin-caster');
  const recipe=json(session.toReplay()),replayed=SimulationSession.fromReplay(recipe);
  assert.equal(replayed.matched,true);assert.deepEqual(replayed.session.toReplay(),recipe);
  assert.equal(replayed.session.report().spin.moved,true);replayed.session.advance(16);
  assert.equal(replayed.session.report().spin.targetHealth,1873);assert.equal(replayed.session.report().spin.controlLeaves,1);
  assert.equal(SimulationSession.fromReplay(json(replayed.session.toReplay())).matched,true);
});
test('all controlled scenarios survive portable recipes, resets and continued execution',()=>{
  for(const [scenario,first,last] of [['angela-s2','cast-s2','remove-pool'],['hou-yi-s2','cast-s2','remove-pool'],['fountain','leave-fountain','enter-fountain']]){
    const session=new SimulationSession(config(scenario,{rank:6}));session.command(first);session.advance(20);session.command(last);session.advance(10);
    const result=SimulationSession.fromReplay(json(session.toReplay()));assert.equal(result.matched,true,scenario);
    session.advance(10);result.session.advance(10);assert.equal(result.session.fingerprint(),session.fingerprint(),scenario);
  }
});
test('world driver preserves existing all-hero AI/waves/jungle simulation across split runs',()=>{
  for(const hero of ['arthur','angela','hou-yi']){
    const session=new SimulationSession(config('world',{hero}));session.advance(100);session.advance(204);
    const baseline=simulate(Game,{hero,seconds:20,seed:42});
    assert.deepEqual(session.game.renderState(),baseline.game.renderState(),hero);
    const replayed=SimulationSession.fromReplay(json(session.toReplay()));assert.equal(replayed.matched,true,hero);
    assert.ok(replayed.session.report().actors>10);assert.equal(replayed.session.report().nativePhases.pendingActorMs,null);
  }
});
test('recipes detect changed commands/results; absent expected state explicitly stays unverified',()=>{
  const session=new SimulationSession(config());session.command('cast-spin');session.advance(4);
  const changed=session.toReplay();changed.commands=[];assert.equal(SimulationSession.fromReplay(changed).matched,false);
  delete changed.expectedFingerprint;assert.equal(SimulationSession.fromReplay(changed).matched,null);
});
test('cross-engine heading tolerance is tiny and cannot hide HP, position, clock, shape or meaningful rotation changes',()=>{
  const state={scene:{units:[{heading:2.586715562992342,hp:2046,pos:{x:1,y:2}}]},frame:{lastDeltaMs:66}};
  const matches=changed=>replayFingerprintsMatch(JSON.stringify(state),JSON.stringify(changed));
  const heading=json(state);heading.scene.units[0].heading=2.5867155629923415;assert.equal(matches(heading),true);
  for(const mutate of [s=>s.scene.units[0].heading+=1e-10,s=>s.scene.units[0].hp-=Number.EPSILON*2046,
    s=>s.scene.units[0].pos.x+=Number.EPSILON,s=>s.frame.lastDeltaMs++,s=>s.scene.units.push({...s.scene.units[0]}),
    s=>delete s.scene.units[0].heading,s=>s.extra=true]){
    const changed=json(state);mutate(changed);assert.equal(matches(changed),false);
  }
  assert.equal(replayFingerprintsMatch('invalid',JSON.stringify(state)),false);
});
test('invalid versions, settings, unordered/foreign commands and excessive work fail before simulation',()=>{
  const recipe=new SimulationSession(config()).toReplay();
  const invalid=[null,{...recipe,version:2},{...recipe,frames:-1},{...recipe,frames:Infinity},{...recipe,frames:60000},
    {...recipe,config:{...recipe.config,scenario:'__proto__'}},{...recipe,config:{...recipe.config,hero:'unknown'}},
    {...recipe,config:{...recipe.config,seed:2**32}},{...recipe,config:{...recipe.config,rank:0}},
    {...recipe,config:{...recipe.config,spinTarget:'unknown'}},{...recipe,commands:[{frame:0,kind:'enter-fountain'}]},
    {...recipe,commands:[{frame:1,kind:'cast-spin'}]},{...recipe,frames:2,commands:[{frame:2,kind:'cast-spin'},{frame:1,kind:'cast-spin'}]},
    {...recipe,commands:Array(10001).fill({frame:0,kind:'cast-spin'})},{...recipe,expectedFingerprint:123}];
  for(const value of invalid)assert.throws(()=>validateReplay(value));
  const session=new SimulationSession(config());assert.throws(()=>session.command('enter-fountain'));assert.throws(()=>session.advance(0.5));
});
test('construction, commands and steps restore the surrounding RNG',()=>{
  const original=Math.random,session=new SimulationSession(config());assert.equal(Math.random,original);
  session.command('cast-spin');assert.equal(Math.random,original);session.advance(4);assert.equal(Math.random,original);
  assert.throws(()=>session.command('cast-s2'));assert.equal(Math.random,original);
});
test('CLI consumes the same recipe, writes inspectable results and fails on mismatch or conflicting options',async()=>{
  const directory=await mkdtemp(join(tmpdir(),'hok-replay-test-'));
  try{
    const session=new SimulationSession(config());session.command('cast-spin');session.advance(4);
    const path=join(directory,'replay.json');await writeFile(path,JSON.stringify(session.toReplay()));
    const run=(...args)=>spawnSync(process.execPath,['scripts/simulate.mjs','--replay',path,...args],{encoding:'utf8'});
    const result=run();assert.equal(result.status,0,result.stderr);const report=JSON.parse(result.stdout).results[0];
    assert.equal(report.expectedMatched,true);assert.equal(report.spin.targetHealth,1873);assert.equal(report.spin.targetControl.remainingActionMs,434);
    const changed=session.toReplay();changed.commands=[];await writeFile(path,JSON.stringify(changed));
    const mismatch=run();assert.equal(mismatch.status,1);assert.equal(JSON.parse(mismatch.stdout).results[0].expectedMatched,false);
    const conflicting=run('--seed','1');assert.equal(conflicting.status,1);assert.match(conflicting.stderr,/omit --hero/);
  }finally{await rm(directory,{recursive:true,force:true});}
});
