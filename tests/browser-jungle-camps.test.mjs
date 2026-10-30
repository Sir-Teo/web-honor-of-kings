import test from 'node:test';import assert from 'node:assert/strict';import {build} from 'esbuild';
const bundle=await build({stdin:{contents:"export*from'./src/browser-jungle-camps';export*from'./src/native-browser-jungle-camps';export{Game}from'./src/game';export{sourceToSimulation}from'./src/native-layout';",resolveDir:process.cwd()},bundle:true,write:false,format:'esm',platform:'node'});
const api=await import('data:text/javascript;base64,'+Buffer.from(bundle.outputFiles[0].text+'\n//# sourceURL=virtual:jungle-camp-tests\n').toString('base64'));
const step=(g,ms)=>{for(let t=0;t<ms;t+=66){g.updateNativeLogic(66);g.updateNativeActors(66);}};
function isolated(){const g=new api.Game('arthur');g.units=[g.player];g.waveScheduler={update:()=>[],nextBatchSeconds:Infinity};g.updatePlayer=()=>{};g.updateBot=()=>{};return g;}

test('selected ordinary camps emit20 configured members after startup and availability, without staged objectives',()=>{
 const r=new api.BrowserJungleCamps();assert.equal(r.templateKeys.length,16);assert.deepEqual(r.advanceTo(25999),[]);
 assert.equal(r.snapshot().camps.length,16);let all=[];
 for(let t=26004;t<31000;t+=66)all.push(...r.advanceTo(t));
 assert.equal(all.length,20);assert.equal(new Set(all.map(s=>s.id)).size,20);
 assert.equal(all.filter(s=>s.plan.member.chainIndex>0).length,4);
 for(const s of all){assert.equal(s.plan.camp.classification,'ordinary-camp');assert.equal(s.cycle,1);assert.ok(s.availableClockMs>=s.birthClockMs+s.plan.member.displayDelayMs);assert.ok(s.availableClockMs>=s.birthClockMs+s.plan.member.forbidSelectTimeMs);}
 assert.equal(r.snapshot().nativeBornControllerInstalled,false);assert.throws(()=>r.advanceTo(100),/Monotonic/);
});

test('a linked camp rearms only after its last live member; duplicate and stale deaths cannot affect a fresh cycle',()=>{
 const r=new api.BrowserJungleCamps();let initial=[];for(let t=66;t<=31020;t+=66)initial.push(...r.advanceTo(t));
 const main=initial.find(s=>s.plan.member.cfgId===266008),members=initial.filter(s=>s.plan.camp.id===main.plan.camp.id);
 assert.equal(members.length,2);assert.equal(r.memberDied(members[0].id,31020),true);assert.equal(r.memberDied(members[0].id,31020),false);
 const state=()=>r.snapshot().camps.find(c=>c.id===main.plan.camp.id);assert.equal(state().birthDueMs,null);assert.equal(state().living,1);
 r.advanceTo(36000);assert.equal(r.memberDied(members[1].id,36000),true);const birthDue=36000+main.plan.camp.spawnIntervalMs;
 assert.equal(state().birthDueMs,birthDue);assert.deepEqual(r.advanceTo(birthDue-1),[]);assert.deepEqual(r.advanceTo(birthDue),[]);
 const second=r.advanceTo(birthDue+2000);assert.equal(second.length,2);assert.ok(second.every(s=>s.cycle===2&&!members.some(old=>old.id===s.id)));
 assert.equal(r.memberDied(members[0].id,birthDue+2000),false);assert.equal(state().living,2);
});

