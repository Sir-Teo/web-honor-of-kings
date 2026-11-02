import test from 'node:test';
import assert from 'node:assert/strict';
import { build } from 'esbuild';

const result = await build({ stdin: { contents: "export { Game } from './src/game'; export { sourceToSimulation, simulationToSource } from './src/native-layout';", resolveDir: process.cwd() }, bundle: true, write: false, format: 'esm', platform: 'node', target: 'es2022' });
const { Game, sourceToSimulation, simulationToSource } = await import(`data:text/javascript;base64,${Buffer.from(result.outputFiles[0].text + '\n//# sourceURL=virtual:game-test-bundle\n').toString('base64')}`);
const beamStep = (game, ms) => { game.updateProjectiles(ms/1000,ms); game.updateAreas(ms/1000,ms); };
// Explicit one-millisecond Action visits: parent emission, then deferred child Enter.
const enterS1Children=game=>{game.updateProjectiles(.001,1);game.updateProjectiles(.001,1);};
const step = (game, seconds) => { for (let i = 0; i < Math.ceil(seconds * 30); i++) game.update(1 / 30); };
const isolate = (hero = 'hou-yi') => {
  const game = new Game(hero);
  game.units = [game.player]; game.player.pos = { x: 1000, y: 800 }; game.waveScheduler = { update: () => [], nextBatchSeconds: Infinity };
  return game;
};
const enemy = (game, pos = { x: 1200, y: 800 }, options = {}) => game.createUnit('hero', 'red', pos, { hp: 1000, maxHp: 1000, ...options });

test('hero kills emit ordered independently camp-bound presentation events without inventing firstblood awards',()=>{
  const game=isolate('arthur');
  const a=enemy(game,{x:1200,y:800},{heroId:'angela'}),b=enemy(game,{x:1300,y:800},{heroId:'hou-yi'});
  game.killUnit(game.player,a);game.killUnit(game.player,b);
  assert.deepEqual(game.drainHeroKillEvents(),[
    {sequence:1,killer:'arthur',victim:'angela',killerAllied:true,victimAllied:false},
    {sequence:2,killer:'arthur',victim:'hou-yi',killerAllied:true,victimAllied:false},
  ]);
  assert.deepEqual(game.drainHeroKillEvents(),[]);
  const hostile=enemy(game,{x:1400,y:800},{heroId:'angela'});
  game.killUnit(hostile,game.player);
  assert.deepEqual(game.drainHeroKillEvents(),[{sequence:3,killer:'angela',victim:'arthur',killerAllied:false,victimAllied:true}]);
});

test('unbound nonhero-killer presentation keeps the practice fallback',()=>{
  const game=isolate(),tower=game.createUnit('tower','red',{x:1200,y:800});
  game.killUnit(tower,game.player);
  assert.deepEqual(game.drainHeroKillEvents(),[]);
  assert.match(game.getAnnouncement().text,/Red team defeated/);
});

test('browser walking faces its actual source-metric displacement', () => {
  const game=isolate('angela'),before={...game.player.pos};
  game.setInput({move:{x:1,y:1},aim:{x:1,y:0},pointerWorld:{x:0,y:0},attack:false});
  game.update(1/30);
  const dx=game.player.pos.x-before.x,dy=game.player.pos.y-before.y;
  assert.ok(Math.hypot(dx,dy)>0);
  const dot=(Math.cos(game.player.heading)*dx+Math.sin(game.player.heading)*dy)/Math.hypot(dx,dy);
  assert.ok(dot>1-1e-12);
});

test('provisional ranged retreat increases distance inside its source-metric close range', () => {
  const game=isolate('hou-yi'),origin=game.movementRawPosition(game.player.pos),target=enemy(game,sourceToSimulation({x:(origin.x+3000)/1000,z:origin.z/1000}));
  game.player.player=false; // This fixture exercises bot strategy, not joystick navigation.
  game.player.attackTimer=Infinity;game.player.cooldowns=[10000,10000,10000];
  const before=Math.hypot(game.player.pos.x-target.pos.x,game.player.pos.y-target.pos.y);
  game.updateBot(game.player,1/30,33);
  const after=Math.hypot(game.player.pos.x-target.pos.x,game.player.pos.y-target.pos.y);
  assert.ok(after>before);
});

test('ordinary ranged basic attacks release then apply damage once to their execution victim', () => {
  const game = isolate(); const target = enemy(game);
  game.basicAttack(game.player, target);
  for (let i = 0; i < 40; i++) game.updateProjectiles(.02);
  assert.ok(1000 - target.hp >= game.player.attack * .92 && 1000 - target.hp <= game.player.attack * 1.08, `health after single hit: ${target.hp}`);
  assert.equal(game.projectiles.length, 0);
});

test('Angela S1 excludes normal towers/crystals without consuming its projectile on them', () => {
  for(const kind of ['tower','base']){
    const game=isolate('angela'),organ=game.createUnit(kind,'red',{x:1100,y:800},{hp:10000,maxHp:10000,radius:25});
    const hero=enemy(game,{x:1200,y:800},{hp:10000,maxHp:10000});
    game.fireProjectile(game.player,hero.pos,100,{kind:'skill',effect:'scorching-barrage'});
    for(let i=0;i<25;i++)game.updateProjectiles(.02);
    assert.equal(organ.hp,10000);assert.ok(hero.hp<10000);assert.equal(game.projectiles.length,0);
  }
  const game=isolate('angela');game.skillEffect(game.player,'scorching-barrage',{x:1200,y:800},100);enterS1Children(game);
  assert.equal(game.projectiles.length,5);assert.ok(game.projectiles.every(p=>p.effect==='scorching-barrage'));
});

test('Angela S1 pierces ordinary minions once each and stops hit processing at the first accepted hero', () => {
  const game=isolate('angela');
  const first=game.createUnit('minion','red',{x:1100,y:800},{hp:10000,maxHp:10000,radius:25});
  const second=game.createUnit('minion','red',{x:1200,y:800},{hp:10000,maxHp:10000,radius:25});
  const hero=enemy(game,{x:1300,y:800},{hp:10000,maxHp:10000,radius:25});
  const behind=game.createUnit('minion','red',{x:1400,y:800},{hp:10000,maxHp:10000,radius:25});
  game.fireProjectile(game.player,hero.pos,100,{kind:'skill',effect:'scorching-barrage'});
  const projectile=game.projectiles[0];
  for(let i=0;i<35;i++)game.updateProjectiles(.02);
  assert.ok(first.hp<10000);assert.ok(second.hp<10000);assert.ok(hero.hp<10000);assert.equal(behind.hp,10000);
  assert.deepEqual([...projectile.barrageHitTargets],[first.id,second.id,hero.id]);assert.equal(game.projectiles.length,0);
});

test('Angela S1 target deduplication is per projectile across repeated overlap updates', () => {
  const game=isolate('angela'),target=game.createUnit('minion','red',{x:1100,y:800},{hp:10000,maxHp:10000,radius:25});
  game.fireProjectile(game.player,target.pos,100,{kind:'skill',effect:'scorching-barrage',pos:{...target.pos},velocity:{x:0,y:0}});
  game.updateProjectiles(0);const first=target.hp;for(let i=0;i<10;i++)game.updateProjectiles(.02);assert.equal(target.hp,first);assert.equal(game.projectiles.length,1);
  game.fireProjectile(game.player,target.pos,100,{kind:'skill',effect:'scorching-barrage',pos:{...target.pos},velocity:{x:0,y:0}});game.updateProjectiles(0);
  assert.ok(target.hp<first);assert.equal(game.projectiles.length,2);
});

test('Angela S1 active damage uses source rank/AP, integer armor then repeat factor, shared across casters', () => {
  const game=isolate('angela');game.applyAngelaSkillMark=()=>{};
  const target=enemy(game,{x:1200,y:800},{hp:10000,maxHp:10000,magicArmor:30});
  const ally=game.createUnit('hero','blue',{x:1000,y:850},{heroId:'angela',power:0});
  game.dealAngelaS1Damage(game.player,target);assert.equal(target.hp,9734,'280 with source armor reduction476basis truncates to266');
  game.dealAngelaS1Damage(ally,target);assert.equal(target.hp,9655,'repeat applies after armor:266*.3 truncates79, not80');
  const another=enemy(game,{x:1250,y:800},{hp:10000,maxHp:10000,magicArmor:0});game.player.skillRanks[0]=6;game.player.power=201;
  game.dealAngelaS1Damage(game.player,another);assert.equal(another.hp,9380,'new target receives full source620 baseline');
});

