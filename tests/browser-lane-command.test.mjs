import test from 'node:test';
import assert from 'node:assert/strict';
import {compileSimulation,withSeed} from '../scripts/simulation.mjs';
const {Game,SimulationSession,closestLane,laneRoutes}=await compileSimulation(`
  export {Game} from './game';
  export * from './practice-lanes';
  export {SimulationSession} from '../tools/interaction/simulation-session';`);
const frames=(game,count)=>{
  for(let i=0;i<count;i++){game.updateNativeLogic(66);game.updateNativeActors(66);}
};
const bots=g=>g.units.filter(u=>u.kind==='hero'&&!u.player&&u.team==='blue');
const gap=(a,b)=>Math.hypot((a.x-b.x)*2/3,a.y-b.y);
const push={intent:'push',lane:'mid'},defend={intent:'defend',lane:'bottom'};

test('map selection picks all three lanes using the shared route geometry',()=>{
  for(const lane of ['top','mid','bottom'])assert.equal(closestLane(laneRoutes.blue[lane][5]),lane);
});

test('order assigns only two allies, favors living heroes, never teleports and survives pause',()=>{
  const g=new Game('angela'),[a,b,c,d]=bots(g);
  a.dead=b.dead=true;
  const before=g.units.map(u=>({...u.pos}));
  assert.ok(g.issueLaneCall(push));
  assert.deepEqual(g.units.map(u=>u.pos),before);
  const status=g.laneStatus();
  assert.deepEqual([...status.order.allies].sort(),[c.id,d.id].sort());
  status.order.allies.pop();assert.equal(g.laneStatus().order.allies.length,2);
  g.setPaused(true);
  assert.equal(g.issueLaneCall(defend),false);assert.equal(g.issueLaneCall(null),false);
  g.setPaused(false);assert.equal(g.laneStatus().order.intent,'push');
  assert.equal(g.issueLaneCall({intent:'push',lane:'bad'}),false);
  assert.ok(g.issueLaneCall(null));assert.equal(g.laneStatus().order,null);
});

test('defenders rotate to the front, hold without a target, and fall back through tower losses',()=>{
  const g=new Game('arthur');
  assert.ok(g.issueLaneCall(defend));
  const order=g.laneStatus().order;
  const pair=bots(g).filter(u=>order.allies.includes(u.id));
  const front=()=>g.laneStatus().lanes[2].blue;
  const home=pair.map(u=>u.lane);
  for(const name of ['Outer tower','Inner tower','High ground','Crystal']){
    const target=front();assert.equal(target.name,name);
    for(const ally of pair){
      for(let i=0;i<470;i++)g.updateBot(ally,.066,66);
      assert.ok(gap(ally.pos,target.pos)<36,name);
      const held={...ally.pos};g.updateBot(ally,.066,66);assert.deepEqual(ally.pos,held);
    }
    if(name!=='Crystal')g.killUnit(g.units.find(u=>u.team==='red'&&u.kind==='hero'),g.units.find(u=>u.id===target.id));
  }
  assert.ok(g.issueLaneCall(null));
  assert.deepEqual(pair.map(u=>u.lane),home);
  for(const ally of pair){
    const pos={...ally.pos};g.updateBot(ally,.066,66);assert.notDeepEqual(ally.pos,pos);
  }
});

test('pushing bot waits outside tower range, enters on a counted wave and delivers a basic attack',()=>withSeed(42,()=>{
  const g=new Game('hou-yi');
  const bot=bots(g).find(u=>u.heroId==='hou-yi');
  const tower=g.units.find(u=>u.id===g.laneStatus().lanes[1].red.id);
  g.units=[g.player,bot,tower];g.waveScheduler={update:()=>[],nextBatchSeconds:Infinity};g.jungleCamps.advanceTo=()=>[];
  assert.ok(g.issueLaneCall(push));
  frames(g,370);
  assert.equal(g.basicSearchContains(tower,bot),false);
  assert.ok(gap(tower.pos,bot.pos)<155);
  const waiting={...bot.pos};frames(g,10);assert.deepEqual(bot.pos,waiting);
  const minion=g.createUnit('minion','blue',{...tower.pos},{nativeUnitKey:'166000:1',nativeElevation:tower.nativeElevation,hp:50000,maxHp:50000,root:100});
  frames(g,6);assert.equal(g.laneStatus().lanes[1].red.pressure,1);
  frames(g,55);assert.ok(tower.hp<tower.maxHp);assert.ok(g.basicSearchContains(tower,bot));
  minion.dead=true;frames(g,32);
  assert.equal(g.laneStatus().lanes[1].red.pressure,0);
  assert.equal(g.basicSearchContains(tower,bot),false);
}));

test('the selected target advances down one lane to the crystal and completion retires orders',()=>{
  const g=new Game('angela');g.issueLaneCall(push);
  for(const name of ['Outer tower','Inner tower','High ground','Crystal']){
    const {red}=g.laneStatus().lanes[1];assert.equal(red.name,name);
    const target=g.units.find(u=>u.id===red.id);assert.equal(g.structureProtected(target),false);
    g.killUnit(g.player,target);
  }
  assert.equal(g.matchResult,'blue');assert.equal(g.laneStatus().order,null);
  assert.equal(g.issueLaneCall(defend),false);
});

test('full-world commands affect positions, replay deterministically and include final-frame calls',()=>{
  const config={scenario:'world',hero:'angela',rank:1,spinTarget:'minion',seed:42};
  const s=new SimulationSession(config),baseline=new SimulationSession(config);
  s.command('push-mid');s.advance(170);baseline.advance(170);
  assert.notDeepEqual(bots(s.game).map(u=>u.pos),bots(baseline.game).map(u=>u.pos));
  s.command('defend-bottom');s.advance(65);s.command('release-order');s.command('push-top');
  const recipe=s.toReplay();assert.equal(SimulationSession.fromReplay(recipe).matched,true);
  recipe.commands.pop();assert.equal(SimulationSession.fromReplay(recipe).matched,false);
  recipe.config.scenario='fountain';assert.throws(()=>SimulationSession.fromReplay(recipe),/does not belong/);
});
