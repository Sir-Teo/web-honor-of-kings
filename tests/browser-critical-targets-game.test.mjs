import test from 'node:test';
import assert from 'node:assert/strict';
import {compileSimulation} from '../scripts/simulation.mjs';
const {SimulationSession,SimulationTimeline,validateReplay,nativeArmorStage}=await compileSimulation(
  "export{SimulationSession,validateReplay}from'../tools/interaction/simulation-session';export{SimulationTimeline}from'../tools/interaction/simulation-runner';export{nativeArmorStage}from'./native-mitigation';");
const config=(hero='angela',duelTarget='hero')=>({scenario:'hero-duel',hero,duelTarget,seed:42,rank:1,spinTarget:'hero'});
const options=()=>({signal:new AbortController().signal,now:()=>0,yieldControl:async()=>{}});
function random(value,run){const previous=Math.random;Math.random=()=>value;try{return run();}finally{Math.random=previous;}}
function oneAttack(hero,kind){
  const s=new SimulationSession(config(hero,kind)),g=s.game,p=s.duel.player,target=s.duel.target;
  const before=target.hp;assert.equal(g.buyItem('1113'),true);
  random(0,()=>{g.basicAttack(p,target);for(let i=0;i<40;i++)g.updateProjectiles(.066,66);});
  return{s,g,p,target,before,critical:g.renderState().criticalHits};
}

test('all three ordinary heroes critically hit configured lane and jungle receivers before integer armor',()=>{
  for(const hero of ['arthur','angela','hou-yi'])for(const kind of ['minion','jungle']){
    const {target,before,critical}=oneAttack(hero,kind),hit=critical.latest;
    assert.equal(critical.rolls,1,hero+kind);assert.equal(critical.hits,1);
    assert.equal(hit.after,Math.trunc(hit.before*18500/10000));
    const expected=nativeArmorStage({amount:hit.after,defense:Math.trunc(target.armor),targetLevel:target.level,
      flatPenetration:0,percentPenetrationBasisPoints:0,damageType:0}).damage;
    assert.equal(before-target.hp,expected);
  }
});

test('configured towers retain immunity11 with real damage delivery and zero critical rolls',()=>{
  for(const hero of ['arthur','angela','hou-yi']){
    const {target,before,critical}=oneAttack(hero,'tower');
    assert.ok(target.hp<before,hero+' really attacked the exposed outer tower');
    assert.equal(critical.rolls,0);assert.equal(critical.hits,0);assert.equal(critical.latest,null);
  }
});

test('strengthened and charged packets use the same configured creep critical policy',()=>{
  for(const kind of ['minion','jungle']){
    const s=new SimulationSession(config('hou-yi',kind)),g=s.game,p=s.duel.player,t=s.duel.target;
    g.buyItem('1113');for(let i=0;i<3;i++)g.applyHouYiPassiveHit(p,'ordinary-main',16);
    random(0,()=>{g.basicAttack(p,t);for(let i=0;i<40;i++)g.updateProjectiles(.066,66);});
    assert.equal(g.renderState().criticalHits.rolls,3);assert.equal(g.renderState().criticalHits.hits,3);
    assert.equal(g.renderState().criticalHits.latest.combineId,169012);
    const a=new SimulationSession(config('arthur',kind));a.game.buyItem('1113');a.command('duel-s1');a.command('duel-attack');
    a.advance(20);assert.equal(a.game.renderState().criticalHits.rolls,1);
    assert.equal(a.game.renderState().criticalHits.latest.combineId,166100);
  }
});

test('nonhero duel config, target stats, equipment commands and death survive replay and rewind',async()=>{
  for(const kind of ['minion','jungle','tower']){
    const s=new SimulationSession(config('angela',kind));assert.equal(s.config.duelTarget,kind);
    assert.equal(s.duel.target.kind,kind==='jungle'?'monster':kind);
    assert.ok(s.duel.target.maxHp>0);assert.equal(s.duel.target.hp,s.duel.target.maxHp);
    s.command('duel-buy-critical');s.command('duel-hold-attack');s.advance(60);s.command('duel-hold-attack');
    assert.equal(SimulationSession.fromReplay(s.toReplay()).matched,true);
    const replay=s.toReplay(),timeline=new SimulationTimeline(s);await timeline.seek(0,options());await timeline.seek(60,options());
    assert.deepEqual(timeline.session.toReplay(),replay);
    assert.match(s.command('duel-target-die'),/do not use hero respawn/);
    if(kind==='tower')assert.match(s.command('duel-enemy-attack'),/Choose/);
  }
});

test('actual lane kill keeps creep rewards and does not invent a hero respawn',()=>{
  const s=new SimulationSession(config('arthur','minion'));
  s.command('duel-buy-critical');s.command('duel-low-health');s.command('duel-attack');s.advance(20);
  const d=s.report().duel;assert.equal(d.target.dead,true);assert.equal(d.target.respawnSeconds,0);
  assert.ok(d.player.gold>0);assert.ok(d.player.xp>0);assert.equal(d.player.kills,0);
  assert.equal(SimulationSession.fromReplay(s.toReplay()).matched,true);
});

test('duel target validation preserves the historical default and rejects unknown families',()=>{
  const explicit=new SimulationSession(config()),legacy=new SimulationSession({...config(),duelTarget:undefined});
  assert.equal(Object.hasOwn(legacy.config,'duelTarget'),false);assert.deepEqual(explicit.toReplay(),legacy.toReplay());
  for(const value of ['boss','crystal','',1,null])assert.throws(()=>validateReplay({version:1,config:{...config(),duelTarget:value},frames:0,commands:[]}),/Unknown duel target/);
});