test('Angela active S1 repeat lifetime is independent per context with strict crossing and target cleanup', () => {
  const game=isolate('angela');game.applyAngelaSkillMark=()=>{};const target=enemy(game,{x:1200,y:800},{hp:10000,maxHp:10000,magicArmor:0});
  game.dealAngelaS1Damage(game.player,target);game.advanceAngelaRepeatActions(3000);
  assert.equal(game.angelaRepeats.contexts.length,1);let before=target.hp;game.dealAngelaS1Damage(game.player,target);assert.equal(before-target.hp,84);
  game.advanceAngelaRepeatActions(1);assert.equal(game.angelaRepeats.contexts.length,1,'younger context remains after the older one crosses');
  game.advanceAngelaRepeatActions(3001);assert.equal(game.angelaRepeats.contexts.length,0);before=target.hp;game.dealAngelaS1Damage(game.player,target);assert.equal(before-target.hp,280);
  game.killUnit(game.player,target);assert.equal(game.angelaRepeats.contexts.length,0,'chosen practice departure cleanup releases target membership');
});

test('Angela active repeat attenuation does not scale the independent mark damage stage', () => {
  const game=isolate('angela');const target=enemy(game,{x:1200,y:800},{hp:10000,maxHp:10000,magicArmor:0});
  game.dealAngelaS1Damage(game.player,target);assert.equal(target.hp,9710);
  game.dealAngelaS1Damage(game.player,target);assert.equal(target.hp,9606,'second active84 plus mark2 damage20, independently mitigated');
  for(let i=0;i<3;i++)game.dealAngelaS1Damage(game.player,target);
  assert.equal(target.hp,9234,'five accepted hits: active280+4*84 and independent marks10+20+30+40+50');
  assert.deepEqual(target.burns[game.player.id],{count:5,elapsedMs:0});
});

test('Angela ordinary mark arithmetic uses post-add layers, caster stats and independent originator keys',()=>{
  const game=isolate('angela'),target=enemy(game,{x:1200,y:800},{hp:10000,maxHp:10000,magicArmor:0});game.player.power=333;
  const casterHp=game.player.hp;
  game.applyAngelaSkillMark(game.player,target,14210);assert.equal(target.hp,9984);
  game.applyAngelaSkillMark(game.player,target,14230);assert.equal(target.hp,9951);
  game.applyAngelaSkillMark(game.player,target,14220);assert.equal(target.hp,9902,'layer3 computes49 after coefficient multiplication, not3*16');
  const ally=game.createUnit('hero','blue',{x:1000,y:850},{heroId:'angela',power:0});game.applyAngelaSkillMark(ally,target,14210);
  assert.equal(target.hp,9892);assert.equal(target.burns[ally.id].count,1);assert.equal(target.burns[game.player.id].count,3);assert.equal(game.player.hp,casterHp,'marked target receives damage, caster supplies stats');
  const before=target.hp;target.dead=true;game.applyAngelaSkillMark(game.player,target,14210);assert.equal(target.hp,before);assert.equal(target.burns[game.player.id].count,3);
});

test('Angela mark clock retains a zero-layer object at exact3000 and uses paused integer practice time',()=>{
  const game=isolate('angela'),target=game.createUnit('minion','red',{x:1200,y:800},{hp:10000,maxHp:10000,magicArmor:0});
  game.updatePlayer=()=>{};game.updateBot=()=>{};
  for(let i=0;i<12;i++)game.applyAngelaSkillMark(game.player,target,14210);assert.equal(target.burns[game.player.id].count,10);
  for(let i=0;i<74;i++)game.update(.04);game.update(.039);assert.deepEqual(target.burns[game.player.id],{count:10,elapsedMs:2999});
  game.paused=true;game.update(.04);assert.equal(target.burns[game.player.id].elapsedMs,2999);game.paused=false;
  game.applyAngelaSkillMark(game.player,target,14210);assert.deepEqual(target.burns[game.player.id],{count:10,elapsedMs:0},'admission refreshes even at cap');
  for(let i=0;i<75;i++)game.update(.04);assert.deepEqual(target.burns[game.player.id],{count:0,elapsedMs:3000});
  game.applyAngelaSkillMark(game.player,target,14210);assert.deepEqual(target.burns[game.player.id],{count:1,elapsedMs:0});
});

test('only selected Angela hurt events admit marks; upstream Cinder impact has no guessed mark producer',()=>{
  const game=isolate('angela'),target=enemy(game,{x:1200,y:800},{hp:10000,maxHp:10000,magicArmor:0});
  game.dealDamage(game.player,target,100,true,1);assert.deepEqual(target.burns,{});
  game.player.skillRanks[1]=1;game.dealDamage(game.player,target,100,true,1,14220);assert.equal(target.burns[game.player.id].count,1);assert.equal(target.hp,9765);
});

test('Angela selected S2/S3 hurt stages exclude organs without conflating upstream impact behavior', () => {
  for(const kind of ['tower','base']){
    const game=isolate('angela'),organ=game.createUnit(kind,'red',{x:1100,y:800},{hp:10000,maxHp:10000,radius:25});
    game.player.skillRanks[1]=1;game.skillEffect(game.player,'chaos-cinder',organ.pos,100);for(let i=0;i<60;i++)game.updateProjectiles(.02);game.updateAreas(.01);
    assert.equal(organ.hp,10000);assert.deepEqual(organ.burns,{});assert.ok(game.areas.some(area=>area.kind==='cinder'),'ignored organ does not stop source flight; travel completion creates the pool');
    game.areas=[];game.player.skillRanks[2]=1;game.skillEffect(game.player,'blazing-brilliance',organ.pos,100);beamStep(game,300);
    assert.equal(organ.hp,10000);assert.deepEqual(organ.burns,{});
  }
});

test('selected Angela pool and beam hurts use per-hit source rank/AP and never S1 repeat attenuation',()=>{
  for(const[id,rank,first,second]of[[14220,2,193,206],[14230,3,272,285]]){
    const game=isolate('angela'),target=enemy(game,{x:1200,y:800},{hp:10000,maxHp:10000,magicArmor:30});
    game.player.skillRanks[id===14220?1:2]=rank;game.player.power=201;
    game.dealDamage(game.player,target,9999,true,1,id);assert.equal(target.hp,10000-first);
    game.dealDamage(game.player,target,1,true,1,id);assert.equal(target.hp,10000-first-second);
    assert.equal(target.burns[game.player.id].count,2);assert.equal(game.angelaRepeats.contexts.length,0);
  }
});

test('explosive projectiles damage only enemies within their blast', () => {
  const game = isolate('angela'); const first = enemy(game); const near = enemy(game, { x: 1240, y: 800 }); const far = enemy(game, { x: 1500, y: 800 });
  game.fireProjectile(game.player, first.pos, 100, { aoe: 115 });
  for (let i = 0; i < 20; i++) game.updateProjectiles(.02);
  assert.ok(first.hp < 1000); assert.ok(near.hp < 1000); assert.equal(far.hp, 1000);
});

test('clear a single lane in order to expose the crystal', () => {
  const game = new Game('arthur');
  const towers = game.units.filter((unit) => unit.team === 'red' && unit.kind === 'tower' && unit.lane === 'mid').sort((a, b) => b.towerOrder - a.towerOrder);
  const base = game.units.find((unit) => unit.team === 'red' && unit.kind === 'base');
  assert.equal(towers.length, 3); assert.equal(game.structureProtected(towers[1]), true); assert.equal(game.structureProtected(base), true);
  towers[0].dead = true; assert.equal(game.structureProtected(towers[1]), false);
  towers[1].dead = true; towers[2].dead = true; assert.equal(game.structureProtected(base), false);
  assert.equal(game.snapshot().redTowers, 6);
});

test('unsupported sieges deal reduced damage and towers prioritize minions', () => {
  const game = isolate(); const tower = game.createUnit('tower', 'red', { x: 1100, y: 800 }, { hp: 10000, maxHp: 10000, range: 310, attackTimer: 0, ranged: true });
  game.dealDamage(game.player, tower, 100); const unassisted = 10000 - tower.hp; tower.hp = 10000;
  const minion = game.createUnit('minion', 'blue', { x: 1250, y: 800 });
  game.dealDamage(game.player, tower, 100); assert.ok(10000 - tower.hp > unassisted * 4);
  game.updateStructure(tower); const shot = game.projectiles[0]; assert.ok(shot.velocity.x > 0, 'tower shoots minion to the right rather than closer hero on left');
  assert.equal(minion.dead, false);
});

test('nearby farming rewards experience and gold even when a minion gets the last hit', () => {
  const game = isolate(); const ally = game.createUnit('minion', 'blue', { x: 1100, y: 800 });
  const target = game.createUnit('minion', 'red', { x: 1120, y: 800 });
  const gold = game.player.gold; game.killUnit(ally, target);
  assert.ok(game.player.gold > gold); assert.ok(game.player.xp > 0);
});

