import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {createHash} from 'node:crypto';
import {compileSimulation} from '../scripts/simulation.mjs';
const {Game,sourceToSimulation,NATIVE_ARTHUR_BASIC,NATIVE_ARTHUR_S1_CHARGED_PROFILE,SimulationSession}=await compileSimulation(
  "export{Game}from'./game';export{sourceToSimulation}from'./native-layout';export{NATIVE_ARTHUR_BASIC}from'./native-arthur-basic-profile';export{NATIVE_ARTHUR_S1_CHARGED_PROFILE}from'./native-arthur-s1-charged-profile';export{SimulationSession}from'../tools/interaction/simulation-session';");
function fixture(charged=false,birthMs=66){
  const g=new Game('arthur'),p=g.player;g.units=[p];p.pos=sourceToSimulation({x:-20,z:-20});p.attack=333;p.nativeElevation=0;
  const t=g.createUnit('minion','red',sourceToSimulation({x:-18.6,z:-20}),{nativeUnitKey:'166000:1',nativeConfigId:166000,hp:2046,maxHp:2046});t.nativeElevation=0;
  for(const key of ['updatePlayer','updateBot','advanceHeroRegeneration','advanceManaRegeneration','deliverArthurPassive','advanceArthurPassiveActions'])g[key]=()=>{};
  g.waveScheduler={update:()=>[],nextBatchSeconds:Infinity};g.jungleCamps.advanceTo=()=>[];
  const frame=ms=>{g.updateNativeLogic(ms);g.updateNativeActors(ms);};
  if(charged){assert.equal(g.castSkill(0),true);g.basicAttack(p,t);frame(66);}
  else{g.basicAttack(p,t);frame(201);if(birthMs)frame(birthMs);}
  return{g,p,t,frame,control:()=>g.renderState().arthurBasic.controls};
}
test('retained ordinary/charged programs both request conditional Forbid/Hit500 after their HP track',async()=>{
  const sha=b=>createHash('sha256').update(b).digest('hex');
  const basicBytes=await readFile('public'+NATIVE_ARTHUR_BASIC.url);assert.equal(sha(basicBytes),NATIVE_ARTHUR_BASIC.sha256);
  const chargedBytes=await readFile('public'+NATIVE_ARTHUR_S1_CHARGED_PROFILE.proofUrl);assert.equal(sha(chargedBytes),NATIVE_ARTHUR_S1_CHARGED_PROFILE.proofSha256);
  const basic=JSON.parse(basicBytes),charged=JSON.parse(chargedBytes),graph=JSON.parse(await readFile('public/reference/native-combat/skill-damage-types.json','utf8'));
  const s1=JSON.parse(await readFile('public/reference/native-combat/arthur-s1-combat.json','utf8'));
  const a=graph.programs.find(p=>p.key===basic.primary.programKey),b=s1.programs.find(p=>p.key===charged.rows.find(r=>r.combineId===166100).programKey);
  assert.equal(a.sourceSha256,basic.primary.programSha256);
  for(const p of [a,b]){
    const hp=p.tracks.find(t=>t.eventClass==='AGE::SkillFuncInstant');
    for(const eventClass of ['AGE::ForbidAbilityDuration','AGE::PlayAnimDuration']){
      const track=p.tracks.find(t=>t.eventClass===eventClass);assert.ok(track.index>hp.index);assert.deepEqual(track.conditions,[{id:0,value:true}]);
      assert.equal(track.events[0].startMs,0);assert.equal(track.events[0].durationMs,NATIVE_ARTHUR_BASIC.primaryDeclaredMs);
    }
  }
  assert.equal(charged.normalA1E1ControlSupplement.sameLiteralFilterAsS1E1,true);
});
test('ordinary hit consumes the birth Action delta once and Actor work cannot age or bypass its restriction',()=>{
  const f=fixture();assert.equal(f.control()[0].currentMs,66);assert.equal(f.control()[0].remainingActionMs,434);assert.equal(f.t.animationName,'Hit');
  const before={...f.t.pos};f.g.moveUniform(f.t,{x:f.t.pos.x+100,y:f.t.pos.y},66);assert.deepEqual(f.t.pos,before);assert.equal(f.g.moveSpeed(f.t),0);
  f.g.advanceActors(.3,300,true);assert.equal(f.control()[0].currentMs,66);assert.equal(f.g.isStunned(f.t),true);
});
test('pause freezes control; exact500 remains and strict crossing drains Leave before Actor commands',()=>{
  const f=fixture();f.g.setPaused(true);f.frame(1000);assert.equal(f.control()[0].currentMs,66);f.g.setPaused(false);
  f.frame(434);assert.equal(f.control()[0].currentMs,500);assert.equal(f.g.isStunned(f.t),true);
  f.g.updateNativeLogic(1);assert.equal(f.control().length,0);assert.equal(f.g.isStunned(f.t),false);assert.equal(f.t.animationName,'');
  f.g.updateNativeActors(1);assert.ok(f.g.moveSpeed(f.t)>0);assert.equal(f.g.renderState().arthurBasic.controlLeaves,1);
});
test('charged target control follows the parent Action, including a rejected rule2 query that stops its old context',()=>{
  const f=fixture(true);assert.equal(f.control()[0].combineId,166100);assert.equal(f.control()[0].currentMs,66);
  const id=f.control()[0].actionId;assert.equal(f.g.arthurChargedPrimary.actionActive(id),true);
  f.g.advanceActors(.2,200,true);assert.equal(f.control()[0].currentMs,66);
  f.frame(434);assert.equal(f.g.arthurChargedPrimary.actionActive(id),false);assert.equal(f.g.renderState().arthurCharged.rejected,2);
  assert.equal(f.control().length,0);assert.equal(f.g.isStunned(f.t),false);assert.equal(f.g.renderState().arthurBasic.controlLeaves,1);
});
test('overlapping ordinary contributions release independently without clearing the newest Hit pose',()=>{
  const f=fixture(),other=f.g.createUnit('hero','blue',{...f.p.pos},{heroId:'arthur',attack:333});
  f.g.basicAttack(other,f.t);f.frame(201);f.frame(66);assert.equal(f.control().length,2);assert.deepEqual(f.control().map(c=>c.currentMs),[333,66]);
  f.frame(167);assert.equal(f.control().length,2);f.frame(1);assert.equal(f.control().length,1);assert.equal(f.t.animationName,'Hit');
  f.t.stun=1;f.t.animationName='Stun';f.t.animationSequence++;f.frame(267);
  assert.equal(f.control().length,0);assert.equal(f.g.isStunned(f.t),true);assert.equal(f.t.animationName,'Stun');
});
test('accepted reactions survive source death and release on target death/generation change with owned-pose cleanup',()=>{
  for(const charged of [false,true]){
    const f=fixture(charged);f.g.killUnit(f.t,f.p);f.p.respawn=999;f.g.arthurChargedRoots=[];f.frame(434);assert.equal(f.control()[0].currentMs,500);f.frame(1);assert.equal(f.control().length,0);
    const dead=fixture(charged);dead.g.applyDamageAmount(dead.p,dead.t,99999);dead.g.advanceActions(0,0,true);assert.equal(dead.control().length,0);assert.equal(dead.t.animationName,'Dead');
    const next=fixture(charged);next.g.jungleActorLives.set(next.t,2);next.t.animationName='Run';next.t.animationSequence++;
    next.g.advanceActions(0,0,true);assert.equal(next.control().length,0);assert.equal(next.t.animationName,'Run');
  }
});
test('a whole-window birth crosses500, applies one packet and releases without waiting for Actor time',()=>{
  const f=fixture(false,0);assert.equal(f.g.renderState().arthurBasic.pendingHurts,1);f.g.updateNativeLogic(1000);assert.equal(f.control().length,0);assert.equal(f.g.renderState().arthurBasic.appliedPrimaryHurts,1);
  assert.equal(f.g.renderState().arthurBasic.controlEnters,1);assert.equal(f.g.renderState().arthurBasic.controlLeaves,1);
});
test('configured hero category excludes the ordinary reaction even if a lane key is also present',()=>{
  const f=fixture();f.g.advanceActions(1,1000,true);f.t.heroId='angela';f.t.kind='hero';f.t.hp=10000;
  f.g.basicAttack(f.p,f.t);f.frame(201);f.frame(66);assert.equal(f.control().length,0);assert.equal(f.g.renderState().arthurBasic.controlEnters,1);
});
test('real-input lab exposes one delayed minion hit and portable replay includes its queued endpoint input',()=>{
  const session=new SimulationSession({scenario:'arthur-basic',hero:'arthur',seed:42,rank:1,spinTarget:'minion'});session.command('attack-once');
  const pending=SimulationSession.fromReplay(JSON.parse(JSON.stringify(session.toReplay())));assert.equal(pending.matched,true);assert.equal(pending.session.report().basic.attackPending,true);
  session.advance(5);assert.equal(session.report().basic.targetHealth,2046);assert.equal(session.report().basic.pendingHurts,1);
  session.advance(1);assert.equal(session.report().basic.targetHealth,1790);assert.equal(session.report().basic.targetControl.remainingActionMs,434);assert.equal(session.report().basic.targetMovementRaw,0);
  assert.equal(SimulationSession.fromReplay(JSON.parse(JSON.stringify(session.toReplay()))).matched,true);
  session.advance(7);assert.equal(session.report().basic.controls.length,0);assert.equal(session.report().basic.targetMovementRaw,4150);assert.equal(session.report().basic.appliedPrimaryHurts,1);
});
