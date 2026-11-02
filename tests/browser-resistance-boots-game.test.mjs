import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
import {compileSimulation} from '../scripts/simulation.mjs';
import {BROWSER_RESISTANCE_BOOTS_PROFILE as P,BROWSER_RESISTED_CONTROL_DURATIONS as durations} from '../src/browser-resistance-boots-profile.ts';
const api=await compileSimulation("export{BrowserResistanceBoots}from'./browser-resistance-boots';export{BrowserArthurKnockup}from'./browser-arthur-knockup';export{nativeControlDurationPrepared}from'./native-control-duration';export*from'./native-arthur-knockup-resisted-physical';export*from'./native-arthur-knockup-composed';export{SimulationSession}from'../tools/interaction/simulation-session';export{SimulationTimeline}from'../tools/interaction/simulation-runner';");
const {BrowserResistanceBoots,SimulationSession,SimulationTimeline,nativeControlDurationPrepared}=api;
const read=p=>readFileSync(new URL('../'+p,import.meta.url)),sha=b=>createHash('sha256').update(b).digest('hex');
const config=(hero='angela')=>({scenario:'hero-duel',hero,duelTarget:'hero',seed:1,rank:1,spinTarget:'hero'});
const admission={effectiveProperty28Zero:true,ordinarySourceSetupAndNoOtherDurationModifiers:true};
function fixture(hero='angela'){
 const s=new SimulationSession(config(hero)),g=s.game,p=s.duel.player,t=s.duel.target;p.gold=t.gold=30000;
 return{s,g,p,t};
}
function tick(g,ms=66){assert.equal(g.updateNativeLogic(ms),true);assert.equal(g.updateNativeActors(ms),true);}
function action(g,ms){while(ms>1000){g.updateProjectiles(1,1000);ms-=1000;}g.updateProjectiles(ms/1000,ms);}
function equip(f,unit=f.t){assert.equal(f.g.buyItem('1422',unit.id),true);tick(f.g,1);assert.equal(f.g.equipmentResistanceState(unit.id).controlReduction17,2500);}
const physicalAdmission={actualSourceAcceptedNativeRescaledPickFly:true,ordinaryValidNonimmuneControllerAndPhysicalOwner:true,noOtherMotionsOrUntrackedController1Contributions:true,originalGroundedEntryFlatCommonFrameAndUnitFactor:true,actualF9FalseEdFalseEcFalseAndNoSpecialHeightMode:true,noParameterFrameGravityVelocityHangOverrides:true,noCallbacksOrWorldCommitMutation:true};
test('Resistance compact profile preserves native stat, conditional program and duration receipts',()=>{
 for(const kind of ['stat','program','duration'])assert.equal(sha(read('public'+P[kind+'ProofUrl'])),P[kind+'ProofSha256']);
 assert.deepEqual([P.itemId,P.combineId,P.amount,P.cap],[1422,914221,2500,6000]);
 const p=JSON.parse(read('public'+P.programProofUrl));assert.deepEqual(p.filterFixtures.map(f=>f.result??f.selectedStagesResult),[false,false,false,true]);
 assert.deepEqual(p.selectedRowFields,{bAgeImmeExcute:0,bAgeImmeStop:0,bOverlayRule:4,iOverlayMax:1,iDuration:-1});
 for(const name of ['resistance-stat','resistance-program']){
  const p=JSON.parse(read('public/reference/native-equipment/'+name+'.json'));
  for(const dep of [...(p.dependencies??[]),...(p.harnessInputs??[])])if(dep.path||dep.url)assert.equal(sha(read(dep.path??('public'+dep.url))),dep.sha256);
 }
 assert.equal(sha(read('public/reference/native-combat/knockup-resisted-physical.json')),api.NATIVE_ARTHUR_KNOCKUP_RESISTED_PHYSICAL_SOURCE.proofSha256);
});
test('neutral-rating duration specialization matches native gates, rounding, zero and signed32 boundaries',()=>{
 const p=JSON.parse(read('public'+P.durationProofUrl));let checked=0;
 for(const f of p.fixtures){
  if(f.input.property28Tenacity!==0)continue;
  const row=p.sourceRows.find(r=>r.combineId===f.input.combineId),over=f.input.rowByteOverrides;
  const input={durationMs:f.input.durationMs,controlReduction17:f.input.property17CtrlReduce,effectType:over['0x74']??row.bEffectType,clearRule:over['0x54']??row.bClearRule,effectSubType:over['0x75']??row.bEffectSubType};
  assert.equal(nativeControlDurationPrepared(input,admission),f.resultDurationMs);checked++;
 }
 assert.ok(checked>=45);assert.throws(()=>nativeControlDurationPrepared({durationMs:1000,controlReduction17:2500,effectType:2,clearRule:0,effectSubType:0},{...admission,effectiveProperty28Zero:false}),/neutral/);
});
test('deferred boot entry and Leave preserve one active worker through duplicate purchase/removal/promotion',()=>{
 const m=new BrowserResistanceBoots(true);m.add('one',0);assert.equal(m.controlReduction17(),0);m.advanceActions(0);assert.equal(m.controlReduction17(),0);
 m.advanceActions(1);assert.equal(m.controlReduction17(),2500);const before=m.inspect().effects[0];m.add('second',0xffffffff);assert.deepEqual(m.inspect().effects,[before]);m.remove('second');assert.deepEqual(m.inspect().effects,[before]);
 m.add('third',0);m.remove('one');assert.equal(m.controlReduction17(),2500,'old contribution survives until Leave');m.flushStops();assert.equal(m.controlReduction17(),0);m.advanceActions(1);assert.equal(m.controlReduction17(),2500);m.remove('third');assert.equal(m.empty(),false);m.flushStops();assert.equal(m.empty(),true);assert.equal(m.controlReduction17(),0);
 assert.throws(()=>new BrowserResistanceBoots(false),/admission/);assert.throws(()=>m.add('bad',-1),/sequence/);
});
test('Game activates only on Action and retains pending removal until the shared stop drain',()=>{
 const f=fixture();f.g.buyItem('1422',f.t.id);assert.equal(f.g.equipmentResistanceState(f.t.id).controlReduction17,0);
 f.g.advanceActors(.001,1,true);assert.equal(f.g.equipmentResistanceState(f.t.id).controlReduction17,0);tick(f.g,1);assert.equal(f.g.equipmentResistanceState(f.t.id).controlReduction17,2500);
 f.g.buyItem('1422',f.t.id);tick(f.g,1);assert.equal(f.g.equipmentResistanceState(f.t.id).controlReduction17,2500);f.g.sellItem(1,f.t.id);assert.equal(f.g.equipmentResistanceState(f.t.id).controlReduction17,2500);
 f.g.sellItem(0,f.t.id);assert.equal(f.g.equipmentResistanceState(f.t.id).controlReduction17,2500);tick(f.g,1);assert.equal(f.g.equipmentResistanceState(f.t.id),undefined);assert.equal(f.g.equipmentResistanceBoots.size,0);
});
test('every selected control duration uses the recipient stat while slow magnitude44 stays independent',()=>{
 const f=fixture();equip(f);
 for(const [id,ms]of Object.entries(durations)){assert.equal(f.g.controlDurationMs(f.t,Number(id),ms),Math.trunc(ms*.75));assert.equal(f.g.controlDurationMs(f.p,Number(id),ms),ms);}
 assert.equal(f.g.controlDurationMs(f.t,169300,1),1);assert.equal(f.g.controlDurationMs(f.t,169320,2000),2000);assert.throws(()=>f.g.controlDurationMs(f.t,142291,999),/mismatch/);
 f.g.enterAngelaS2Slow(f.p,f.t,1);let e=f.g.angelaS2Slows.get(f.t).model.inspect().effects[0];assert.equal(e.durationMs,1125);assert.equal(e.savedApplied114,3000);assert.equal(e.snapshot.resistance44,0);
 f.g.enterAfterglowSlow(f.p,f.t,169290,1);e=f.g.afterglowSlows.get(f.t).model.inspect().effects[0];assert.equal(e.durationMs,1500);assert.equal(e.savedApplied114,1250);
});
test('Angela control uses750ms inclusive endpoint and gear changes leave its sampled duration intact',()=>{
 const f=fixture();equip(f);f.g.enterCinderControl(f.p,f.t,0);const model=f.g.cinderControls.get(f.t);assert.equal(model.inspect().effects[0].durationMs,750);
 f.g.sellItem(0,f.t.id);action(f.g,750);assert.equal(model.blocksAbilities(),true);assert.equal(model.remainingActionMs(),0);action(f.g,1);assert.equal(model.blocksAbilities(),false);
 f.g.enterCinderControl(f.p,f.t,1);assert.equal(f.g.cinderControls.get(f.t).inspect().effects[0].durationMs,undefined,'later unresisted control keeps legacy shape');
});
test('already-active unresisted controls are not shortened by a later purchase',()=>{
 const f=fixture();f.g.enterCinderControl(f.p,f.t,1);equip(f);const effects=f.g.cinderControls.get(f.t).inspect().effects;assert.equal(effects[0].durationMs,undefined);
 action(f.g,749);assert.equal(f.g.cinderControls.get(f.t).blocksAbilities(),true);action(f.g,250);assert.equal(f.g.cinderControls.get(f.t)?.blocksAbilities()??false,false);
});
test('Arthur silence samples937ms, retaining equality before strict expiry',()=>{
 const f=fixture('arthur');equip(f);f.g.arthurPendingRootCommands.push({source:f.p.id,target:f.t.id,combineId:166190,route:'direct'});action(f.g,1);
 assert.equal(f.g.arthurSilence.inspect()[0].effectiveDurationMs,937);assert.equal(f.g.isSkillSilenced(f.t),true);action(f.g,936);assert.equal(f.g.isSkillSilenced(f.t),true);action(f.g,1);assert.equal(f.g.isSkillSilenced(f.t),false);
});
test('Hou Yi ultimate stuns and slow use each selected row duration, preserving independent damage/camera',()=>{
 for(const id of [169310,169390,169391,169392,169393,169394,169395,169396]){
  const f=fixture('hou-yi');equip(f);const effective=Math.trunc(durations[id]*.75);
  f.g.houYiUltimate.requestReceiver({sourceId:f.p.id,targetId:f.t.id,combineId:id,currentFrameDeltaMs:1},f.g.houYiUltimateHost(1));
  if(id>=169390){assert.equal(f.g.isStunned(f.t),true);action(f.g,effective-1);assert.equal(f.g.isStunned(f.t),true);action(f.g,1);assert.equal(f.g.isStunned(f.t),false);}
  else{action(f.g,1);assert.ok(f.g.houYiUltimateSlows.get(f.t)?.instances.size);action(f.g,effective-1);assert.ok(f.g.houYiUltimateSlows.get(f.t)?.instances.size);action(f.g,1);assert.equal(f.g.houYiUltimateSlows.get(f.t)?.instances.size??0,0);}
 }
});
test('resisted knockup curves and real Leave/fallback match the grounded native physical samples',()=>{
 const p=JSON.parse(read('public/reference/native-combat/knockup-resisted-physical.json'));let checked=0;
 for(const f of p.physicalFixtures){
  if(!f.validController||f.initialYRaw!==0)continue;
  const enter=api.nativeArthurKnockupComposedEnterPrepared(api.createNativeArthurKnockupComposedState(),{targetHandleValid:true,physicalReady:true,existingMotionCount:0,currentPoint:{x:123,y:f.initialYRaw,z:456},actualGroundYRaw:0,actualPickFlyDurationMs:f.flyTimeMs},physicalAdmission);
  assert.equal(enter.status,'installed');let state=enter.state,point={x:123,y:f.initialYRaw,z:456},index=0;
  for(const delta of f.actorDeltas){const step=api.nativeArthurKnockupComposedActorPrepared(state,delta,point,0,physicalAdmission);assert.equal(step.status,'ok');state=step.state;point=step.positionRequest??point;const expected=f.samples[++index];assert.equal(point.y,expected.physicalY);assert.equal(state.curve.curveHeightRaw,expected.curveHeightRaw);assert.equal(state.curve.appliedHeightAccumulatorRaw,expected.appliedHeightAccumulator80);checked++;}
  const before=point.y;state=api.nativeArthurKnockupComposedLeavePrepared(state,{actualSourceEventLeaveDelivered:true,noCallbackMutation:true}).state;assert.equal(point.y,before);
  for(const expected of f.samples.filter(s=>s.stage.startsWith('actor-after-leave'))){const step=api.nativeArthurKnockupComposedActorPrepared(state,66,point,0,physicalAdmission);state=step.state;point=step.positionRequest??point;assert.equal(point.y,expected.physicalY);assert.equal(state.floatingF3,expected.floatingF3);}
 }
 assert.equal(checked,24);
});
test('real Game knockup installs the scaled300ms curve and cleans up without extra unsupported motion',()=>{
 const f=fixture('arthur');equip(f);f.g.arthurPendingRootCommands.push({source:f.p.id,target:f.t.id,combineId:166390,route:'ultimate-direct'});action(f.g,0);action(f.g,66);
 const motion=f.g.arthurKnockupMotions.get(f.t);assert.ok(motion?.state.installed);assert.equal(motion.state.pickFlyDurationMs,300);f.g.advanceArthurKnockupPhysical(f.t,66);assert.equal(Math.round(f.t.nativeElevation*1000),347);
 for(let i=0;i<10;i++){action(f.g,66);f.g.advanceArthurKnockupPhysical(f.t,66);}assert.equal(f.t.nativeElevation,0);assert.equal(f.g.isStunned(f.t),false);assert.equal(f.g.arthurUltimateDiagnostics.unsupportedFlightSteps,0);
});
test('jungle slow206001 captures1500ms and restores its full saved magnitude at expiry',()=>{
 const f=fixture();equip(f);f.g.acceptJungleProjectileSlow(f.g.jungleLifeId(f.p),f.g.jungleLifeId(f.t));const slow=f.g.jungleProjectileSlows.get(f.g.jungleLifeId(f.t));assert.equal(slow.durationMs,1500);f.g.advanceJungleActions(1000);f.g.advanceJungleActions(500);assert.ok(f.g.jungleProjectileSlows.has(f.g.jungleLifeId(f.t)));f.g.advanceJungleActions(1);assert.equal(f.g.jungleProjectileSlows.has(f.g.jungleLifeId(f.t)),false);
});
test('real S2 cast, duplicate transactions and sampled control state replay and rewind',async()=>{
 const s=new SimulationSession(config());s.command('duel-fund-equipment');s.command('duel-buy-equipment',{itemId:'1422',owner:'opponent'});s.advance(1);s.command('duel-s2');
 let found=false;for(let i=0;i<40&&!found;i++){s.advance(1);found=!!s.game.cinderControls.get(s.duel.target)?.blocksAbilities();}assert.equal(found,true);assert.equal(s.game.cinderControls.get(s.duel.target).inspect().effects[0].durationMs,750);
 s.command('duel-buy-equipment',{itemId:'1422',owner:'opponent'});s.command('duel-sell-equipment',{itemId:'1422',owner:'opponent'});const replay=s.toReplay();assert.equal(SimulationSession.fromReplay(replay).matched,true);
 const timeline=new SimulationTimeline(s),opts={signal:new AbortController().signal,now:()=>0,yieldControl:async()=>{}};await timeline.seek(0,opts);assert.equal(timeline.session.game.equipmentResistanceState(s.duel.target.id).controlReduction17,0);await timeline.seek(replay.frames,opts);assert.deepEqual(timeline.session.toReplay(),replay);
});
test('pause freezes deferred entry and established browser death/revive inventory policy retains resistance',()=>{
 const f=fixture();f.g.paused=true;f.g.buyItem('1422',f.t.id);assert.equal(f.g.updateNativeLogic(66),false);assert.equal(f.g.equipmentResistanceState(f.t.id).controlReduction17,0);
 f.g.paused=false;tick(f.g);f.t.dead=true;f.t.respawn=100;tick(f.g);assert.equal(f.g.equipmentResistanceState(f.t.id).controlReduction17,2500);f.t.dead=false;assert.equal(f.g.controlDurationMs(f.t,142291,1000),750);
});