test('native equipment uses source prices, duplicate ingredients, six common slots and sell refunds', () => {
  const game = isolate(); game.player.gold = 10000; const attack = game.player.attack;
  assert.equal(game.buyItem('1111'), true); assert.equal(game.player.gold, 9725); assert.equal(game.player.attack, attack + 20);
  assert.equal(game.buyItem('1111'), true); assert.equal(game.player.attack, attack + 40);
  assert.deepEqual(game.getEquipmentQuote('1121').consumedIndices, [0, 1]); assert.equal(game.getEquipmentQuote('1121').price, 300);
  assert.equal(game.buyItem('1121'), true); assert.deepEqual(game.player.inventory, ['1121']); assert.equal(game.player.gold, 9150); assert.equal(game.player.attack, attack + 75);
  assert.equal(game.buyItem('missing'), false);
  for (const item of ['1211', '1212', '1311', '1312', '1411']) assert.equal(game.buyItem(item), true);
  assert.equal(game.buyItem('1111'), false); assert.equal(game.snapshot().inventory.length, 6);
  const beforeSell=game.player.gold; assert.equal(game.sellItem(0),true); assert.equal(game.player.gold,beforeSell+510); assert.equal(game.player.attack,attack);
  assert.equal(game.sellItem(99),false); assert.equal(game.buyItem('1111'),true);
});

test('Horizon equipment uses its separate one-item slot and never consumes a common slot', () => {
  const game=isolate(); game.player.gold=10000;
  assert.equal(game.buyItem('1611'),true);
  for(let i=0;i<6;i++)assert.equal(game.buyItem('1111'),true);
  assert.equal(game.player.inventory.length,7); assert.equal(game.buyItem('1612'),false); assert.equal(game.buyItem('1111'),false);
  assert.equal(game.sellItem(0),true); assert.equal(game.buyItem('1612'),true);
});

test('skill points gate normal skills and the ultimate until level four', () => {
  const game = isolate(); assert.equal(game.castSkill(1), false); assert.equal(game.castSkill(2), false);
  game.gainXp(game.player, 180); assert.equal(game.player.level, 2); assert.equal(game.upgradeSkill(1), true);
  assert.equal(game.upgradeSkill(1), false); assert.equal(game.castSkill(1), true);
  game.gainXp(game.player, 1000); assert.ok(game.player.level >= 4); assert.equal(game.upgradeSkill(2), true); assert.equal(game.castSkill(2), true);
  assert.equal(game.castSkill(-1), false); assert.equal(game.upgradeSkill(99), false);
});

test('recall completes, pauses with the match, and cancels on movement, damage, or a cast', () => {
  const game = isolate(); game.recall(); step(game, 2); const remaining = game.snapshot().recall;
  game.setPaused(true); step(game, 3); assert.equal(game.snapshot().recall, remaining); game.setPaused(false);
  game.setInput({ move: { x: 1, y: 0 }, aim: { x: 1, y: 0 }, pointerWorld: { x: 0, y: 0 }, attack: false }); step(game, .1); assert.equal(game.snapshot().recall, 0);
  game.setInput({ move: { x: 0, y: 0 }, aim: { x: 1, y: 0 }, pointerWorld: { x: 0, y: 0 }, attack: false });
  game.recall(); const foe = enemy(game); game.dealDamage(foe, game.player, 10); assert.equal(game.snapshot().recall, 0); game.units = [game.player];
  game.recall(); game.castSkill(0); assert.equal(game.snapshot().recall, 0);
  game.recall(); step(game, 7.1); assert.deepEqual(game.player.pos, game.player.spawn);
});

test('recovery restores health and has a cooldown', () => {
  const game = isolate(); game.player.hp = 300; assert.equal(game.recover(), true); assert.equal(game.recover(), false); step(game, 3);
  assert.ok(game.player.hp > 450); assert.ok(game.snapshot().recoveryCooldown > 40);
});

test('rooted bots stay still and jungle monsters respawn once at their camp', () => {
  const game = isolate(); const bot = enemy(game, { x: 1500, y: 800 }, { root: 2, speed: 200, lane: 'mid', heroId: 'angela' });
  const start = { ...bot.pos }; step(game, .5); assert.deepEqual(bot.pos, start);
  game.units = [game.player]; game.player.pos = { x: 2000, y: 1200 };
  const monster = game.createUnit('monster', 'neutral', { x: 800, y: 800 }); game.killUnit(game.player, monster); step(game, 35.1);
  assert.equal(monster.dead, false); assert.deepEqual(monster.pos, monster.spawn); assert.equal(game.units.filter((unit) => unit.id === monster.id).length, 1);
});

test('bots and lane waves create a progressing match without nonfinite state', () => {
  const game = new Game('angela'); step(game, 180); const state = game.snapshot();
  assert.ok(state.blueKills + state.redKills > 0, 'bots engage and register eliminations');
  assert.ok(game.units.some((unit) => unit.kind === 'tower' && (unit.dead || unit.hp < unit.maxHp)), 'lane fights damage towers');
  assert.ok(game.units.length < 650, `bounded live unit count: ${game.units.length}`);
  for (const unit of game.units) { assert.ok(Number.isFinite(unit.hp)); assert.ok(Number.isFinite(unit.pos.x)); assert.ok(Number.isFinite(unit.pos.y)); }
});

test('destroying an exposed enemy crystal wins and freezes the completed match', () => {
  const game = new Game('arthur');
  const base = game.units.find((unit) => unit.team === 'red' && unit.kind === 'base');
  for (const tower of game.units.filter((unit) => unit.team === 'red' && unit.kind === 'tower' && unit.lane === 'mid')) tower.dead = true;
  game.createUnit('minion', 'blue', { ...base.pos }, {nativeUnitKey:'166000:1',nativeElevation:base.nativeElevation});
  // Protection observes arrivals on its logical scan, before the finishing hit.
  for(let i=0;i<5;i++){game.updateNativeLogic(66);game.updateNativeActors(66);}
  game.dealDamage(game.player, base, 100000);
  assert.equal(game.snapshot().result, 'blue'); const time = game.snapshot().time; step(game, 3); assert.equal(game.snapshot().time, time);
  assert.equal(game.recall(), false); assert.equal(game.recover(), false); assert.equal(game.buyItem('blade'), false);
});

test('touch aim is bounded by ability range and casts toward the preview target', () => {
  const game = isolate('angela'); assert.equal(game.previewSkill(1), false);
  assert.equal(game.previewSkill(0, { x: -3, y: 0 }), true);
  const origin = { ...game.player.pos }; assert.equal(game.castSkill(0), true);
  assert.equal(game.projectiles.length,0);enterS1Children(game);const before=game.projectiles[0].nativeMotion.positionRaw.x;game.updateProjectiles(.23);
  assert.ok(game.projectiles[0].nativeMotion.forwardRaw.x<0);assert.ok(game.projectiles[0].nativeMotion.positionRaw.x<before);assert.equal(game.player.pos.x, origin.x);
  game.previewSkill(null); assert.equal(game.skillPreview, null);
});

test('Angela prepared touch preview uses source guide distance in native units across both map axes',()=>{
 for(const[direction,expected]of[[{x:3,y:0},11],[{x:0,y:-3},11],[{x:.5,y:0},5.5],[{x:0,y:-.5},5.5]]){
  const game=isolate('angela'),raw=game.movementRawPosition(game.player.pos),before={x:raw.x/1000,z:raw.z/1000};game.previewSkill(0,direction);
  const target=simulationToSource(game.skillPreview.target);
  assert.ok(Math.abs(Math.hypot(target.x-before.x,target.z-before.z)-expected)<.0001,'prepared axes use native-world guide, independent of simulation aspect');
  assert.equal(game.skillPreview.guideRadiusWorld,11);assert.equal(game.castSkill(0),true);enterS1Children(game);
  assert.deepEqual(game.projectiles[0].nativeMotion.resolvedTargetRaw,game.movementRawPosition(game.skillPreview.target));
 }
});

