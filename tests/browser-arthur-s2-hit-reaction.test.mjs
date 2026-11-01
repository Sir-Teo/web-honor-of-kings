import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {createHash} from 'node:crypto';
import {compileSimulation,withSeed} from '../scripts/simulation.mjs';
const {Game,sourceToSimulation,BrowserArthurSpinControl,arthurSpinControlEligible,ARTHUR_SPIN_CONTROL_SOURCE,ArthurSpinScenario}=await compileSimulation(
  "export{Game}from'./game';export{sourceToSimulation}from'./native-layout';export*from'./browser-arthur-spin-control';export{ArthurSpinScenario}from'../tools/interaction/arthur-spin-scenario';");
function fixture(kind='minion',options={}){
  const g=new Game('arthur'),p=g.player;g.units=[p];p.pos=sourceToSimulation({x:-20,z:-20});p.attack=100;p.skillRanks[1]=1;
  const t=g.createUnit(kind,kind==='monster'?'neutral':'red',sourceToSimulation({x:-19.5,z:-20}),{hp:10000,maxHp:10000,armor:0,
    ...(kind==='minion'?{nativeUnitKey:'166000:1'}:kind==='hero'?{heroId:'angela'}:{nativeJungleKey:'266008:1'}),...options});
  for(const key of ['updatePlayer','updateBot','advanceHeroRegeneration','advanceManaRegeneration','deliverArthurPassive','advanceArthurPassiveActions'])g[key]=()=>{};
  g.waveScheduler={update:()=>[],nextBatchSeconds:Infinity};g.jungleCamps.advanceTo=()=>[];
  return{g,p,t,tick(ms=66){g.updateNativeLogic(ms);g.updateNativeActors(ms);},state:()=>g.renderState().arthurSpin};
}
function castToHit(f){assert.equal(f.g.castSkill(1),true);for(let i=0;i<4;i++)f.tick();}
test('S2E1 source join authenticates the exact typed filter and conditional tracks without another native-capture claim',async()=>{
  const bytes=await readFile('public'+ARTHUR_SPIN_CONTROL_SOURCE.url),proof=JSON.parse(bytes),sha=b=>createHash('sha256').update(b).digest('hex');
  assert.equal(sha(bytes),ARTHUR_SPIN_CONTROL_SOURCE.sha256);assert.equal(sha(await readFile(proof.generator.path)),proof.generator.sha256);
  for(const input of proof.inputs)assert.equal(sha(await readFile('public'+input.url)),input.sha256);
  const fields=t=>t.events.map(e=>e.properties.map(p=>[p.name,p.value,p.nativeType,p.nativeFieldOffset]));
  assert.deepEqual(fields(proof.filterJoin.actualS2Track),fields(proof.filterJoin.equivalentS1Track));
  for(const fixture of proof.categoryFixtures)assert.equal(arthurSpinControlEligible(fixture.category),fixture.result);
  for(const track of proof.conditionalTracks)assert.deepEqual(track.conditions,[{id:0,value:true}]);
  assert.equal(proof.combine.immediateExecute,false);assert.equal(proof.combine.immediateStop,false);assert.equal(proof.program.declaredDurationMs,500);
});
test('nominal control requires positive entry, retains exact500 and leaves once after strict crossing and stop drain',()=>{
  const control=new BrowserArthurSpinControl('unit@1',0);assert.equal(control.blocksAbilities(),false);control.advance(66);control.advance(434);
  assert.equal(control.blocksAbilities(),true);assert.equal(control.inspect().currentMs,500);control.advance(1);
  assert.equal(control.blocksAbilities(),true);assert.equal(control.inspect().stopRequested,true);assert.equal(control.flushStops(),true);
  assert.equal(control.blocksAbilities(),false);assert.equal(control.flushStops(),false);
  const large=new BrowserArthurSpinControl('unit@1',1000);assert.equal(large.blocksAbilities(),true);large.flushStops();assert.equal(large.blocksAbilities(),false);
  assert.throws(()=>new BrowserArthurSpinControl('unit@1',-1),RangeError);
});
test('configured minion gets the delayed Hit request and movement/basic restrictions; Actor work does not age it',()=>{
  const f=fixture();castToHit(f);const control=f.state().controls[0];
  assert.equal(f.t.hp,1873,'source2046HP and180 armor receive the unchanged225 physical baseline');
  assert.equal(control.currentMs,66);assert.equal(control.remainingActionMs,434);assert.equal(f.t.animationName,'Hit');assert.equal(f.g.isStunned(f.t),true);
  const before={...f.t.pos},hp=f.p.hp;f.g.moveUniform(f.t,sourceToSimulation({x:-15,z:-20}),66);f.g.basicAttack(f.t,f.p);
  assert.deepEqual(f.t.pos,before);assert.equal(f.p.hp,hp);assert.equal(f.g.moveSpeed(f.t),0);
  f.g.advanceActors(.2,200,true);assert.equal(f.state().controls[0].currentMs,66);assert.equal(f.state().controlEnters,1);assert.equal(f.state().clearMoveRequests,1);assert.equal(f.state().stopSkillRequests,1);
});
test('pause and exact500 preserve restrictions; strict crossing releases before the next Actor command',()=>{
  const f=fixture();castToHit(f);f.g.setPaused(true);f.tick(1000);assert.equal(f.state().controls[0].currentMs,66);
  f.g.setPaused(false);f.tick(434);assert.equal(f.state().controls[0].currentMs,500);assert.equal(f.g.isStunned(f.t),true);
  f.tick(1);assert.equal(f.state().controls.length,0);assert.equal(f.state().controlLeaves,1);assert.equal(f.g.isStunned(f.t),false);assert.equal(f.t.animationName,'');
  const before={...f.t.pos};f.g.moveUniform(f.t,sourceToSimulation({x:-15,z:-20}),66);assert.notDeepEqual(f.t.pos,before);
});
test('heroes and configured advanced jungle monsters still take damage without the conditional reaction',()=>{
  for(const kind of ['hero','monster']){const f=fixture(kind);f.g.castSkill(1);for(let i=0;i<3;i++)f.tick();const hp=f.t.hp;f.tick();
    assert.ok(f.t.hp<hp);assert.equal(f.state().controlEnters,0);assert.equal(f.state().controls.length,0);assert.equal(f.g.isStunned(f.t),false);}
});
test('existing Game immunity gate suppresses the reaction independently of the hurt packet',()=>{
  const f=fixture('minion',{immune:10});castToHit(f);assert.equal(f.t.hp,1873);assert.equal(f.state().controlEnters,0);assert.equal(f.state().hurtPackets,1);
});
test('cross-caster replacement queues old Leave at request, then starts the incoming reaction on its delayed hurt',()=>{
  const f=fixture();castToHit(f);const other=f.g.createUnit('hero','blue',{...f.p.pos},{heroId:'arthur',attack:200,skillRanks:[1,1,0]});
  f.g.castSkillFor(other,1,other.pos);for(let i=0;i<3;i++)f.tick();assert.equal(f.state().controls.length,0);assert.equal(f.state().pendingHurts,1);assert.equal(f.state().controlLeaves,1);
  f.tick();assert.equal(f.state().controls[0].currentMs,66);assert.equal(f.state().controlEnters,2);assert.equal(f.t.animationName,'Hit');
});
test('owned Leave preserves other restrictions and a later animation sequence',()=>{
  const f=fixture();castToHit(f);f.t.stun=1;f.t.animationName='Stun';f.t.animationSequence++;f.tick(435);
  assert.equal(f.state().controls.length,0);assert.equal(f.g.isStunned(f.t),true);assert.equal(f.t.animationName,'Stun');assert.ok(f.t.stun>0);
});
test('the browser stop-current-skill request leaves an already released projectile independent',()=>{
  const f=fixture();f.g.fireProjectile(f.t,f.p.pos,25,{pos:{x:0,y:0},velocity:{x:0,y:0},life:10});const shot=f.g.projectiles[0];
  castToHit(f);assert.equal(f.t.animationName,'Hit');assert.equal(f.state().stopSkillRequests,1);assert.ok(f.g.projectiles.includes(shot));
});
test('lethal hurt enters the authored earlier tracks then releases on target loss without clearing Dead animation',()=>{
  const f=fixture();f.g.castSkill(1);for(let i=0;i<3;i++)f.tick();f.t.hp=1;f.tick();
  assert.equal(f.t.dead,true);assert.equal(f.state().controlEnters,1);assert.equal(f.state().controlLeaves,1);assert.equal(f.state().controls.length,0);assert.equal(f.t.animationName,'Dead');
});
test('source death retains an accepted target reaction; target generation changes release it',()=>{
  const f=fixture();castToHit(f);f.g.killUnit(f.t,f.p);f.p.respawn=999;f.tick(434);assert.equal(f.state().controls[0].currentMs,500);f.tick(1);assert.equal(f.state().controls.length,0);
  const q=fixture();castToHit(q);q.g.jungleActorLives.set(q.t,2);q.t.animationName='Run';q.t.animationSequence++;q.g.advanceActions(0,0,true);
  assert.equal(q.state().controls.length,0);assert.equal(q.t.animationName,'Run');
});
test('lane-target lab exposes the reaction and deterministic caster-move replay with source target stats',()=>{
  const run=()=>withSeed(42,()=>{const scene=new ArthurSpinScenario(1,'minion');scene.command('cast-spin');
    for(let i=0;i<4;i++){scene.prepareInput();scene.game.updateNativeLogic(66);scene.game.updateNativeActors(66);}
    assert.equal(scene.report().targetHealth,1873);assert.equal(scene.report().targetControl.remainingActionMs,434);assert.equal(scene.report().targetAnimation,'Hit');
    scene.command('move-spin-caster');for(let i=0;i<16;i++){scene.prepareInput();scene.game.updateNativeLogic(66);scene.game.updateNativeActors(66);}
    assert.equal(scene.report().targetControl,undefined);assert.equal(scene.report().targetHealth,1873);
    return{scene:scene.game.sceneState(),report:scene.report()};});assert.deepEqual(run(),run());
});
