import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {createHash} from 'node:crypto';
import {compileSimulation} from '../scripts/simulation.mjs';
const {Game,sourceToSimulation,BrowserArthurSilence,NATIVE_ARTHUR_SILENCE_DELAYED_STOP_SOURCE}=await compileSimulation("export{Game}from'./game';export{sourceToSimulation}from'./native-layout';export{BrowserArthurSilence}from'./browser-arthur-silence';export{NATIVE_ARTHUR_SILENCE_DELAYED_STOP_SOURCE}from'./native-arthur-silence-delayed-stop';");
const point=(x,z=0)=>sourceToSimulation({x:-20+x/1000,z:-20+z/1000});
function fixture(hero='angela'){
 const g=new Game(hero),p=g.player;g.units=[p];p.pos=point(0);p.nativeElevation=0;p.hp=p.maxHp=p.mana=p.maxMana=10000;p.power=0;p.attack=333;p.armor=0;p.skillRanks=[1,1,1];g.preparedHeroAttackSpeedRaw=()=>0;
 g.waveScheduler={update:()=>[],nextBatchSeconds:Infinity};g.jungleCamps.advanceTo=()=>[];g.updatePlayer=g.updateBot=g.advanceHeroRegeneration=g.advanceManaRegeneration=g.deliverArthurPassive=g.advanceArthurPassiveActions=()=>{};
 const victim=g.createUnit('hero','red',point(6000),{heroId:'hou-yi',hp:50000,maxHp:50000,armor:0,magicArmor:0});
 const incoming=g.createUnit('hero','red',point(3000),{heroId:'arthur',hp:50000,maxHp:50000,attack:333,mana:10000,maxMana:10000,skillRanks:[1,1,1]});
 return{g,p,victim,incoming,action:ms=>g.advanceActions(ms/1000,ms,false),view:()=>g.renderState().angelaR};
}
const request=(f,delta=66,source=f.incoming)=>{f.g.arthurPendingRootCommands.push({source:source.id,target:f.p.id,combineId:166190,route:'direct'});f.g.advanceArthurChargedPrimary(delta);};
function beam(f,depleted=true){assert.equal(f.g.castSkillFor(f.p,2,f.victim.pos),true);f.action(66);if(depleted){f.g.applyDamageAmount(f.incoming,f.p,f.p.shield);f.action(0);assert.equal(f.view().selfEffect,null);}}

test('existing native S1E9 record selects positive Tick0, nonOrgan condition and delayed mask1',async()=>{
 const raw=await readFile('public'+NATIVE_ARTHUR_SILENCE_DELAYED_STOP_SOURCE.url),p=JSON.parse(raw);assert.equal(createHash('sha256').update(raw).digest('hex'),NATIVE_ARTHUR_SILENCE_DELAYED_STOP_SOURCE.sha256);
 const t=p.behaviorTrack,e=t.events[0],fields=Object.fromEntries(e.properties.map(p=>[p.name,p.value]));assert.equal(t.index,1);assert.equal(t.eventClass,'AGE::SetBehaviourModeTick');assert.deepEqual(t.conditions,[{id:0,value:true}]);assert.equal(e.startMs,0);assert.deepEqual(fields,{targetId:1,stopMove:false,delayStopCurSkill:true,delayStopSkillIgnoreSlotParam:1});
 const combat=JSON.parse(await readFile('public/reference/native-combat/arthur-s1-combat.json','utf8')),program=combat.programs.find(p=>p.key==='698234abdb8402a5'),restriction=program.tracks.find(t=>t.eventClass==='AGE::ForbidAbilityDuration');assert.equal(restriction.index,2);assert.ok(t.index<restriction.index);assert.deepEqual(t.conditions,restriction.conditions);
});

