import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {createHash} from 'node:crypto';
import {compileSimulation} from '../scripts/simulation.mjs';
const {Game,sourceToSimulation,NativeHeroAnimator,THREE,ArthurSpinScenario} = await compileSimulation(
  "export{Game}from'./game';export{sourceToSimulation}from'./native-layout';export{NativeHeroAnimator}from'./native-animation';export*as THREE from'three';export{ArthurSpinScenario}from'../tools/interaction/arthur-spin-scenario';");
function fixture(){
  const g=new Game('arthur'),p=g.player;g.units=[p];p.pos=sourceToSimulation({x:-20,z:-20});p.attack=100;p.skillRanks[1]=1;
  const t=g.createUnit('hero','red',sourceToSimulation({x:-19.5,z:-20}),{heroId:'angela',hp:10000,maxHp:10000,armor:0});
  for(const key of ['updatePlayer','updateBot','advanceHeroRegeneration','advanceManaRegeneration','deliverArthurPassive','advanceArthurPassiveActions'])g[key]=()=>{};
  g.waveScheduler={update:()=>[],nextBatchSeconds:Infinity};g.jungleCamps.advanceTo=()=>[];
  return{g,p,t,tick(ms=66){g.updateNativeLogic(ms);g.updateNativeActors(ms);},state:()=>g.renderState().arthurSpin};
}
test('ordinary cast separates root, child, self effect and hurt into four positive Action passes',()=>{
  const f=fixture();assert.equal(f.g.castSkill(1),true);assert.equal(f.g.areas.length,0);assert.equal(f.p.animationName,'');
  f.tick();assert.equal(f.g.areas.length,0);assert.equal(f.state().casts[0].rootMs,30);assert.equal(f.state().casts[0].childMs,0);
  f.tick();assert.equal(f.p.animationName,'Spell2');assert.equal(f.p.basicAnimation.loop,true);assert.equal(f.g.areas[0].nativeSpin.effect.requestedActionMs,0);assert.equal(f.t.hp,10000);
  f.g.updateAreas(0,0);assert.equal(f.state().hurtRequests,0,'registered fresh Action requires positive entry, unlike an already-active duration fixture');
  f.tick();assert.equal(f.g.areas[0].nativeSpin.effect.requestedActionMs,66);assert.equal(f.state().pendingHurts,1);assert.equal(f.t.hp,10000);
  f.tick();assert.equal(f.t.hp,9775);assert.equal(f.state().hurtPackets,1);assert.equal(f.state().pendingHurts,0);
});
test('zero Action calls and Actor/render work cannot synthesize startup; pause preserves each pending stage',()=>{
  const f=fixture();f.g.castSkill(1);
  for(let i=0;i<3;i++){f.g.updateAreas(0,0);f.g.observeRenderDelta(.2);f.g.updateNativeActors(66);}
  assert.equal(f.state().casts[0].childMs,null);f.tick();f.g.setPaused(true);f.tick();assert.equal(f.state().casts[0].childMs,0);
  f.g.setPaused(false);f.tick();f.tick();f.g.setPaused(true);f.tick();assert.equal(f.t.hp,10000);assert.equal(f.state().pendingHurts,1);
  f.g.setPaused(false);f.tick();assert.equal(f.t.hp,9775);
});
test('child animation holds through exact950 and releases on crossing while its independent ring continues',()=>{
  const f=fixture();f.g.castSkill(1);f.tick(30);f.tick(950);
  assert.equal(f.state().casts[0].childMs,950);assert.equal(f.p.animationName,'Spell2');assert.equal(f.g.areas[0].nativeSpin.effect.requestedActionMs,0);
  f.tick(1);assert.equal(f.p.animationName,'');assert.equal(f.p.basicAnimation,undefined);assert.equal(f.g.areas[0].nativeSpin.effect.requestedActionMs,1);
  f.tick(50);assert.equal(f.state().casts.length,0);assert.ok(f.g.areas.some(a=>a.nativeSpin));
});
test('old child animation cleanup cannot overwrite a later skill or basic animation request',()=>{
  const f=fixture();f.g.castSkill(1);f.tick();f.tick();f.p.animationName='Spell1';f.p.animationSequence++;
  f.tick(1000);assert.equal(f.p.animationName,'Spell1');assert.ok(f.g.areas.some(a=>a.nativeSpin));
});
test('a delayed hurt samples current source amounts and cannot hit a replacement target life',()=>{
  const f=fixture();f.g.castSkill(1);for(let i=0;i<3;i++)f.tick();f.p.attack=260;f.p.skillRanks[1]=3;f.tick();assert.equal(f.t.hp,9611);
  const q=fixture();q.g.castSkill(1);for(let i=0;i<3;i++)q.tick();q.g.killUnit(q.p,q.t);q.t.respawn=0;q.tick();
  assert.equal(q.t.dead,false);assert.equal(q.t.hp,q.t.maxHp);assert.equal(q.state().hurtPackets,0);assert.equal(q.state().ownerLoss,1);
});
test('accepted hurt stays bound to the queried target after it leaves the ring; S2 adds no movement lock',()=>{
  const f=fixture();f.g.castSkill(1);for(let i=0;i<3;i++)f.tick();
  f.t.pos=sourceToSimulation({x:20,z:20});assert.equal(f.p.forbidMove,0);assert.equal(f.state().casts[0].abortForbidden,true);
  f.tick();assert.equal(f.t.hp,9775);assert.equal(f.g.castSkill(0),true,'abort-mask contribution is not a general skill-cast forbid');
});
test('released hurt retains source credit through death; a new source life invalidates pending work',()=>{
  const f=fixture();f.g.castSkill(1);for(let i=0;i<3;i++)f.tick();f.p.dead=true;f.p.respawn=999;f.tick();assert.equal(f.t.hp,9775);assert.equal(f.g.areas.length,0);
  const q=fixture();q.g.castSkill(1);q.tick();q.g.killUnit(q.t,q.p);q.p.respawn=0;q.tick();q.tick();assert.equal(q.g.areas.length,0);assert.equal(q.state().casts.length,0);
});
test('same-target pending166200 rule3 replacement follows the last accepted caster request',()=>{
  const f=fixture();const other=f.g.createUnit('hero','blue',{...f.p.pos},{heroId:'arthur',attack:200,skillRanks:[1,1,0]});
  f.g.castSkill(1);f.g.castSkillFor(other,1,other.pos);for(let i=0;i<3;i++)f.tick();assert.equal(f.state().hurtRequests,2);assert.equal(f.state().pendingHurts,1);
  f.tick();assert.equal(f.t.hp,9695);assert.equal(f.state().hurtPackets,1);
});
test('source program omissions, nominal windows and both non-immediate combine rows support the selected pipeline',async()=>{
  const proof=JSON.parse(await readFile('public/reference/native-combat/arthur-s2-combat.json'));
  const lifecycle=await readFile('public/reference/native-combat/arthur-s2-lifecycle.json');
  assert.equal(createHash('sha256').update(lifecycle).digest('hex'),'a2c008fe90fa4baf30bd5da0c53dc3287bca28185f12e29890ea4e45ef9c46cf');
  const root=proof.programs.find(p=>p.key==='d6c50950a43e303e');assert.equal(root.declaredDurationMs,30);
  const spawn=root.tracks.find(t=>t.eventClass==='AGE::SpawnBulletTick').events[0];assert.equal(spawn.startMs,0);assert.ok(!spawn.properties.some(p=>p.name==='bAgeImmeExcute'));
  for(const id of [166250,166200]){const row=proof.table79.rows.find(r=>r.id===id).row;assert.equal(row.bAgeImmeExcute,0);assert.equal(row.bOverlayRule,3);assert.equal(row.iOverlayMax,1);}
});
test('browser animator holds an authored looping request and returns to ordinary movement after explicit release',()=>{
  const root=new THREE.Group(),clips=['Idle','Run','Spell2'].map(name=>({name,duration:1,times:[0,1],tracks:[]}));
  root.userData.nativeAnimationRootPathId=root.userData.nativePathId='prepared-root';
  const animator=new NativeHeroAnimator(root,{clips});
  const state={animationSequence:1,animationName:'Spell2',heroId:'arthur',stun:0,channel:0,basicAnimation:{skillId:16620,clipName:'Spell2',clipSha256:'prepared-duration-only',legacy:false,clipStartSeconds:0,clipEndSeconds:1,clipLengthSeconds:1,speed:1,loop:true}};
  animator.update(.5,state,true);animator.update(.7,state,true);const spell=animator.mixer.existingAction(animator.clips.get('Spell2'));
  assert.equal(spell.loop,THREE.LoopRepeat);assert.equal(spell.isRunning(),true);assert.ok(Math.abs(spell.time-.2)<1e-12);
  animator.update(.1,{...state,animationSequence:2,animationName:'',basicAnimation:undefined},true);
  assert.equal(spell.isRunning(),false);assert.equal(animator.mixer.existingAction(animator.clips.get('Run')).isRunning(),true);animator.dispose();
});
test('real-cast lab ranks1/3/6 expose matching first packet amounts and separated clocks',()=>{
  for(const[rank,amount]of[[1,225],[3,261],[6,315]]){
    const scene=new ArthurSpinScenario(rank);assert.equal(scene.command('cast-spin'),'Whirling Strike accepted');
    for(let i=0;i<4;i++){scene.prepareInput();scene.game.updateNativeLogic(66);scene.game.updateNativeActors(66);}
    assert.equal(scene.report().targetHealth,10000-amount);assert.equal(scene.report().hurtPackets,1);
    scene.command('move-spin-caster');for(let i=0;i<16;i++){scene.prepareInput();scene.game.updateNativeLogic(66);scene.game.updateNativeActors(66);}
    assert.equal(scene.report().targetHealth,10000-amount);assert.equal(scene.report().animation,'');assert.equal(scene.report().effects.length,1);
  }
});
test('lab cast/move/return sequence replays full world and source Action reports',async()=>{
  const {withSeed}=await import('../scripts/simulation.mjs');
  const run=()=>withSeed(42,()=>{const scene=new ArthurSpinScenario(3);scene.command('cast-spin');
    for(let i=0;i<40;i++){if(i===5||i===20)scene.command('move-spin-caster');scene.prepareInput();scene.game.updateNativeLogic(66);scene.game.updateNativeActors(66);}
    return{scene:scene.game.sceneState(),hud:scene.game.snapshot(),spin:scene.report()};});assert.deepEqual(run(),run());
});