test('parameterized physical primitive matches all28 native curve samples including an elevated initial recipient',()=>{
 const p=JSON.parse(read('public/reference/native-combat/knockup-resisted-physical.json'));let checked=0;
 const admitted={actualRescaledPickFlyEventDurationFromNativeSetDuration:true,actualSingleGenerationValidOrdinaryCurveContext:true,actualActorPhysicalUpdateDeltaAndUnitMotionFactor:true,floatingF3TrueF9FalseEdFalseEcFalseAndNoSpecialHeightMode:true,noHangOverrideParentGroundTransformOrOtherMotionContributions:true,directInitializedCommonFramePointAndActualGroundBasePlusOffset:true,positionCommitAndNotificationHaveNoMutation:true,originalMode0Distance0GravityMinus45WithoutOverrides:true};
 for(const f of p.physicalFixtures){let state={motionMs:0,curveHeightRaw:0,appliedHeightAccumulatorRaw:0},point={x:123,y:f.initialYRaw,z:456},i=0;for(const delta of f.actorDeltas){const r=api.nativeArthurKnockupResistedPhysicalPhasePrepared(state,{actualActorDeltaMs:delta,actualPickFlyDurationMs:f.flyTimeMs,currentPoint:point,actualGroundYRaw:0},admitted);state=r.state;point=r.positionRequest;const expected=f.samples[++i];assert.equal(point.y,expected.physicalY);assert.equal(state.curveHeightRaw,expected.curveHeightRaw);assert.equal(state.appliedHeightAccumulatorRaw,expected.appliedHeightAccumulator80);checked++;}}assert.equal(checked,28);
});

test('knockup track intervals and strict Tick start match native rescale fixtures at25% and60%',()=>{
 const proof=JSON.parse(read('public/reference/native-combat/knockup-resisted-physical.json'));
 for(const [duration,fly,tickStart]of [[375,300,5],[200,160,2]]){
  const native=proof.rescaleFixtures.find(f=>f.oldActionMs===500&&f.newActionMs===duration);assert.deepEqual(native.eventLengthsAfter,[duration,duration,fly]);
  const m=new api.BrowserArthurKnockup(),frame={resolveTarget:()=>({alive:true,forbidCallbacksAdmitted:true,pickFly:'prepared-ordinary-motion'})};m.request(1,2,true,duration);
  const first=m.advanceActions(tickStart,frame);assert.equal(first.some(e=>e.kind==='behaviour-request'),false);assert.equal(first.find(e=>e.kind==='flight-request').effectiveDurationMs,fly);assert.equal(first.find(e=>e.kind==='control-request').effectiveDurationMs,duration);
  assert.equal(m.advanceActions(1,frame).some(e=>e.kind==='behaviour-request'),true);
 }
});