// These assert observed qualitative kit behavior, not native numerical parity.
test('Arthur charge empowers his next attack rather than immediately dashing', () => {
  const game = isolate('arthur');game.player.pos=sourceToSimulation({x:-20,z:-20}); const target = enemy(game, sourceToSimulation({x:-14,z:-20}), { heroId: 'angela' }); const start = { ...game.player.pos };
  assert.equal(game.castSkill(0), true); assert.deepEqual(game.player.pos, start); assert.ok(game.player.charge > 0);
  assert.equal(game.moveSpeed(game.player),game.player.speed,'self Tick0 waits for a positive action pass');game.update(.001);assert.ok(game.moveSpeed(game.player)>game.player.speed);
  game.basicAttack(game.player, target);assert.deepEqual(game.player.pos,start);assert.equal(game.player.charge,0);
  game.updateProjectiles(0,0);assert.deepEqual(game.player.pos,start);game.updateProjectiles(.001,1);
  assert.ok(game.player.pos.x>start.x);assert.equal(game.isSkillSilenced(target),false,'movement has not completed');game.updateProjectiles(.149,149);
  assert.equal(game.isSkillSilenced(target),true);assert.equal(game.castSkillFor(target,0,start),false);
});
test('Arthur spin follows him and damages enemies over multiple ticks without moving structures', () => {
  const game = isolate('arthur');game.player.skillRanks[1]=1; const target = enemy(game, { x: 1050, y: 800 }); const tower = game.createUnit('tower', 'red', { x: 1060, y: 800 }); const fixed = { ...tower.pos };
  game.createArthurSpinEffect(game.player); game.updateAreas(.01); game.advanceArthurSpinHurts(1); const health = target.hp;
  game.player.pos.x += 10; game.updateAreas(.75); assert.equal(target.hp, health); game.updateAreas(.3); game.advanceArthurSpinHurts(1); assert.ok(target.hp < health); assert.equal(game.areas[0].pos.x, game.player.pos.x); assert.deepEqual(tower.pos, fixed);
});
test('Angela fires multiple fireballs and her cinder stuns then leaves a slow pool', () => {
  const game = isolate('angela'); const target = enemy(game, { x: 1200, y: 800 }, {speed:3600});
  game.skillEffect(game.player, 'scorching-barrage', target.pos, 100);enterS1Children(game);assert.equal(game.projectiles.length, 5);assert.ok(game.projectiles.every(p=>p.nativeMotion.requestedTimeMs===1));game.projectiles = [];
  game.player.skillRanks[1]=1;game.skillEffect(game.player, 'chaos-cinder', target.pos, 100); assert.equal(game.projectiles.length,0); for (let i = 0; i < 60; i++) game.updateProjectiles(.02);
  assert.equal(game.isStunned(target),true); assert.equal(target.hp,1000,'initial control combine has no standalone hurt');assert.deepEqual(target.burns,{});
  assert.ok(game.areas.some((area) => area.kind === 'cinder')); game.updateAreas(.01);
  assert.equal(game.moveSpeed(target),2520,'rank1 contributes3000 basis points to movement');
  assert.equal(target.slow,0,'S2 owns an Action effect rather than the generic Actor timer');assert.ok(target.hp<1000,'separate pool hurt remains active');
});
test('Angela beam channels, grants shield and crowd-control immunity, and deals sustained directional damage', () => {
  const game = isolate('angela'); const target = enemy(game); const offAxis = enemy(game, { x: 1000, y: 1000 });
  game.player.skillRanks[2]=1;game.skillEffect(game.player, 'blazing-brilliance', target.pos, 100); assert.ok(game.player.channel > 0); assert.equal(game.player.shield,0); game.updateProjectiles(.001,1); assert.ok(game.player.shield > 0);
  game.applyControl(game.player, 'stun', 2); assert.equal(game.player.stun, 0);
  const start = { ...game.player.pos }; game.setInput({ move: { x: 1, y: 0 }, aim: { x: 1, y: 0 }, pointerWorld: { x: 0, y: 0 }, attack: false }); game.updatePlayer(.2); assert.deepEqual(game.player.pos, start);
  beamStep(game,10); const firstHit = target.hp; beamStep(game,300); assert.ok(target.hp < firstHit); assert.equal(offAxis.hp, 1000);
});

test('ordinary Angela beam uses source Box24 length, width and XYZ sphere tangency in the native metric',()=>{
  for(const [dx,dz,elevation,expected]of[
    [0,12650,0,true],[0,12651,0,false],[1400,6000,0,true],[1401,6000,0,false],
    [0,-650,0,true],[0,-651,0,false],[0,6000,4.2,true],[0,6000,4.201,false],
  ]){
    const game=isolate('angela'),raw=game.movementRawPosition(game.player.pos);game.player.skillRanks[2]=1;
    const target=enemy(game,sourceToSimulation({x:(raw.x+dx)/1000,z:(raw.z+dz)/1000}),{heroId:'arthur',nativeElevation:elevation,hp:10000,maxHp:10000,magicArmor:0,radius:9999});
    game.skillEffect(game.player,'blazing-brilliance',sourceToSimulation({x:raw.x/1000,z:raw.z/1000+20}),100);
    beamStep(game,300);assert.equal(target.hp<10000,expected,`source metric dx${dx}/dz${dz}/height${elevation}`);
  }
});
test('Hou Yi volley enhances basic attacks and targets additional enemies instead of firing an instant skill fan', () => {
  const game = isolate('hou-yi'); const first = enemy(game,{x:1200,y:800},{heroId:'angela'}); enemy(game, { x: 1210, y: 850 }); enemy(game, { x: 1250, y: 760 });
  const emitted=[];const fire=game.fireProjectile.bind(game);game.fireProjectile=(...args)=>{emitted.push(args[3]);return fire(...args);};
  game.castSkill(0); assert.equal(game.projectiles.length, 0); game.basicAttack(game.player, first); assert.equal(game.projectiles.length,0);assert.equal(game.houYiS1Casts.length,1);
  for (let i = 0; i < 80; i++) game.updateProjectiles(.02);assert.equal(emitted.filter(p=>p.houYiHitProducer==='s1-extra').length,2); assert.equal(game.player.attackStacks,1,'extra target arrows do not add passive layers');
  game.applyHouYiPassiveHit(game.player,'ordinary-main',20);game.applyHouYiPassiveHit(game.player,'ordinary-main',20);
  game.advanceHouYiVolley(game.player,4001); game.projectiles = []; game.basicAttack(game.player, first); assert.equal(game.projectiles.length,0);assert.equal(game.ordinaryBasicCasts.length,1);
});
test('Hou Yi ultimate passes an early minion and controls the first eligible configured hero', () => {
  const game=isolate('hou-yi');game.player.pos=sourceToSimulation({x:-20,z:-20});game.player.skillRanks[2]=1;
  const minion=game.createUnit('minion','red',sourceToSimulation({x:-19.5,z:-20}),{nativeUnitKey:'166003:1'});
  const target=enemy(game,sourceToSimulation({x:-14,z:-20}),{heroId:'angela',hp:10000,maxHp:10000,armor:0});
  assert.equal(game.castSkillFor(game.player,2,target.pos),true);
  for(let i=0;i<9;i++)game.updateProjectiles(.066,66);
  assert.equal(minion.hp,minion.maxHp);assert.equal(target.hp,9200);assert.equal(game.isStunned(target),true);
  assert.equal(game.projectiles.length,0,'source flight is owned by its Action graph, separate from generic projectile damage');
});
test('Flash moves in the aim direction once and obeys cooldown, pause, and crowd control', () => {
  const game = isolate(); const start = { ...game.player.pos }; assert.equal(game.flash(), true); assert.deepEqual(game.player.pos,start); assert.equal(game.flash(), false);
  game.updateNativeLogic(66);assert.ok(game.player.pos.x > start.x);assert.equal(game.snapshot().flashCooldown,120);game.updateNativeActors(66);assert.equal(game.snapshot().flashCooldown,119.934);
  const paused=isolate();paused.setPaused(true);assert.equal(paused.flash(),false);paused.setPaused(false);paused.player.stun=2;assert.equal(paused.flash(),false);
});

test('Arthur retains no mana resource after leveling, as in the official native demonstration', () => {
  const game = isolate('arthur'); assert.equal(game.player.maxMana, 0); assert.equal(game.player.mana, 0);
  assert.equal(game.castSkill(0), true); game.gainXp(game.player, 1000);
  assert.equal(game.player.maxMana, 0); assert.equal(game.player.mana, 0);
  game.player.gold = 1000; game.buyItem('1212'); assert.equal(game.player.maxMana, 0);
});

