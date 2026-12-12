import test from 'node:test';
import assert from 'node:assert/strict';
import {compileSimulation,withSeed} from '../scripts/simulation.mjs';
const {Game,teamFrame,localFrame,RiverWatch,mistPockets,riverSites,watchGap,mesh,node}=await compileSimulation(`
  export {Game} from './game'; export * from './river-sync'; export * from './river-watch';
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

test('River Watch mirrors role, hero, lane and base stats for each pick',()=>{
  for(const pick of ['arthur','angela','hou-yi','oriel']){
    const g=new Game(pick,'river');
    const roster=team=>actors(g,team).map(u=>[u.name,u.lane,u.maxHp,u.attack,u.maxMana]);
    assert.deepEqual(roster('blue'),roster('red'));
    assert.equal(new Set(actors(g,'blue').map(u=>u.name)).size,4);
    assert.equal(g.player.name==='Oriel',pick==='oriel');
  }
});

test('nine seats have their own sight, moves, skill casts and bot handoff',()=>withSeed(73,()=>{
  const g=new Game('arthur','river');
  g.issueLaneCall({intent:'defend',lane:'mid'});
  for(let slot=1;slot<=9;slot++)g.setCompanion(true,slot);
  assert.equal(g.laneStatus().order,null);assert.equal(g.issueLaneCall({intent:'push',lane:'top'}),false);
  const ids=new Set();
  const initial=new Map();
  for(let slot=1;slot<=9;slot++){
    const team=slot<=4?'blue':'red';
    const packet=teamFrame(g,team);
    assert.ok(packet.map.units.every(u=>!u.heroId||u.team===team));
    assert.equal(packet.map.watch.team,team);
    assert.equal(localFrame(packet,team==='blue'?5:1),undefined);
    const actor=localFrame(packet,slot).map.player;
    assert.equal(actor.team,team);ids.add(actor.id);
    initial.set(slot,actor.pos.x);
    assert.ok(g.companionCommand({kind:'move',point:{x:1200+slot,y:800}},slot));
    assert.equal(g.companionCommand({kind:'cast',slot:0,aim:{x:0,y:NaN}},slot),false);
  }
  assert.equal(ids.size,9);assert.ok(!ids.has(g.player.id));
  tick(g,25);
  for(let slot=1;slot<=9;slot++){
    const data=localFrame(teamFrame(g,slot<=4?'blue':'red'),slot);
    assert.notEqual(data.map.player.pos.x,initial.get(slot));
    assert.equal(data.destination.x,1200+slot);
  }
  g.setCompanion(false,6);assert.equal(g.companionCommand({kind:'stop'},6),false);
  assert.equal(g.watch.seats.size,8);assert.equal(g.watch.seats.get(7).target.x,1207);
  g.setCompanion(true,6);assert.equal(g.watch.seats.get(6).target,undefined);
}));

test('Oriel heals allies, obeys skill costs and cooldowns and reveals mist for six seconds',()=>{
  const g=new Game('oriel','river'),p=g.player;
  const ally=actors(g,'blue')[1],foe=actors(g,'red')[0];
  p.skillRanks=[1,1,1];p.mana=400;
  foe.pos={...mistPockets[0]};p.pos={x:foe.pos.x,y:foe.pos.y+125};ally.pos={...p.pos};
  p.hp-=300;ally.hp-=300;
  g.watch.refreshSight(g.units);
  assert.equal(g.watch.spotted('blue',foe.id),false);
  assert.ok(g.castSkillFor(p,1,p.pos));
  assert.ok(p.hp>p.maxHp-300 && ally.hp>ally.maxHp-300);
  assert.equal(p.mana,335);assert.equal(p.cooldowns[1],12);
  assert.equal(g.castSkillFor(p,1,p.pos),false);
  assert.ok(g.castSkillFor(p,0,foe.pos));assert.ok(foe.hp<foe.maxHp);
  assert.ok(g.castSkillFor(p,2,foe.pos));
  g.watch.refreshSight(g.units);assert.ok(g.watch.spotted('blue',foe.id));
  const before=foe.hp;
  for(let slot=1;slot<=9;slot++)g.setCompanion(true,slot);
  tick(g,32);assert.ok(foe.hp<before);
  tick(g,60);assert.equal(g.watch.fields.length,0);assert.equal(p.cooldowns[0],0);
});

test('mirrored heroes alternate first action without changing the roster or Practice order',()=>{
  for(const mode of ['river','practice']){
    const g=new Game('arthur',mode),initial=g.units.map(u=>u.id),seen=[];
    const record=u=>{if(u.heroId)seen.push(u.team);};
    g.updateBot=record;g.updatePlayer=()=>record(g.player);
    tick(g,2);
    assert.deepEqual(g.units.filter(u=>initial.includes(u.id)).map(u=>u.id),initial);
    assert.deepEqual(seen.slice(0,2),['blue','red']);
    assert.deepEqual(seen.slice(10,12),mode==='river'?['red','blue']:['blue','red']);
  }
});

test('Oriel keeps her identity in battle notices and seeded River Watch replays',async()=>{
  const g=new Game('oriel','river');
  g.killUnit(g.player,actors(g,'red')[1]);
  assert.equal(g.drainHeroKillEvents()[0].killer,'oriel');
  assert.ok(g.snapshot().scores.find(s=>s.player).oriel);
  const {SimulationSession}=await compileSimulation("export {SimulationSession} from '../tools/interaction/simulation-session'");
  const s=new SimulationSession({scenario:'river',hero:'oriel',rank:1,spinTarget:'minion',seed:73});
  s.command('defend-mid');s.advance(120);
  assert.ok(s.game.player.oriel);
  assert.equal(SimulationSession.fromReplay(s.toReplay()).matched,true);
  assert.throws(()=>new SimulationSession({...s.config,scenario:'world'}),/Unknown replay hero/);
});
