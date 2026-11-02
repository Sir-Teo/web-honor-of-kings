import test from 'node:test';
import assert from 'node:assert/strict';
import {mkdtemp,writeFile,rm} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {spawnSync} from 'node:child_process';
import {compileSimulation,simulate} from '../scripts/simulation.mjs';
const {Game,SimulationSession,validateReplay,replayFingerprintsMatch,replayFingerprintDifference}=await compileSimulation("export{Game}from'./game';export*from'../tools/interaction/simulation-session';");
const config=(scenario='arthur-s2',extra={})=>({scenario,hero:'angela',seed:42,rank:1,spinTarget:'minion',...extra});
const json=value=>JSON.parse(JSON.stringify(value));

test('Cinder portable replay verifies its retained parent and delayed-abort state',()=>{
  const s=new SimulationSession(config('angela-s2'));assert.equal(JSON.parse(s.fingerprint()).angelaS2Root,undefined);s.command('cast-s2');assert.equal(s.report().angelaS2Root.casts[0].rootMs,0);assert.equal(SimulationSession.fromReplay(s.toReplay()).matched,true);s.advance(4);
  const recipe=s.toReplay(),state=JSON.parse(recipe.expectedFingerprint);assert.equal(state.angelaS2Root.casts[0].rootMs,264);assert.equal(state.angelaS2Root.casts[0].released,true);assert.equal(state.angelaS2Root.casts[0].delayAD,true);assert.equal(SimulationSession.fromReplay(recipe).matched,true);
  state.angelaS2Root.casts[0].delayAD=false;recipe.expectedFingerprint=JSON.stringify(state);const changed=SimulationSession.fromReplay(recipe);assert.equal(changed.matched,false);assert.equal(changed.difference.path,'$.angelaS2Root.casts[0].delayAD');
});