// S1 now uses source local events; Arthur retains the separate video timing below.
test('Angela S1 cast at the actual fountain survives the old practice rectangle until its source action ends',()=>{
  const game=new Game('angela');game.units=[game.player];game.waveScheduler={update:()=>[],nextBatchSeconds:Infinity};
  assert.equal(game.castSkill(0),true);assert.equal(game.projectiles.length,0);game.updateProjectiles(.001,1);
  assert.equal(game.renderState().angelaS1Root.children.length,5);game.updateProjectiles(.2);assert.equal(game.projectiles.length,5);
  assert.ok(game.projectiles.every(p=>p.nativeMotion.requestedTimeMs===200));
  game.updateProjectiles(.066);assert.equal(game.projectiles.length,5);
  game.updateProjectiles(.734);assert.equal(game.projectiles.length,5,'exact1000ms remains live');
  game.updateProjectiles(.001);assert.equal(game.projectiles.length,0);
});
test('Angela source logical children stay in their row before200, then use native motion and independent hit damage', () => {
  const game = isolate('angela'),raw=game.movementRawPosition(game.player.pos);
  const target=enemy(game,sourceToSimulation({x:raw.x/1000,z:raw.z/1000+10}),{heroId:'arthur',hp:10000,maxHp:10000,magicArmor:0});
  game.player.heading=-Math.PI/2;game.skillEffect(game.player, 'scorching-barrage', target.pos, 100);enterS1Children(game);
  assert.equal(game.projectiles.length,5);const positions=game.projectiles.map(p=>({...p.nativeMotion.positionRaw}));
  game.updateProjectiles(.199);assert.deepEqual(game.projectiles.map(p=>p.nativeMotion.positionRaw),positions);assert.equal(target.hp,10000);
  game.updateProjectiles(.066);assert.equal(game.projectiles[0].nativeMotion.positionRaw.z-positions[0].z,901);assert.equal(game.projectiles[0].nativeMotion.velocityRaw,14320);
  for(let i=0;i<60;i++)game.updateProjectiles(.02);
  assert.equal(game.projectiles.length,0);assert.equal(target.hp,9234,'five accepted source active/passive hurts');assert.equal(target.burns[game.player.id].count,5);
});

test('S1 configured sphere selection uses raw source box tangency rather than legacy simulation radii',()=>{
  const game=isolate('angela'),raw=game.movementRawPosition(game.player.pos),aim=sourceToSimulation({x:raw.x/1000,z:raw.z/1000+10});
  game.player.heading=-Math.PI/2;game.skillEffect(game.player,'scorching-barrage',aim,100);enterS1Children(game);const p=game.projectiles[0],origin=p.nativeMotion.positionRaw;
  const target=enemy(game,sourceToSimulation({x:(origin.x+1150)/1000,z:(origin.z-500)/1000}),{heroId:'arthur',radius:9999});
  assert.equal(game.projectileOverlaps(p,target),true,'750 box halfwidth +400 configured sphere includes tangency');
  target.pos=sourceToSimulation({x:(origin.x+1151)/1000,z:(origin.z-500)/1000});assert.equal(game.projectileOverlaps(p,target),false);
});

test('S1B1 hero component cannot dispatch before its own200ms window',()=>{
  const game=isolate('angela'),raw=game.movementRawPosition(game.player.pos);
  game.player.heading=-Math.PI/2;game.skillEffect(game.player,'scorching-barrage',sourceToSimulation({x:raw.x/1000,z:raw.z/1000+10}),100);enterS1Children(game);const p=game.projectiles[0];game.projectiles=[p];
  const born=p.nativeMotion.positionRaw,target=enemy(game,sourceToSimulation({x:born.x/1000,z:(born.z-500)/1000}),{heroId:'arthur',hp:10000,maxHp:10000,magicArmor:0});
  game.updateProjectiles(.194);assert.equal(target.hp,10000);game.updateProjectiles(.001);assert.equal(target.hp,10000);
  game.updateProjectiles(.004);assert.equal(target.hp,9710);assert.equal(game.projectiles.length,0);
});
test('Arthur ultimate root retains its authored2000ms life independently of the released field', () => {
  const game=isolate('arthur');game.player.pos=sourceToSimulation({x:-20,z:-20});game.player.skillRanks[2]=1;
  const target=enemy(game,sourceToSimulation({x:-14,z:-20}),{heroId:'angela',hp:50000,maxHp:50000});
  assert.equal(game.skillEffect(game.player,'excalibur',target.pos,100),true);
  for(let i=0;i<30;i++)game.updateProjectiles(.066,66);
  assert.equal(game.renderState().arthurUltimate.playerRootMs,1980);assert.equal(game.renderState().arthurUltimate.pendingRoots,1);
  game.updateProjectiles(.066,66);assert.equal(game.renderState().arthurUltimate.pendingRoots,0);assert.equal(game.renderState().arthurUltimate.pendingFields,1);
});


test('respawn clears the prior death animation event before a new actor is built', () => {
  const game = isolate('hou-yi'); const attacker = enemy(game);
  game.killUnit(attacker, game.player);
  assert.equal(game.player.animationName, 'Dead');
  const deathEvent = game.player.animationSequence;
  step(game, 9);
  assert.equal(game.player.dead, false);
  assert.equal(game.player.animationName, '');
  assert.ok(game.player.animationSequence > deathEvent);
});


test('native fountain spawn stays separate from the crystal and is not clamped away by movement', () => {
  const game = new Game('arthur');
  const crystal = game.units.find((unit) => unit.kind === 'base' && unit.team === 'blue');
  assert.ok(Math.hypot(game.player.pos.x - crystal.pos.x, game.player.pos.y - crystal.pos.y) > 180);
  assert.ok(game.player.pos.x < 0, 'fixture retains a native spawn outside the old terrain rectangle');
  const before = { ...game.player.pos };
  game.setInput({ move: { x: 1, y: 0 }, aim: { x: 1, y: 0 }, pointerWorld: { x: 0, y: 0 }, attack: false });
  game.update(1 / 60);
  assert.ok(game.player.pos.x > before.x && game.player.pos.x - before.x < 10);
  const beforeSource = simulationToSource(before), afterSource = simulationToSource(game.player.pos);
  assert.ok(Math.abs(afterSource.z - beforeSource.z) < .001, 'only declared nearest-raw input quantization changes the other axis');
});


test('native property baseline leveling retains recovered HP/ATT units and separate item bonuses', () => {
  for (const [id, baseHp, baseAttack, maxHp, maxAttack] of [
    ['arthur', 3628, 175, 8064, 359], ['angela', 3328, 172, 6070, 303], ['hou-yi', 3362, 166, 6535, 357],
  ]) {
    const game = new Game(id);
    assert.equal(game.player.maxHp, baseHp); assert.equal(game.player.attack, baseAttack);
    game.player.maxHp += 100; game.player.attack += 20;
    game.gainXp(game.player, 1000000000);
    assert.equal(game.player.level, 15); assert.equal(game.player.maxHp, maxHp + 100); assert.equal(game.player.attack, maxAttack + 20);
  }
});


test('lane minions keep native lane identities and remain available through their Dead clip', () => {
  const game = new Game('hou-yi'); game.units = [game.player]; step(game, 13.5);
  const minions = game.units.filter((unit) => unit.kind === 'minion');
  assert.equal(new Set(minions.map((unit) => unit.nativeTemplate)).size, 12);
  for (const unit of minions) {
    assert.ok(unit.nativeConfigId > 0); assert.ok(unit.nativeDeathSeconds > 1.49 && unit.nativeDeathSeconds < 1.51);
  }
  const target = minions.find((unit) => unit.team === 'red');
  game.units = [game.player, target]; game.waveScheduler = { update: () => [], nextBatchSeconds: Infinity };
  game.killUnit(game.player, target);
  assert.equal(target.animationName, 'Dead');
  assert.equal(target.corpseRemaining, target.nativeDeathSeconds);
  step(game, .8); assert.ok(game.units.includes(target));
  assert.ok(target.corpseRemaining > .6 && target.corpseRemaining < .8);
  step(game, .8); assert.ok(!game.units.includes(target));
});


test('source root restrictions expire without crowd-control and retain a blocked basic request until the cache Tick', () => {
  const game = isolate('angela'); const target = enemy(game, { x: 1100, y: 800 });
  game.setInput({ move: { x: 1, y: 0 }, aim: { x: 1, y: 0 }, pointerWorld: target.pos, attack: false });
  assert.equal(game.castSkill(0), true);assert.equal(game.player.forbidMove,0);game.updateProjectiles(.001,1);assert.equal(game.moveSpeed(game.player),0);
  const start = { ...game.player.pos };
  game.updatePlayer(.1); assert.deepEqual(game.player.pos, start);
  assert.equal(game.player.root, 0); assert.equal(game.player.stun, 0);
  game.basicAttack(game.player, target);assert.equal(game.ordinaryBasicCasts.length,0);assert.equal(game.renderState().angelaInput.actors[0].common.stored,1);
  step(game, .3); assert.deepEqual(game.player.pos, start);assert.equal(game.ordinaryBasicCasts.length,0);
  step(game, .1); assert.ok(game.player.pos.x > start.x);assert.equal(game.ordinaryBasicCasts.length,1);assert.equal(game.renderState().angelaInput.actors[0].common.accepted,1);
});