test('pure manager emits the ordered request exactly once per admitted positive nonOrgan Action',()=>{
 for(const category of ['hero','ordinary-minion','advanced-monster','organ']){const m=new BrowserArthurSilence();assert.deepEqual(m.request(1,2,0,category,1250).events,[]);assert.deepEqual(m.advance(0),[]);const events=m.advance(1);
  assert.deepEqual(events.map(e=>e.kind),category==='organ'?[]:['behaviour-request','silence-enter']);if(category!=='organ')assert.deepEqual(events[0],{kind:'behaviour-request',actionId:1,sourceId:1,targetId:2,combineId:166190,stopMove:false,clearMove:false,stopCurSkill:false,delayStopCurSkill:true,delayStopSkillIgnoreSlotParam:1});
  for(let i=0;i<4;i++)assert.equal(m.advance(66).some(e=>e.kind==='behaviour-request'),false);assert.equal(m.presentation().behaviourRequests,category==='organ'?0:1);
 }
 const skip=new BrowserArthurSilence();assert.deepEqual(skip.request(1,2,1251,'hero',1250).events.map(e=>e.kind),['behaviour-request','silence-enter','silence-leave']);assert.equal(skip.skillsForbidden(2),false);
});

test('replacement/death cleanup cannot deliver an old unconsumed Tick; new source owns its own single request',()=>{
 const m=new BrowserArthurSilence();m.request(1,9,0,'hero',1250);const fresh=m.request(2,9,0,'hero',1250);const events=m.advance(1);assert.deepEqual(events.map(e=>[e.kind,e.sourceId,e.actionId]),[['behaviour-request',2,fresh.actionId],['silence-enter',2,fresh.actionId]]);assert.equal(m.presentation().behaviourRequests,1);assert.equal(m.advance(1).length,0);
 const dead=new BrowserArthurSilence();dead.request(1,9,0,'hero',1250);assert.deepEqual(dead.removeTarget(9),[]);assert.deepEqual(dead.advance(66),[]);assert.equal(dead.presentation().behaviourRequests,0);
});

test('mask1 preserves ordinary, strengthened, volley and charged slot0 roots including charged AD/AC',()=>{
 for(const mode of ['angela','arthur','hou-yi','strong','volley','charged']){const f=fixture(mode==='charged'?'arthur':['strong','volley'].includes(mode)?'hou-yi':mode);
  if(mode==='strong')for(let i=0;i<3;i++)f.g.applyHouYiPassiveHit(f.p,'ordinary-main',16);
  if(mode==='volley')f.g.enterHouYiVolley(f.p);if(mode==='charged'){assert.equal(f.g.castSkillFor(f.p,0,f.victim.pos),true);f.g.arthurSelf.get(f.p).advance(1);}
  f.g.basicAttack(f.p,f.victim);f.g.updateProjectiles(.1,100);const owner=f.g.heroBasicOwners.get(f.p),root=owner.root,cd={...f.g.basicCooldowns.get(f.p)},sequence=f.p.animationSequence,pos={...f.p.pos};assert.ok(owner);
  if(mode==='charged')assert.equal(root.delayAD,true);request(f);assert.equal(f.g.heroBasicOwners.get(f.p),owner);assert.equal(root.ended,false,mode);if(mode==='charged')assert.equal(root.pendingAC,false);
  assert.equal(f.p.animationSequence,sequence);assert.deepEqual(f.p.pos,pos);assert.deepEqual(f.g.basicCooldowns.get(f.p),cd);assert.equal(f.g.isSkillSilenced(f.p),true);assert.equal(f.g.isStunned(f.p),false);assert.equal(f.p.forbidMove,0);assert.equal(f.p.silence,0);assert.equal(f.g.arthurSilence.presentation().behaviourRequests,1);
 }
});

test('zero startup waits; positive silence stops attached R through the existing queue without recovering replacement',()=>{
 const f=fixture();beam(f);const change=f.g.angelaR.get(f.p).inspect().change;request(f,0);assert.equal(f.g.isSkillSilenced(f.p),false);assert.equal(f.g.angelaR.get(f.p).inspect().root.stopQueued,false);f.g.advanceArthurChargedPrimary(0);assert.equal(f.view().reactionStops,0);
 f.g.advanceArthurChargedPrimary(1);assert.equal(f.g.isSkillSilenced(f.p),true);assert.equal(f.g.angelaR.get(f.p).inspect().root.stopQueued,true);assert.equal(f.p.cooldowns[2],0);f.g.flushTargetActionStops('post');
 const state=f.g.angelaR.get(f.p).inspect();assert.equal(state.root.stopped,true);assert.equal(state.recoveries,0);assert.equal(state.cooldownRequests,1);assert.deepEqual(state.change,change);assert.equal(f.p.channel,0);assert.equal(f.g.isStunned(f.p),false);assert.ok(f.g.moveSpeed(f.p)>0);assert.equal(f.view().reactionStops,1);
 f.g.advanceArthurChargedPrimary(66);assert.equal(f.g.angelaR.get(f.p).inspect().cooldownRequests,1);assert.equal(f.g.castSkillFor(f.p,0,f.victim.pos),false);f.g.basicAttack(f.p,f.victim);assert.ok(f.g.heroBasicOwners.has(f.p));
});