test('legacy ultimate fingerprints omit only absent zero diagnostics while nonzero interruption data still mismatches',()=>{
  for(const scenario of ['minion-basic','jungle-attack']){
    const s=new SimulationSession(config(scenario,{hero:'arthur'}));s.command(scenario==='minion-basic'?'minion-hero-ultimate':'jungle-hero-ultimate');s.advance(8);
    const state=()=>JSON.parse(s.fingerprint()),select=p=>scenario==='minion-basic'?p.minions.heroUltimate:p.jungle.ultimate;
    const keys=['reactionStops','rootDeferredStops','earlyCooldownRequests','unsupportedStopMotion'];
    for(const k of keys)assert.equal(Object.hasOwn(select(state()),k),false,k);
    assert.equal(SimulationSession.fromReplay(s.toReplay()).matched,true);
    for(const k of keys){
      s.game.arthurUltimateDiagnostics[k]=1;assert.equal(select(state())[k],1,k);
      const replay=SimulationSession.fromReplay(s.toReplay());assert.equal(replay.matched,false);assert.match(replay.difference.path,new RegExp('\\.'+k+'$'));
      s.game.arthurUltimateDiagnostics[k]=0;
    }
    assert.equal(SimulationSession.fromReplay(s.toReplay()).matched,true);
  }
});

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
  delete changed.expectedFingerprint;const unverified=SimulationSession.fromReplay(changed);assert.equal(unverified.matched,null);assert.equal(unverified.difference,null);
});
test('replay differences identify exact HP, position and clock paths without mutating either state',()=>{
  const expected={scene:{units:[{hp:2046,pos:{x:1,y:2}}]},frame:{lastDeltaMs:66}};
  for(const [mutate,path,before,after]of [
    [s=>s.scene.units[0].hp--,'$.scene.units[0].hp','2046','2045'],
    [s=>s.scene.units[0].pos.x+=.5,'$.scene.units[0].pos.x','1','1.5'],
    [s=>s.frame.lastDeltaMs++,'$.frame.lastDeltaMs','66','67'],
  ]){
    const actual=json(expected);mutate(actual);const one=JSON.stringify(expected),two=JSON.stringify(actual);
    assert.deepEqual(replayFingerprintDifference(one,two),{path,reason:'value',expected:before,actual:after});
    assert.equal(JSON.stringify(expected),one);assert.equal(JSON.stringify(actual),two);
  }
});
test('first difference keeps deterministic field order and explains shape, type and invalid JSON changes',()=>{
  const diff=(a,b)=>replayFingerprintDifference(JSON.stringify(a),JSON.stringify(b));
  assert.deepEqual(diff({b:1,a:2},{b:3,a:4}),{path:'$.b',reason:'value',expected:'1',actual:'3'});
  assert.deepEqual(diff({a:1},{}),{path:'$.a',reason:'missing',expected:'1',actual:'<missing>'});
  assert.deepEqual(diff({}, {a:1}),{path:'$.a',reason:'extra',expected:'<missing>',actual:'1'});
  assert.deepEqual(diff([1],[1,2]),{path:'$.length',reason:'length',expected:'1',actual:'2'});
  assert.deepEqual(diff({a:1},{a:'1'}),{path:'$.a',reason:'type',expected:'1',actual:'"1"'});
  assert.deepEqual(diff({a:null},{a:{}}),{path:'$.a',reason:'type',expected:'null',actual:'Object (0 keys)'});
  assert.deepEqual(diff({a:[]},{a:{}}),{path:'$.a',reason:'type',expected:'Array (0 items)',actual:'Object (0 keys)'});
  assert.deepEqual(diff({'a.b':[false]},{'a.b':[true]}),{path:'$["a.b"][0]',reason:'value',expected:'false',actual:'true'});
  assert.equal(replayFingerprintDifference('invalid','{}').reason,'invalid-expected-json');
  assert.equal(replayFingerprintDifference('{}','invalid').reason,'invalid-actual-json');
  assert.equal(diff({a:null,b:true},{b:true,a:null}),null);
});
test('difference previews stay bounded while long strings and full values still compare exactly',()=>{
  const one='a'.repeat(1000),two=one+'b',d=replayFingerprintDifference(JSON.stringify({one}),JSON.stringify({one:two}));
  assert.equal(d.path,'$.one');assert.equal(d.reason,'value');assert.ok(d.expected.length<=120);assert.ok(d.actual.length<=120);
  assert.equal(replayFingerprintsMatch(JSON.stringify({one}),JSON.stringify({one:two})),false);
});
test('heading tolerance cannot escape the actual scene-unit array or hide a subsequent exact difference',()=>{
  const one={scene:{units:[{heading:2.586715562992342,hp:2046}]}},two=json(one);
  two.scene.units[0].heading=2.5867155629923415;two.scene.units[0].hp--;
  assert.equal(replayFingerprintDifference(JSON.stringify(one),JSON.stringify(two)).path,'$.scene.units[0].hp');
  for(const pair of [[{'scene.units.0.heading':1},{'scene.units.0.heading':1+Number.EPSILON}],
    [{scene:{units:{0:{heading:1}}}},{scene:{units:{0:{heading:1+Number.EPSILON}}}}]])
    assert.equal(replayFingerprintsMatch(JSON.stringify(pair[0]),JSON.stringify(pair[1])),false);
});
test('real replay comparison exposes a changed expected target HP with the actual matching recipe result',()=>{
  const session=new SimulationSession(config());session.command('cast-spin');session.advance(4);
  const recipe=session.toReplay(),expected=JSON.parse(recipe.expectedFingerprint),target=expected.scene.units.findIndex(u=>!u.player);
  const hp=expected.scene.units[target].hp;expected.scene.units[target].hp=hp+1;recipe.expectedFingerprint=JSON.stringify(expected);
  const result=SimulationSession.fromReplay(recipe);assert.equal(result.matched,false);
  assert.deepEqual(result.difference,{path:`$.scene.units[${target}].hp`,reason:'value',expected:String(hp+1),actual:String(hp)});
  assert.equal(result.session.report().spin.targetHealth,hp);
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
    assert.equal(report.expectedMatched,true);assert.equal(report.replayDifference,null);assert.equal(report.spin.targetHealth,1873);assert.equal(report.spin.targetControl.remainingActionMs,434);
    const changed=session.toReplay(),expected=JSON.parse(changed.expectedFingerprint);expected.scene.units[1].hp++;
    changed.expectedFingerprint=JSON.stringify(expected);await writeFile(path,JSON.stringify(changed));
    const mismatch=run();assert.equal(mismatch.status,1);const failure=JSON.parse(mismatch.stdout).results[0];assert.equal(failure.expectedMatched,false);
    assert.deepEqual(failure.replayDifference,{path:'$.scene.units[1].hp',reason:'value',expected:'1874',actual:'1873'});
    const conflicting=run('--seed','1');assert.equal(conflicting.status,1);assert.match(conflicting.stderr,/omit --hero/);
  }finally{await rm(directory,{recursive:true,force:true});}
});