test('normal Game replaces invented monsters with20 exact camp actors and refreshes their configured stats',()=>{
 const g=isolated();assert.equal(g.units.filter(u=>u.kind==='monster').length,0);step(g,31000);
 const monsters=g.units.filter(u=>u.kind==='monster');assert.equal(monsters.length,20);
 assert.ok(monsters.every(u=>u.nativeJungleKey&&u.nativeJungleSpawnId&&u.nativeJungleCampId&&u.maxHp>650));
 const lizard=monsters.find(u=>u.nativeJungleKey==='266023:1');assert.equal(lizard.nativeElevation,1);assert.deepEqual(g.arthurUltimateRawPosition(lizard),{x:-38600,y:1000,z:3900});
 assert.equal(lizard.hp,lizard.maxHp);assert.equal(lizard.attack,150);assert.equal(g.renderState().jungle.camps.reduce((n,c)=>n+c.living,0),20);
});

test('actual Game deaths rearm the whole linked camp and recreate fresh source actors after the authored interval',()=>{
 const g=isolated();step(g,31000);const monsters=g.units.filter(u=>u.kind==='monster'),main=monsters.find(u=>u.nativeJungleKey==='266008:1');
 const members=monsters.filter(u=>u.nativeJungleCampId===main.nativeJungleCampId);assert.equal(members.length,2);
 g.killUnit(g.player,members[0]);assert.equal(g.renderState().jungle.camps.find(c=>c.id===main.nativeJungleCampId).birthDueMs,null);
 g.killUnit(g.player,members[1]);const due=g.renderState().jungle.camps.find(c=>c.id===main.nativeJungleCampId).birthDueMs;
 assert.equal(due,g.logicalElapsedMs+70000);assert.equal(g.monsterRespawns.length,0);
 step(g,70000+2200);const fresh=g.units.filter(u=>!u.dead&&u.nativeJungleCampId===main.nativeJungleCampId);
 assert.equal(fresh.length,2);assert.ok(fresh.every(u=>!members.some(old=>old.id===u.id||old.nativeJungleSpawnId===u.nativeJungleSpawnId)));
 assert.ok(fresh.every(u=>u.hp===u.maxHp));assert.deepEqual(fresh.map(u=>u.pos),members.map(u=>u.spawn));
});

test('ordinary source camps remain idle near a hero, then retaliate and help linked members after damage',()=>{
 const g=isolated(),updateBot=api.Game.prototype.updateBot;step(g,31000);
 const main=g.units.find(u=>u.nativeJungleKey==='266008:1'),group=g.units.filter(u=>u.nativeJungleCampId===main.nativeJungleCampId);
 const raw=g.arthurUltimateRawPosition(main);g.player.pos=api.sourceToSimulation({x:(raw.x+2000)/1000,z:raw.z/1000});
 let hp=g.player.hp;updateBot.call(g,main,.066,66);assert.equal(g.player.hp,hp);assert.equal(main.nativeJungleAggressorId,undefined);
 g.applyDamageAmount(g.player,main,1);assert.ok(group.every(u=>u.nativeJungleAggressorId===g.player.id));
 updateBot.call(g,main,.066,66);assert.equal(g.player.hp,hp);step(g,330);assert.ok(g.player.hp<hp);
 g.player.pos=api.sourceToSimulation({x:(raw.x+2600)/1000,z:raw.z/1000});step(g,198);hp=g.player.hp;const held={...main.pos};
 updateBot.call(g,main,.066,66);assert.deepEqual(main.pos,held,'ordinary wait observes root completion before pursuit');step(g,990);const before={...main.pos};
 updateBot.call(g,main,.066,66);assert.equal(g.player.hp,hp);assert.notDeepEqual(main.pos,before);
 const moved=g.arthurUltimateRawPosition(main);assert.ok(moved.x>raw.x&&moved.x-raw.x<=Math.trunc(main.speed*66/1000)+1);
});

test('Game pause freezes initial camp availability as well as combat clocks',()=>{
 const g=isolated();g.setPaused(true);step(g,32000);assert.equal(g.logicalElapsedMs,0);assert.equal(g.units.filter(u=>u.nativeJungleSpawnId).length,0);
 g.setPaused(false);step(g,31000);assert.equal(g.units.filter(u=>u.nativeJungleSpawnId).length,20);
});