test('practice consumes native queued births and pause freezes the initial 10-second wait', () => {
  const game = new Game('arthur'); game.units = [game.player];
  step(game, 9); assert.equal(game.units.filter(u=>u.kind==='minion').length,0);
  game.setPaused(true); const remaining=game.snapshot().nextWave; step(game,5); assert.equal(game.snapshot().nextWave,remaining);
  game.setPaused(false); step(game,1.05);
  assert.equal(game.units.filter(u=>u.kind==='minion').length,2,'the native empty-sync-map gate admits one route per logic update');
  step(game,3.5);
  const minions=game.units.filter(u=>u.kind==='minion');
  assert.equal(minions.length,20,'initial ordered counts are3/4/3 percamp');
  assert.ok(minions.every(u=>u.routePoints.length>=11&&u.pathIndex>=0));
  assert.ok(game.snapshot().nextWave>28&&game.snapshot().nextWave<31);
});


test('Angela beam uses shared integer root time and retains per-track interval remainder', () => {
  const game=isolate('angela'),target=enemy(game,{x:1200,y:800},{hp:10000,maxHp:10000});
  game.player.skillRanks[2]=1;game.skillEffect(game.player,'blazing-brilliance',target.pos,100);
  assert.equal(game.areas[0].duration,3.3);
  game.updateAreas(.3,300);assert.equal(target.hp,10000,'area-only update cannot advance the root');
  beamStep(game,290);assert.equal(target.hp,10000);
  beamStep(game,10);const first=target.hp;assert.ok(first<10000);
  beamStep(game,249);assert.equal(target.hp,first);
  beamStep(game,1);assert.ok(target.hp<first);
  const second=target.hp;beamStep(game,300);assert.ok(target.hp<second);
  assert.deepEqual(game.areas[0].nativeBeam.query.inspect().tracks.map(t=>t.accumulatorMs),[50,50]);
});

test('beam exact integer end queries while crossing past it leaves without a final check', () => {
  function fixture(){
    const game=isolate('angela'),target=enemy(game,{x:1200,y:800},{hp:10000,maxHp:10000});
    game.player.skillRanks[2]=1;game.skillEffect(game.player,'blazing-brilliance',target.pos,100);beamStep(game,300);
    return{game,target};
  }
  const exact=fixture();for(const ms of [1000,1000,750])beamStep(exact.game,ms);const before=exact.target.hp;beamStep(exact.game,250);
  assert.ok(exact.target.hp<before);assert.equal(exact.game.areas.length,1);
  const endHp=exact.target.hp;beamStep(exact.game,0);assert.equal(exact.target.hp,endHp);assert.equal(exact.game.areas.length,1);
  beamStep(exact.game,1);assert.equal(exact.target.hp,endHp);assert.equal(exact.game.areas.length,0);
  const crossing=fixture();for(const ms of [1000,1000,800])beamStep(crossing.game,ms);const health=crossing.target.hp;beamStep(crossing.game,250);
  assert.equal(crossing.target.hp,health);assert.equal(crossing.game.areas.length,0);
});

test('a late first eligible beam update starts each interval at that update', () => {
  const game=isolate('angela'),target=enemy(game,{x:1200,y:800},{hp:10000,maxHp:10000});
  game.player.skillRanks[2]=1;game.skillEffect(game.player,'blazing-brilliance',target.pos,100);
  beamStep(game,400);const first=target.hp;assert.ok(first<10000);
  beamStep(game,249);assert.equal(target.hp,first);beamStep(game,1);assert.ok(target.hp<first);
});

test('all lane towers use source ActorConfig coordinates and source lane/tier tags', async () => {
  const source=JSON.parse(await (await import('node:fs/promises')).readFile('public/reference/native-entities/structure-profile.json','utf8'));
  const game=new Game('arthur'); const towers=game.units.filter(u=>u.kind==='tower'); assert.equal(towers.length,18);
  const { build }=await import('esbuild'); const output=await build({entryPoints:['src/native-layout.ts'],bundle:true,write:false,format:'esm',platform:'node'});
  const {sourceToSimulation}=await import(`data:text/javascript;base64,${Buffer.from(output.outputFiles[0].text+'\n//# sourceURL=virtual:native-layout-towers\n').toString('base64')}`);
  for(const profile of source.profiles.filter(p=>p.kind==='tower')) {
    const unit=towers.find(u=>u.nativeStructureId===profile.id); assert.ok(unit);
    assert.deepEqual(unit.pos,sourceToSimulation(profile.position)); assert.equal(unit.nativeConfigId,profile.cfgId); assert.equal(unit.nativeTemplate,profile.templateId);
    assert.equal(unit.lane,profile.lane); assert.equal(unit.towerOrder,profile.protectionOrderForCurrentSimulator);
  }
});


test('health recipe follows native per-ingredient rescaling before the resulting item addition', () => {
  const game=isolate(); game.player.gold=10000;
  assert.equal(game.buyItem('1311'),true); assert.equal(game.buyItem('1311'),true);
  game.player.hp=50; const max=game.player.maxHp; assert.equal(game.getEquipmentQuote('1321').price,250);
  assert.equal(game.buyItem('1321'),true); assert.equal(game.player.maxHp,max+300);
  const rescale=(hp,oldMax,newMax)=>Math.floor((hp*newMax+Math.floor(oldMax/2))/oldMax);
  const expected=rescale(rescale(rescale(50,max,max-300),max-300,max-600),max-600,max+300);
  assert.equal(game.player.hp,expected); assert.equal(expected,53);
  assert.notEqual(expected,rescale(50,max,max+300),'a single net rescale loses intermediate native rounding');
  game.player.dead=true; assert.equal(game.buyItem('1311'),true); assert.equal(game.player.hp,0);
});


test('ordinary equipment purchase and sale preserve damaged HP/MP fractions using native rounded rescaling', () => {
  const game=isolate('angela'); game.player.gold=10000;
  const oldHp=game.player.maxHp; game.player.hp=100;
  assert.equal(game.buyItem('1311'),true);
  const expected=Math.floor((100*game.player.maxHp+Math.floor(oldHp/2))/oldHp);
  assert.equal(game.player.hp,expected); assert.ok(game.player.hp<120);
  assert.equal(game.sellItem(0),true); assert.equal(game.player.hp,100);
  const oldMana=game.player.maxMana; game.player.mana=100;
  assert.equal(game.buyItem('1212'),true);
  assert.equal(game.player.mana,Math.floor((100*game.player.maxMana+Math.floor(oldMana/2))/oldMana));
});


test('hero base resource capacity uses original native energy fields with NONE for Arthur', () => {
  assert.equal(new Game('angela').player.maxMana,640);
  assert.equal(new Game('hou-yi').player.maxMana,600);
  assert.equal(new Game('arthur').player.maxMana,0);
});

test('casts consume native rank-dependent energy and reject insufficient resources before effects', () => {
  const angela=isolate('angela'); angela.player.mana=40;
  assert.equal(angela.castSkillFor(angela.player,0,{x:1200,y:800}),true);assert.equal(angela.player.mana,0);
  const cinder=isolate('angela');cinder.player.skillRanks[1]=2;cinder.player.mana=69;
  assert.equal(cinder.castSkillFor(cinder.player,1,{x:1200,y:800}),false);assert.equal(cinder.projectiles.length,0);
  cinder.player.mana=70;assert.equal(cinder.castSkillFor(cinder.player,1,{x:1200,y:800}),true);assert.equal(cinder.player.mana,0);
  const archer=isolate('hou-yi');archer.player.skillRanks[2]=3;archer.player.mana=159;
  assert.equal(archer.castSkillFor(archer.player,2,{x:1200,y:800}),false);
  archer.player.mana=160;assert.equal(archer.castSkillFor(archer.player,2,{x:1200,y:800}),true);assert.equal(archer.player.mana,0);
});

test('source hero defense baselines and level growth preserve separate equipment contributions', () => {
  for(const [hero,physicalAt15,magicalAt15]of[['arthur',423,187],['angela',360,229],['hou-yi',336,187]]){
    const game=isolate(hero);assert.equal(game.player.armor,150);assert.equal(game.player.magicArmor,75);
    game.player.armor+=90;game.player.magicArmor+=100;
    game.gainXp(game.player,1000000000);
    assert.equal(game.player.armor,physicalAt15+90);assert.equal(game.player.magicArmor,magicalAt15+100);
  }
});

test('ordinary practice damage uses deterministic native armor factors with separate defense channels', () => {
  const game=isolate('hou-yi'),target=enemy(game,{x:1200,y:800},{armor:150,magicArmor:600,hp:1000,maxHp:1000});
  for(let i=0;i<5;i++){
    target.hp=1000;game.dealDamage(game.player,target,100);assert.equal(target.hp,920);
  }
  target.hp=1000;game.dealDamage(game.player,target,100,false,1);assert.equal(target.hp,950);
  target.hp=1000;game.dealDamage(game.player,target,100,false,2);assert.equal(target.hp,900);
});

