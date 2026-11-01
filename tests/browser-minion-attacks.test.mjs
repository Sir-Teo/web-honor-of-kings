import test from'node:test';
import assert from'node:assert/strict';
import{readFile}from'node:fs/promises';
import{createHash}from'node:crypto';
import{compileSimulation,withSeed}from'../scripts/simulation.mjs';
const m=await compileSimulation("export{Game}from'./game';export*from'./browser-minion-attack';export*from'./native-minion-attack-profile';export{nativeMinionStats}from'./native-minion-stats';export{NATIVE_WAVE_UNITS}from'./native-wave-profile';export{sourceToSimulation}from'./native-layout';export{SimulationSession}from'../tools/interaction/simulation-session';");
const{Game,sourceToSimulation,createBrowserMinionAttack:root,advanceBrowserMinionAttack:advance,minionAttackProfile:profile}=m;
function fixture(key='166000:1',gap=1){
 const g=new Game('arthur'),t=g.player;t.pos=sourceToSimulation({x:-20+gap,z:-20});t.hp=t.maxHp=10000;t.armor=0;g.units=[t];
 const n=m.NATIVE_WAVE_UNITS[key],stats=m.nativeMinionStats(key,0),s=g.createUnit('minion','red',sourceToSimulation({x:-20,z:-20}),{
  nativeUnitKey:key,nativeTemplate:n.templateId,nativeConfigId:n.cfgId,ranged:n.soldierTypeEnum!=='RES_SOLDIER_TYPE_MELEE',
  hp:stats.maxHp,maxHp:stats.maxHp,attack:stats.attack,armor:stats.armor,magicArmor:stats.magicArmor,speed:stats.speedRaw});
 g.updatePlayer=g.updateBot=g.updateStructure=g.advanceHeroRegeneration=g.advanceManaRegeneration=g.deliverArthurPassive=g.advanceArthurPassiveActions=()=>{};
 g.waveScheduler={update:()=>[],nextBatchSeconds:Infinity};g.jungleCamps.advanceTo=()=>[];
 const tick=n=>{for(let i=0;i<n;i++){g.updateNativeLogic(66);g.updateNativeActors(66);}};
 return{g,s,t,tick,view:()=>g.renderState().minionAttacks,attack:()=>withSeed(1,()=>g.basicAttack(s,t))};
}
test('31 source slots, nine changed/initial roots,16 exact programs and four hurt declarations remain bound',async()=>{
 const raw=await readFile('public'+m.NATIVE_MINION_ATTACK_SOURCE.url),p=JSON.parse(raw),hash=b=>createHash('sha256').update(b).digest('hex');
 assert.equal(hash(raw),m.NATIVE_MINION_ATTACK_SOURCE.sha256);assert.deepEqual(m.NATIVE_MINION_ATTACK_SLOTS,p.units);assert.deepEqual(m.NATIVE_MINION_ATTACK_ROOTS,p.roots);assert.deepEqual(m.NATIVE_MINION_ATTACK_COMBINES,p.combines);
 assert.equal(Object.keys(p.units).length,31);assert.equal(Object.keys(p.roots).length,9);assert.equal(p.programs.length,16);assert.equal(Object.keys(p.combines).length,4);
 for(const d of p.dependencies)assert.equal(hash(await readFile('public'+d.url)),d.sha256);
 for(const r of p.programs)assert.equal(hash(Buffer.from(r.bytesHex,'hex')),r.sourceSha256);
 assert.equal(p.sourceRows.length,13);for(const r of p.sourceRows){const bytes=Buffer.from(r.bytesHex,'hex');assert.equal(hash(bytes),r.sha256);assert.equal(bytes.readInt32LE(0),r.id);assert.equal(bytes[r.fieldOffsets.bAgeImmeExcute],0);}
 for(const f of p.comparatorFixtures){const a=root(10010,42,f.sample);assert.equal(a.clipName,f.sample<=7?'Atk1':'Atk4');assert.equal(f.result,f.operator===2?f.sample<=7:f.sample>7);}
 for(const p of Object.values(m.NATIVE_MINION_ATTACK_ROOTS)){assert.equal(p.skillFields.iCoolDown,0);assert.equal(p.skillFields.bAgeImmeExcute,0);}
});
test('root Ticks are strict after authored release and the complete root gates another attack',()=>{
 for(const id of Object.keys(m.NATIVE_MINION_ATTACK_ROOTS).map(Number)){
  const p=profile(id),a=root(id,42);assert.equal(advance(a,p.releaseMs).release,false);assert.equal(advance(a,0).release,false);
  assert.equal(advance(a,1).release,true);assert.equal(advance(a,1).release,false);advance(a,p.durationMs-a.rootMs);assert.equal(a.ended,false);
  advance(a,1);assert.equal(a.ended,true);assert.equal(advance(a,66).release,false);
 }
 assert.throws(()=>root(999,42),RangeError);assert.throws(()=>root(10010,42,10),RangeError);
});
test('wizard cycle preserves400/400/370 release and authored5000ms recovery rather than a hit counter',()=>{
 let id=10012;
 for(const [expected,release]of [[10012,400],[10022,400],[10023,370],[10012,400]]){
  assert.equal(id,expected);const a=root(id,42);assert.equal(profile(id).releaseMs,release);advance(a,1250);const c=advance(a,1).change;assert.ok(c);id=c.nextSkillId;
 }
 const state={skillId:10022,recoverSkillId:10012,remainingMs:5000};m.advanceBrowserMinionReplacement(state,5000);assert.equal(state.skillId,10022);assert.equal(state.remainingMs,0);
 m.advanceBrowserMinionReplacement(state,1);assert.equal(state.skillId,10012);assert.equal(state.remainingMs,null);
});
test('raw minion flight uses source8000/15000 travel, moving destinations and independent expiry',()=>{
 for(const id of [10012,10020,100145]){
  const p=profile(id).projectile,f=m.createBrowserMinionFlight(p,42,{x:0,y:0,z:0}),target={x:3000,y:0,z:0};
  assert.equal(m.advanceBrowserMinionFlight(f,0,target),false);assert.equal(m.advanceBrowserMinionFlight(f,66,target),false);
  assert.equal(f.positionRaw.x,Math.trunc(p.velocityRaw*66/1000));const previous=f.positionRaw.x;
  assert.equal(m.advanceBrowserMinionFlight(f,66,{x:5000,y:0,z:0}),false);assert.ok(f.positionRaw.x>previous);
  while(!f.ended)m.advanceBrowserMinionFlight(f,66,target);assert.deepEqual(f.positionRaw,target);
  assert.equal(m.advanceBrowserMinionFlight(f,66,target),false);
  const expired=m.createBrowserMinionFlight(p,42,{x:0,y:0,z:0});assert.equal(m.advanceBrowserMinionFlight(expired,p.moveEndMs+1,{x:100000,y:0,z:0}),false);assert.equal(expired.ended,true);
 }
});
test('all31 configured Game attackers defer authored release and hurt instead of committing an instant hit',()=>{
 for(const key of Object.keys(m.NATIVE_MINION_ATTACK_SLOTS)){
  const f=fixture(key),p=profile(m.configuredMinionAttack(key)),releaseFrame=Math.floor(p.releaseMs/66)+1;f.attack();
  assert.equal(f.g.basicSearchRangeRaw(f.s),p.skillFields.iMaxAttackDistance);
  assert.equal(f.t.hp,10000);assert.equal(f.view().accepted,1);f.g.basicAttack(f.s,f.t);assert.equal(f.view().accepted,1);
  f.tick(releaseFrame-1);assert.equal(f.view().releases,0);assert.equal(f.t.hp,10000);f.tick(1);assert.equal(f.view().releases,1);assert.equal(f.t.hp,10000);
  if(!p.projectile){assert.equal(f.view().pendingHurts,1);f.tick(1);assert.ok(f.t.hp<10000);}else{assert.equal(f.view().projectileBirths,0);f.tick(1);assert.equal(f.view().projectileBirths,1);}
  f.tick(30);assert.equal(f.view().appliedHurts,1);assert.equal(f.t.hp,10000-f.s.attack);assert.equal(f.view().roots.length,0);
 }
});
test('a moving accepted melee victim keeps the existing direct-victim policy through deferred release',()=>{
 const f=fixture();f.attack();f.tick(7);f.t.pos=sourceToSimulation({x:-15,z:-20});f.tick(20);
 assert.equal(f.view().releases,1);assert.equal(f.view().hurtRequests,1);assert.ok(f.t.hp<10000);
});
test('pause freezes root/child/HP state and resumes the ordinary deferred melee packet',()=>{
 const f=fixture();f.attack();f.tick(6);const before=f.view(),hp=f.t.hp;
 f.g.setPaused(true);f.tick(120);assert.deepEqual(f.view(),before);assert.equal(f.t.hp,hp);
 f.g.setPaused(false);f.tick(3);assert.equal(f.view().appliedHurts,1);assert.ok(f.t.hp<hp);
});
test('death before release cancels a root while an accepted projectile survives source death and corpse removal',()=>{
 const early=fixture('166001:1');early.attack();early.tick(2);early.g.killUnit(early.t,early.s);const hp=early.t.hp;early.tick(30);
 assert.equal(early.view().releases,0);assert.equal(early.view().cancelledRoots,1);assert.equal(early.t.hp,hp);
 const late=fixture('166001:1',5);late.attack();late.tick(7);assert.equal(late.view().releases,1);late.g.killUnit(late.t,late.s);const before=late.t.hp;late.tick(40);
 assert.ok(late.t.hp<before);assert.equal(late.view().appliedHurts,1);assert.equal(late.g.units.includes(late.s),false);
});
test('a dead execution victim does not retarget a released projectile to a nearby ally',()=>{
 const f=fixture('166001:1',5);f.attack();f.tick(7);f.g.killUnit(f.s,f.t);
 const ally=f.g.createUnit('hero','blue',{...f.t.pos},{heroId:'angela',hp:10000,maxHp:10000});f.tick(30);
 assert.equal(ally.hp,10000);assert.equal(f.view().impacts,0);assert.equal(f.view().appliedHurts,0);
});
test('active root holds NPC movement; after completion the same ordinary AI can pursue again',()=>{
 const f=fixture();f.attack();f.g.updateBot=Game.prototype.updateBot;f.t.pos=sourceToSimulation({x:-15,z:-20});const start={...f.s.pos};
 f.tick(15);assert.deepEqual(f.s.pos,start);f.tick(1);assert.notDeepEqual(f.s.pos,start);
});
test('Game uses the wizard alternate skill on the next accepted root',()=>{
 const f=fixture('166001:1');
 for(const id of [10012,10022,10023]){f.attack();assert.equal(f.view().roots[0].skillId,id);f.tick(20);assert.equal(f.view().roots.length,0);}
 assert.equal(f.view().appliedHurts,3);
});
test('initial6000-range wizard acquires with its installed7000-range skill and retains the authored recovery',()=>{
 for(const key of ['1660012:1','1660041:1']){
  const f=fixture(key,6.5);assert.equal(f.g.basicSearchRangeRaw(f.s),6000);
  assert.equal(f.g.basicSearchContains(f.s,f.t),false);assert.equal(f.g.nearestBasicEnemy(f.s),undefined);
  f.t.pos=sourceToSimulation({x:-15,z:-20});f.attack();f.tick(20);
  f.t.pos=sourceToSimulation({x:-13.5,z:-20});assert.equal(f.g.basicSearchRangeRaw(f.s),7000);
  assert.equal(f.g.basicSearchContains(f.s,f.t),true);assert.equal(f.g.nearestBasicEnemy(f.s),f.t);
  f.tick(76);assert.equal(f.g.minionReplacements.get(f.s).skillId,10012);
  assert.equal(f.g.minionReplacements.get(f.s).remainingMs,null);assert.equal(f.g.basicSearchRangeRaw(f.s),7000);
  f.attack();assert.equal(f.view().roots[0].skillId,10012);
 }
});
test('world replay fingerprints include active minion attack clocks once that path is used',()=>{
 const s=new m.SimulationSession({scenario:'world',hero:'angela',seed:42,rank:1,spinTarget:'hero'});s.advance(600);
 assert.ok(s.game.renderState().minionAttacks.accepted>0);assert.ok(JSON.parse(s.fingerprint()).minionAttacks);
 assert.equal(m.SimulationSession.fromReplay(s.toReplay()).matched,true);
});
