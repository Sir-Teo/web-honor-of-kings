import test from 'node:test';
import assert from 'node:assert/strict';
import {compileSimulation,withSeed} from '../scripts/simulation.mjs';
const {Game,RiverWatch,mistPockets,riverSites,watchGap,mesh,node}=await compileSimulation(`
  export {Game} from './game'; export * from './river-watch';
  export {NATIVE_PREPARED_PATH_MESH as mesh} from './native-navigation-path-mesh-profile';
  export {nativeFlatNavPointNode as node} from './native-flat-navigation-resolver';`);
const tick=(g,n)=>{for(let i=0;i<n;i++){g.updateNativeLogic(66);g.updateNativeActors(66);}};
const actors=(g,team)=>g.units.filter(u=>u.heroId&&u.team===team);
const next=(w,units,n)=>{for(let i=0;i<n;i++)w.advance(100,units,()=>false,[]);};

test('River Watch starts with shared allied sight and no red hero locations, Practice is unchanged',()=>{
  const g=new Game('arthur','river'),plain=new Game('arthur');
  assert.equal(g.sceneState().units.filter(u=>u.heroId).length,5);
  assert.equal(plain.sceneState().units.filter(u=>u.heroId).length,10);
  assert.equal(plain.sceneState().watch,undefined);
  const [enemy]=actors(g,'red'),ally=actors(g,'blue')[2];
  enemy.pos={x:1200,y:800};ally.pos={x:1200,y:980};
  g.watch.refreshSight(g.units);assert.ok(g.watch.spotted('blue',enemy.id));
  ally.dead=true;g.watch.refreshSight(g.units);assert.equal(g.watch.spotted('blue',enemy.id),false);
  g.setPaused(true);const before=g.watch.snapshot();tick(g,10);assert.deepEqual(g.watch.snapshot(),before);
});

test('mist defeats distant sight and basic acquisition until contact or a timed damage reveal',()=>{
  const g=new Game('hou-yi','river'),enemy=actors(g,'red')[0],ally=g.player;
  enemy.pos={...mistPockets[0]};ally.pos={...enemy.pos,y:enemy.pos.y+90};
  const w=g.watch;w.refreshSight(g.units);
  assert.equal(w.spotted('blue',enemy.id),false);
  assert.equal(g.nearestBasicEnemy(ally,u=>u===enemy),undefined);
  g.applyDamageAmount(enemy,ally,12);
  assert.equal(g.nearestBasicEnemy(ally,u=>u===enemy),enemy);
  next(w,g.units,22);assert.equal(w.spotted('blue',enemy.id),false);
  ally.pos.y-=40;w.refreshSight(g.units);assert.ok(w.spotted('blue',enemy.id));
});

test('contested capture freezes, pays once, grants team sight then expires and rotates',()=>{
  const g=new Game('arthur'),w=new RiverWatch();
  const [a,b]=actors(g,'blue'),[enemy]=actors(g,'red');b.dead=true;
  next(w,g.units,300);assert.equal(w.active,true);
  a.pos=w.site.pos;next(w,g.units,25);assert.equal(w.snapshot().progress,50);
  enemy.pos=w.site.pos;next(w,g.units,30);assert.equal(w.snapshot().progress,50);
  assert.ok(w.snapshot().contested);
  enemy.pos={...w.site.pos,x:w.site.pos.x-475};
  next(w,g.units,25);assert.equal(w.snapshot().owner,'blue');
  assert.equal(a.gold,400);assert.equal(b.gold,400);assert.equal(enemy.gold,300);
  assert.ok(w.spotted('blue',enemy.id));next(w,g.units,350);
  assert.equal(a.gold,400);assert.equal(w.spotted('blue',enemy.id),false);
  assert.equal(w.site.name,'South ford');assert.equal(w.snapshot().seconds,20);
  next(w,g.units,200);assert.equal(w.active,true);
});

test('autobuy spends only bot budgets through the shop and follows each build to six slots',()=>{
  const g=new Game('arthur','river'),heroes=g.units.filter(u=>u.heroId);
  for(const u of heroes)u.gold=30000;
  const notice=g.getAnnouncement();
  for(let i=0;i<7;i++)g.watch.advance(2000,g.units,(id,owner)=>g.buyItem(id,owner),[]);
  for(const u of heroes){
    if(u.player){assert.equal(u.gold,30000);assert.deepEqual(u.inventory,[]);continue;}
    assert.equal(u.inventory.length,6);assert.equal(u.inventoryInstances.length,6);
    assert.ok(u.gold>0 && u.gold<30000);
    assert.equal(u.inventory[0],{arthur:'1421',angela:'1424','hou-yi':'1425'}[u.heroId]);
  }
  assert.equal(g.getAnnouncement(),notice);
});

test('bot follows a mesh route across the jungle and stays in admitted triangles',()=>{
  const g=new Game('arthur','river'),u=actors(g,'blue')[1];
  const goal=riverSites[0].pos;
  for(let i=0;i<520 && watchGap(u.pos,goal)>10;i++){
    g.logicalElapsedMs+=66;
    g.moveUniform(u,goal,66);
    const {x,z}=g.movementRawPosition(u.pos);
    assert.notEqual(node(mesh,[x,0,z]),null);
  }
  assert.ok(watchGap(u.pos,goal)<10);
  assert.ok(g.routes.get(u.id).searches>0);
  assert.equal(g.routes.get(u.id).collision.unsupportedSteps,0);
});

test('a remote seat obeys pause, bounds and death, and returns to bot control on leave',()=>withSeed(42,()=>{
  const g=new Game('hou-yi','river'),dest=riverSites[0].pos;
  const command={kind:'move',point:dest};
  assert.equal(g.companionCommand(command),false);
  g.setCompanion(true);const id=g.watch.guestId,bot=g.units.find(u=>u.id===id);
  assert.ok(id && id!==g.player.id);
  assert.ok(g.issueLaneCall({lane:'mid',intent:'push'}));assert.ok(!g.laneStatus().order.allies.includes(id));
  assert.equal(g.companionCommand({kind:'move',point:{x:Infinity,y:100}}),false);
  assert.equal(g.companionCommand({kind:'cast',slot:9}),false);
  g.setPaused(true);assert.equal(g.companionCommand(command),false);
  g.setPaused(false);assert.ok(g.companionCommand(command));
  const before=watchGap(bot.pos,dest);tick(g,50);assert.ok(watchGap(bot.pos,dest)<before);
  assert.ok(g.companionCommand({kind:'stop'}));const pos={...bot.pos};tick(g,3);assert.deepEqual(bot.pos,pos);
  g.setCompanion(false);assert.equal(g.watch.guestTarget,undefined);
  tick(g,3);assert.notDeepEqual(bot.pos,pos);
  g.setCompanion(true);g.killUnit(actors(g,'red')[0],bot);
  assert.equal(g.companionCommand(command),false);
}));

test('river scenario preserves orders and the map through replay',async()=>{
  const {SimulationSession}=await compileSimulation("export {SimulationSession} from '../tools/interaction/simulation-session'");
  const s=new SimulationSession({scenario:'river',hero:'angela',rank:1,spinTarget:'minion',seed:42});
  s.command('defend-mid');s.advance(500);
  assert.equal(s.report().river.active,true);
  assert.equal(SimulationSession.fromReplay(s.toReplay()).matched,true);
});