test('native configured skill types propagate through projectile, area, and delayed impact paths', () => {
  const mage=isolate('angela'),target=enemy(mage,{x:1200,y:800},{armor:600,magicArmor:0,hp:10000,maxHp:10000});
  mage.player.skillRanks[1]=1;
  mage.skillEffect(mage.player,'chaos-cinder',target.pos,100);
  assert.equal(mage.angelaCasts[0].damageType,1);assert.equal(mage.projectiles.length,0);
  for(let i=0;i<60;i++)mage.updateProjectiles(.02);
  assert.equal(target.hp,10000,'initial control has no standalone hurt');
  assert.equal(mage.areas.find(area=>area.kind==='cinder').damageType,1);
  mage.updateAreas(.01);assert.equal(target.hp,9865,'selected magical pool and mark use MDEF instead of PDEF');
  const fighter=isolate('arthur');fighter.player.pos=sourceToSimulation({x:-20,z:-20});fighter.player.skillRanks[2]=1;
  const victim=enemy(fighter,sourceToSimulation({x:-14,z:-20}),{heroId:'angela',armor:600,magicArmor:0,hp:1000,maxHp:1000});
  fighter.skillEffect(fighter.player,'excalibur',victim.pos,100);
  for(let i=0;i<7;i++)fighter.updateProjectiles(.066,66);
  assert.equal(victim.hp,840,'source16% maxHP uses magical defense, independently of generic inputdamage and PDEF');
  const archer=isolate('hou-yi');archer.player.skillRanks[1]=1;archer.skillEffect(archer.player,'afterglow',{x:1200,y:800},100);
  for(let i=0;i<10;i++)archer.updateAreas(.025,25);assert.equal(archer.areas[0].damageType,1);
  const arrow=isolate('hou-yi');arrow.player.pos=sourceToSimulation({x:-20,z:-20});arrow.player.skillRanks[2]=1;
  const arrowVictim=enemy(arrow,sourceToSimulation({x:-14,z:-20}),{heroId:'angela',armor:600,magicArmor:0,hp:10000,maxHp:10000});
  arrow.castSkillFor(arrow.player,2,arrowVictim.pos);for(let i=0;i<9;i++)arrow.updateProjectiles(.066,66);
  assert.equal(arrowVictim.hp,9600,'source800 physical burst uses PDEF instead of magical defense');
});

test('soul-level energy growth uses native coefficients while retaining flat item mana', () => {
  for(const [hero,atTwo,atFifteen]of[['angela',685,1280],['hou-yi',642,1200],['arthur',0,0]]){
    const game=isolate(hero);game.gainXp(game.player,game.player.xpNext);
    assert.equal(game.player.level,2);assert.equal(game.player.maxMana,atTwo);
    game.gainXp(game.player,1000000000);assert.equal(game.player.maxMana,atFifteen);
  }
  const game=isolate('hou-yi');game.player.gold=10000;assert.equal(game.buyItem('1212'),true);
  game.gainXp(game.player,1000000000);assert.equal(game.player.maxMana,1600); // source Sapphire adds 400
});

test('native level commit proportionally rescales damaged HP and MP without fixed healing or full refill', () => {
  const game=isolate('angela'),oldHp=game.player.maxHp,oldMp=game.player.maxMana;
  game.player.hp=1000;game.player.mana=100;
  game.gainXp(game.player,game.player.xpNext);
  assert.equal(game.player.level,2);
  assert.equal(game.player.hp,Math.floor((1000*game.player.maxHp+Math.floor(oldHp/2))/oldHp));
  assert.equal(game.player.mana,Math.floor((100*game.player.maxMana+Math.floor(oldMp/2))/oldMp));
  assert.equal(game.player.hp,1059);assert.equal(game.player.mana,107);
});

test('native minions use source stats and live growth without healing stored HP', () => {
  const game=isolate('arthur');
  const request={team:'blue',lane:'mid',unitKey:'166000:1',waveId:1,slotIndex:0};
  game.spawnNativeMinion(request);
  const minion=game.units.find(unit=>unit.nativeUnitKey===request.unitKey);
  assert.equal(minion.hp,2046);assert.equal(minion.maxHp,2046);
  assert.equal(minion.attack,100);assert.equal(minion.armor,180);assert.equal(minion.magicArmor,60);
  minion.hp=1000; game.elapsed=60;game.update(.001);
  assert.equal(minion.maxHp,2119);assert.equal(minion.hp,1000);assert.equal(minion.attack,101);
  game.spawnNativeMinion(request);
  const later=game.units.at(-1);assert.equal(later.hp,2119);assert.equal(later.maxHp,2119);
  game.paused=true;game.elapsed=90;game.update(.04);
  assert.equal(minion.maxHp,2119);assert.equal(minion.hp,1000);
});


const sourcePointOf = unit => simulationToSource(unit.pos);
const near = (actual, expected, tolerance=1e-10) => assert.ok(Math.abs(actual-expected)<=tolerance, `${actual} != ${expected}`);
const displayCount = raw => Math.fround(Math.fround(raw)*Math.fround(.001));
const startNativeMovement = (hero='arthur', move={x:1,y:0}) => {
  const game=isolate(hero);game.player.pos=sourceToSimulation({x:0,z:0});
  game.setInput({move,aim:{x:1,y:0},pointerWorld:game.player.pos,attack:false});return game;
};
test('ordinary hero movement consumes source raw speeds and native integer travel on both map axes',()=>{
  for(const [hero,raw]of [['arthur',3850],['angela',3600],['hou-yi',3700]]){
    const game=startNativeMovement(hero);assert.equal(game.player.speed,raw);game.update(.033);
    near(sourcePointOf(game.player).x,displayCount(Math.trunc(raw*33/1000)));near(sourcePointOf(game.player).z,0);
  }
  const game=startNativeMovement('arthur',{x:0,y:1});game.update(.033);
  near(sourcePointOf(game.player).x,0);near(sourcePointOf(game.player).z,displayCount(-127));
});
test('ordinary diagonal movement normalizes in native map coordinates despite unequal simulation axes',()=>{
  const game=startNativeMovement('arthur',{x:1,y:1});game.update(.033);const p=sourcePointOf(game.player);
  near(p.x,displayCount(70));near(p.z,displayCount(-106));
  assert.ok(Math.abs(Math.hypot(p.x,p.z)-.127)<.001, 'native integer proposal has the axis travel budget, with integer quantization');
  const zero=sourceToSimulation({x:0,z:0}),diagonal=sourceToSimulation({x:1,z:-1});
  const equalNative=startNativeMovement('arthur',{x:diagonal.x-zero.x,y:diagonal.y-zero.y});equalNative.update(.033);
  near(sourcePointOf(equalNative.player).x,displayCount(90));near(sourcePointOf(equalNative.player).z,displayCount(-90));
});
test('movement and waves share integer milliseconds with fractional carry and no paused-time accrual',()=>{
  const game=startNativeMovement();const deltas=[];game.waveScheduler={update:dt=>{deltas.push(dt);return[];},nextBatchSeconds:Infinity};
  game.update(.0006);near(sourcePointOf(game.player).x,0);assert.deepEqual(deltas,[0]);
  game.paused=true;game.update(.04);assert.deepEqual(deltas,[0]);near(game.waveDeltaRemainder,.6);
  game.paused=false;game.update(.0006);assert.deepEqual(deltas,[0,1]);near(sourcePointOf(game.player).x,displayCount(3));near(game.waveDeltaRemainder,.2);
  const frames=startNativeMovement();const ticks=[];frames.waveScheduler={update:dt=>{ticks.push(dt);return[];},nextBatchSeconds:Infinity};
  for(let i=0;i<60;i++)frames.update(1/60);
  assert.equal(ticks.reduce((a,b)=>a+b,0),1000);assert.ok(ticks.every(dt=>dt===16||dt===17));
  const rawTravel=ticks.reduce((sum,dt)=>sum+Math.trunc(3850*dt/1000),0);
  near(sourcePointOf(frames.player).x,displayCount(rawTravel));
});
test('native minion ordinary walking consumes live growth speed rather than the legacy115 proxy',()=>{
  const game=isolate('arthur');game.spawnNativeMinion({team:'blue',lane:'mid',unitKey:'1660000:1',waveId:1,slotIndex:0});
  const minion=game.units.at(-1);assert.equal(minion.speed,2900);
  game.units=[minion];minion.pos=sourceToSimulation({x:0,z:0});minion.routePoints=[sourceToSimulation({x:20,z:0})];minion.pathIndex=0;
  // Prepare the first admitted tree decision without adding walking time.
  for(let i=0;i<3;i++)game.updateBot(minion,0,0,true);
  game.elapsed=360;game.update(.033);assert.equal(minion.speed,2941);near(sourcePointOf(minion).x,displayCount(97));
  game.paused=true;game.elapsed=390;game.update(.04);assert.equal(minion.speed,2941);near(sourcePointOf(minion).x,displayCount(97));
  game.paused=false;game.update(.001);assert.equal(minion.speed,2982);near(sourcePointOf(minion).x,displayCount(99));
});