test('kind3/generic immunity gate new admission; pending shield exhaustion retains kind3 until its own drain',()=>{
 const f=fixture();beam(f,false);request(f);assert.equal(f.g.arthurSilence.presentation().admitted,0);f.g.applyDamageAmount(f.incoming,f.p,f.p.shield);request(f);assert.equal(f.g.arthurSilence.presentation().admitted,0);assert.equal(f.view().selfEffect.kind3Count,1);f.action(0);request(f);assert.equal(f.g.arthurSilence.presentation().admitted,1);assert.equal(f.g.angelaR.get(f.p).inspect().root.stopQueued,true);
 const immune=fixture();beam(immune);immune.p.immune=1;request(immune);assert.equal(immune.g.arthurSilence.presentation().admitted,0);assert.equal(immune.g.angelaR.get(immune.p).inspect().root.stopQueued,false);
});

test('already accepted zero-time silence is not readmitted when later kind3 or immunity appears',()=>{
 const f=fixture();request(f,0);assert.equal(f.g.castSkillFor(f.p,2,f.victim.pos),true);f.action(66);assert.equal(f.g.angelaR.get(f.p).inspect().root.stopped,true);assert.equal(f.view().reactionStops,1);assert.ok(f.view().selfEffect);assert.equal(f.view().selfEffect.kind3Count,1);assert.equal(f.p.shield,850);
 const late=fixture();beam(late);request(late,0);late.p.immune=2;late.g.advanceArthurChargedPrimary(1);assert.equal(late.g.angelaR.get(late.p).inspect().root.stopQueued,true);assert.equal(late.p.immune,2);
});

test('cross-caster readmission leaves new silence after old cleanup without repeating an already detached R stop',()=>{
 const f=fixture();beam(f);request(f);f.g.flushTargetActionStops('post');const other=f.g.createUnit('hero','red',point(4000),{heroId:'arthur'});request(f,66,other);assert.equal(f.g.arthurSilence.presentation().replacements,1);assert.equal(f.g.arthurSilence.presentation().behaviourRequests,2);f.g.advanceArthurChargedPrimary(0);assert.equal(f.g.isSkillSilenced(f.p),true);assert.equal(f.g.arthurSilence.inspect()[0].sourceId,other.id);assert.equal(f.view().reactionStops,1);assert.equal(f.g.angelaR.get(f.p).inspect().cooldownRequests,1);
});

test('actual charged Arthur attack silences and interrupts depleted R, while a surviving shield rejects the control',()=>{
 for(const protectedBeam of [false,true]){const f=fixture();beam(f,!protectedBeam);f.action(264);assert.equal(f.g.castSkillFor(f.incoming,0,f.p.pos),true);f.g.basicAttack(f.incoming,f.p);
  for(let i=0;i<3;i++){f.g.updateNativeLogic(66);f.g.updateNativeActors(66);}
  const state=f.g.angelaR.get(f.p).inspect();assert.equal(state.root.stopped,!protectedBeam);assert.equal(f.g.isSkillSilenced(f.p),!protectedBeam);assert.equal(f.view().reactionStops,protectedBeam?0:1);assert.equal(f.g.isStunned(f.p),false);
  if(protectedBeam){assert.ok(f.p.shield>0);assert.equal(f.g.arthurSilence.presentation().admitted,0);assert.equal(f.p.channel,1);}else{assert.equal(f.p.channel,0);assert.ok(f.g.moveSpeed(f.p)>0);assert.equal(state.recoveries,0);assert.equal(state.change.active,true);assert.equal(state.cooldownRequests,1);assert.ok(f.p.cooldowns[2]>0);}
 }
});