test('boots preserve explicit duplicate instance history and one active flat effect',()=>{
  const game=isolate('arthur');game.player.gold=10000;
  assert.equal(game.buyItem('1411'),true);const first=game.player.inventoryInstances[0].key;
  assert.equal(game.player.bootFlatMovementRaw,300);assert.equal(game.moveSpeed(game.player),4150);
  assert.equal(game.buyItem('1411'),true);const second=game.player.inventoryInstances[1].key;
  assert.notEqual(first,second);assert.equal(game.player.nextBootEffectSequence,2);
  assert.equal(game.player.bootFlatMovementRaw,300);assert.equal(game.player.bootMovementEffects.find(e=>e.active).key,first);
  assert.equal(game.sellItem(1),true);assert.equal(game.player.bootMovementEffects.find(e=>e.active).key,first);
  assert.equal(game.buyItem('1411'),true);const third=game.player.inventoryInstances[1].key;
  assert.notEqual(third,second);assert.equal(game.player.bootMovementEffects.find(e=>e.key===third).sequence,2);
  assert.equal(game.sellItem(0),true);assert.equal(game.player.bootMovementEffects.find(e=>e.active).key,third);assert.equal(game.player.bootFlatMovementRaw,300);
  assert.equal(game.sellItem(0),true);assert.equal(game.player.bootFlatMovementRaw,0);assert.equal(game.moveSpeed(game.player),3850);
  assert.deepEqual(game.player.inventoryInstances,[]);assert.equal(game.player.nextBootEffectSequence,3);
});
test('competing equal-price boots follow source effect priority and restore the remaining active effect on sale',()=>{
  const game=isolate('arthur');game.player.gold=10000;
  assert.equal(game.buyItem('1426'),true);const deftness=game.player.inventoryInstances[0].key;assert.equal(game.player.bootFlatMovementRaw,700);
  assert.equal(game.buyItem('1421'),true);const fortitude=game.player.inventoryInstances[1].key;
  assert.equal(game.player.bootFlatMovementRaw,500);assert.equal(game.moveSpeed(game.player),4350);
  assert.equal(game.player.bootMovementEffects.find(e=>e.active).key,fortitude);
  assert.equal(game.sellItem(1),true);assert.equal(game.player.bootFlatMovementRaw,700);assert.equal(game.player.bootMovementEffects.find(e=>e.active).key,deftness);
  assert.equal(game.buyItem('1421'),true);assert.equal(game.player.bootFlatMovementRaw,500);
  assert.equal(game.sellItem(0),true);assert.equal(game.player.bootFlatMovementRaw,500,'selling inactive Deftness must not remove the other boots effect');
  assert.deepEqual(game.player.inventoryInstances.map(e=>e.itemId),game.player.inventory);
});
test('boot recipe removes the exact reserved duplicate instance before adding upgraded effect',()=>{
  const game=isolate('arthur');game.player.gold=10000;game.buyItem('1411');game.buyItem('1411');
  const [first,second]=game.player.inventoryInstances.map(e=>e.key);const quote=game.getEquipmentQuote('1426');
  assert.deepEqual(quote.consumedIndices,[0]);assert.equal(quote.price,450);
  const stages=[],reconcile=game.reconcileBootMovementEffects.bind(game);
  game.reconcileBootMovementEffects=()=>{reconcile();stages.push({flat:game.player.bootFlatMovementRaw,active:game.player.bootMovementEffects.find(e=>e.active)?.key});};
  const gold=game.player.gold;assert.equal(game.buyItem('1426'),true);assert.equal(gold-game.player.gold,450);
  const upgraded=game.player.inventoryInstances[1].key;
  assert.deepEqual(game.player.inventory,['1411','1426']);assert.equal(game.player.inventoryInstances[0].key,second);
  assert.equal(game.player.bootMovementEffects.some(e=>e.key===first),false);
  assert.deepEqual(stages,[{flat:300,active:second},{flat:700,active:upgraded}]);
  assert.equal(game.player.bootMovementEffects.find(e=>e.key===upgraded).sequence,2);
  assert.equal(game.sellItem(1),true);assert.equal(game.player.bootFlatMovementRaw,300);assert.equal(game.player.bootMovementEffects.find(e=>e.active).key,second);
});
test('boots flat movement precedes raw equipment percentage in actual native walking distance',()=>{
  const game=startNativeMovement('arthur');game.player.gold=10000;
  assert.equal(game.buyItem('1411'),true);assert.equal(game.buyItem('11110'),true);
  assert.equal(game.player.itemMoveSpeedBasisRaw,500);assert.equal(game.moveSpeed(game.player),4357);
  game.update(.04);near(sourcePointOf(game.player).x,displayCount(174));
  assert.equal(game.sellItem(0),true);assert.equal(game.player.bootFlatMovementRaw,0);assert.equal(game.player.itemMoveSpeedBasisRaw,500);assert.equal(game.moveSpeed(game.player),4042);
  game.player.pos=sourceToSimulation({x:0,z:0});game.update(.04);near(sourcePointOf(game.player).x,displayCount(161));
  assert.equal(game.buyItem('11110'),true);assert.equal(game.player.itemMoveSpeedBasisRaw,1000);
  assert.equal(game.sellItem(0),true);assert.equal(game.player.itemMoveSpeedBasisRaw,500);
});

test('selected Angela pool uses configured Sphere2200 tangency and a world-radius marker',()=>{
 for(const [offset,expected]of [[2600,true],[2601,false]]){
  const game=isolate('angela');game.player.skillRanks[1]=1;
  game.cinderPool({pos:{...game.player.pos},source:game.player.id,team:'blue',damage:100,damageType:1,color:'#f00'},undefined,{x:1000,y:0,z:0});
  const area=game.areas[0],center=game.movementRawPosition(area.pos);
  const target=enemy(game,sourceToSimulation({x:(center.x+offset+1)/1000,z:center.z/1000}),{heroId:'arthur',hp:10000,maxHp:10000,magicArmor:0,radius:9999});
  game.updateAreas(0,0);assert.equal(target.hp,10000,'fresh zero-time Duration waits');game.updateAreas(.001,1);
  assert.equal(target.hp<10000,expected,'source-configured target sphere replaces generic simulation radius');
  assert.equal(area.nativePool.radiusWorld,2.2);
 }
});
test('selected Angela pool queries immediately then preserves the native500ms interval remainder',()=>{
 const game=isolate('angela');game.player.skillRanks[1]=1;
 const target=enemy(game,{...game.player.pos},{heroId:'arthur',hp:10000,maxHp:10000,magicArmor:0});
 game.cinderPool({pos:{...game.player.pos},source:game.player.id,team:'blue',damage:100,damageType:1,color:'#f00'});
 game.updateAreas(.01,10);assert.equal(target.hp,9865);
 game.updateAreas(.49,490);assert.equal(target.hp,9865,'490ms since first query is not enough');
 game.updateAreas(.01,10);assert.equal(target.hp,9720,'next query500ms after first accepts mark2');
});
test('selected pool accepted-dispatch repeat guard rejects same-clock backlog and uses strict30ms boundary',()=>{
 const game=isolate('angela');game.player.skillRanks[1]=1;
 const target=enemy(game,{...game.player.pos},{heroId:'arthur',hp:10000,maxHp:10000,magicArmor:0});
 game.cinderPool({pos:{...game.player.pos},source:game.player.id,team:'blue',damage:100,damageType:1,color:'#f00'});
 game.updateAreas(.001,1);game.updateAreas(2,2000);const after=target.hp;
 game.updateAreas(0,0);assert.equal(target.hp,after,'query backlog does not bypass per-target repeat rejection');
 game.updateAreas(.03,30);assert.equal(target.hp,after,'exact30ms rejects');
 game.updateAreas(.001,1);assert.ok(target.hp<after,'strictly greater than30ms admits remaining query backlog');
});
test('selected pool keeps the3000ms endpoint and leaves before a strict crossing update',()=>{
 const game=isolate('angela');game.player.skillRanks[1]=1;
 game.cinderPool({pos:{...game.player.pos},source:game.player.id,team:'blue',damage:100,damageType:1,color:'#f00'});
 game.updateAreas(0,0);game.updateAreas(3,3000);
 assert.equal(game.areas.length,1);assert.equal(game.areas[0].duration,0);
 game.updateAreas(.001,1);assert.equal(game.areas.length,0);
});
