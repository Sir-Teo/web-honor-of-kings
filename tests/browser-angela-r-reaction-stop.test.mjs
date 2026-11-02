import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {createHash} from 'node:crypto';
import {compileSimulation} from '../scripts/simulation.mjs';
const {Game,sourceToSimulation,BrowserAngelaRCooldownLifecycle}=await compileSimulation("export{Game}from'./game';export{sourceToSimulation}from'./native-layout';export{BrowserAngelaRCooldownLifecycle}from'./browser-angela-r-cooldown-lifecycle';");
const point=(x,z=0)=>sourceToSimulation({x:-20+x/1000,z:-20+z/1000});
const admission={unchanged14230U1AndUnitActionRate:true,validActor0Slot3AndCurrentBase14230:true,ordinaryNoLoopDependencyOrReentrantActionCallbacks:true,successfulConfigLookupsAndNonmutatingNotifications:true};
function fixture(start=true){
 const g=new Game('angela'),p=g.player;g.units=[p];p.pos=point(0);p.nativeElevation=0;p.hp=p.maxHp=10000;p.mana=p.maxMana=10000;p.power=0;p.skillRanks=[1,1,1];
 g.waveScheduler={update:()=>[],nextBatchSeconds:Infinity};g.jungleCamps.advanceTo=()=>[];g.updatePlayer=g.updateBot=g.advanceHeroRegeneration=g.advanceManaRegeneration=g.deliverArthurPassive=g.advanceArthurPassiveActions=()=>{};
 const victim=g.createUnit('hero','red',point(6000),{heroId:'hou-yi',hp:50000,maxHp:50000,armor:0,magicArmor:0});
 const incoming=g.createUnit('hero','red',point(3000),{heroId:'arthur',hp:50000,maxHp:50000,armor:0});incoming.skillRanks[2]=1;
 if(start)assert.equal(g.castSkillFor(p,2,victim.pos),true);
 return{g,p,victim,incoming,action:ms=>g.advanceActions(ms/1000,ms,false),lifecycle:()=>g.angelaR.get(p),view:()=>g.renderState().angelaR};
}
function deplete(f){f.action(66);const shield=f.p.shield;assert.ok(shield>0);f.g.applyDamageAmount(f.incoming,f.p,shield);assert.equal(f.view().selfEffect.kind3Count,1);f.action(0);assert.equal(f.view().selfEffect,null);assert.equal(f.p.channel,1);}
function reaction(f,kind){
 if(kind==='cinder')f.g.enterCinderControl(f.incoming,f.p,66);
 else if(kind==='sun')f.g.applyHouYiUltimateResult({id:999,sourceId:f.incoming.id},{status:'ok',diagnostics:[],dispatches:[{route:'flight',combineId:169390,targetIdentity:String(f.p.id)}]},66);
 else{f.g.arthurPendingRootCommands.push({source:f.incoming.id,target:f.p.id,combineId:166390,route:'ultimate-field'});f.g.advanceArthurChargedPrimary(66);f.g.advanceArthurUltimateHurts(7);}
}

test('actual ordinary reason13 stop reaches both beam C0 callbacks, no final hit, and stop-only cooldown',async()=>{
 const p=JSON.parse(await readFile('public/reference/native-combat/angela-r-reaction-stop.json','utf8')),sha=b=>createHash('sha256').update(b).digest('hex');
 for(const d of p.dependencies)assert.equal(sha(await readFile(d.path)),d.sha256,d.path);
 for(const row of p.sourceRows){const b=Buffer.from(row.bytesHex,'hex');assert.equal(b.length,1088);assert.equal(sha(b),row.sha256);assert.equal(b[0x60],0);}
 assert.equal(p.bindings['0x47677e0'],'0x2f571e8');for(const t of p.sourceRoot.tracks.filter(t=>[10,11].includes(t.index)))assert.equal(t.events[0].properties.some(p=>p.name==='delaySkillAbort'),false);
 for(const f of p.fixtures){assert.deepEqual(f.before,{contextAction:0,queueCount:1,trace:[]});assert.equal(f.trace.filter(t=>t.kind==='event-C0').length,2);assert.equal(f.trace.filter(t=>t.kind==='component-leave').length,2);assert.equal(f.trace.filter(t=>t.kind==='leave-worker').length,f.triggerWhenLeaveOverride?2:0);assert.equal(f.managerEvents.filter(e=>e.kind==='track37-event-entry').length,1);assert.equal(f.trackActive.some(Boolean),false);assert.equal(f.remainingQueue,0);}
 for(const c of p.code)assert.equal(sha(Buffer.from(c.bytesHex,'hex')),c.sha256);
});

test('reaction detach queues reason0 without same-slot recovery; shared drain does not advance the root clock',()=>{
 const r=new BrowserAngelaRCooldownLifecycle(admission),cd=[],events=[],host={startCooldown:(...args)=>cd.push(args),cooldownReady:()=>true,onEvent:e=>events.push(e)};
 r.accept('owner@1');r.advanceActions(600,host);const change=r.inspect().change;events.length=0;
 assert.deepEqual(r.requestReactionStop(host),[{kind:'stop-queued',phase:'external',reason:0}]);assert.equal(r.inspect().root.contextActionAttached,false);assert.equal(r.inspect().root.stopped,false);assert.deepEqual(r.inspect().change,change);assert.equal(cd.length,0);assert.deepEqual(r.requestReactionStop(host),[]);
 const drained=r.flushStops('post',host);assert.equal(drained.at(-1).kind,'root-stopped');assert.equal(drained.at(-1).drain,'post');assert.equal(r.inspect().root.currentMs,600);assert.equal(r.inspect().recoveries,0);assert.equal(r.inspect().change.active,true);assert.equal(cd.length,1);assert.deepEqual(r.flushStops('post',host),[]);
 r.advanceActors(3301,host);assert.equal(r.inspect().recoveries,1);assert.equal(cd.length,2);
});

test('all three admitted delayed reactions stop an unshielded beam and start cooldown once at the chosen drain',()=>{
 for(const kind of ['cinder','sun','knock']){const f=fixture();deplete(f);const binding=f.g.angelaRBindings.get(f.p),change=f.lifecycle().inspect().change;reaction(f,kind);
  assert.equal(f.lifecycle().inspect().root.stopQueued,true,kind);assert.equal(f.lifecycle().inspect().root.contextActionAttached,false);assert.equal(f.lifecycle().inspect().root.stopped,false);assert.equal(f.p.cooldowns[2],0);assert.equal(binding.area.nativeBeam.query.inspect().ended,false);
  f.g.flushTargetActionStops('post');assert.equal(f.lifecycle().inspect().root.stopped,true);assert.equal(binding.area.nativeBeam.query.inspect().ended,true);assert.equal(f.g.areas.includes(binding.area),false);assert.equal(f.p.channel,0);assert.equal(f.view().reactionStops,1);assert.equal(f.lifecycle().inspect().cooldownRequests,1);assert.equal(f.lifecycle().inspect().recoveries,0);assert.deepEqual(f.lifecycle().inspect().change,change);assert.ok(f.p.cooldowns[2]>0);
  reaction(f,kind);f.action(0);assert.equal(f.view().reactionStops,1);assert.equal(f.lifecycle().inspect().cooldownRequests,1);
 }
});

test('kind3 persists through shield exhaustion until drain; rejected control cannot stop the root',()=>{
 for(const kind of ['cinder','sun','knock']){const f=fixture();f.action(66);reaction(f,kind);assert.equal(f.lifecycle().inspect().root.stopQueued,false,kind);assert.equal(f.view().reactionStops,0);
  f.g.applyDamageAmount(f.incoming,f.p,f.p.shield);reaction(f,kind);assert.equal(f.lifecycle().inspect().root.stopQueued,false);assert.equal(f.view().selfEffect.kind3Count,1);f.action(0);assert.equal(f.view().selfEffect,null);reaction(f,kind);assert.equal(f.lifecycle().inspect().root.stopQueued,true);f.g.flushTargetActionStops('post');assert.equal(f.view().reactionStops,1);
 }
});

test('late queued stop suppresses queries before C0, retains accepted auxiliary child, and adds no final hurt',()=>{
 const f=fixture();deplete(f);f.g.advanceAngelaRActions(234);const binding=f.g.angelaRBindings.get(f.p);f.g.updateAngelaBeam(binding.area,.234,234);f.g.advanceAngelaRActions(1000);f.g.updateAngelaBeam(binding.area,1,1000);
 assert.ok(binding.area.nativeBeam.query.inspect().tracks.some(t=>t.accumulatorMs>=250));assert.ok(f.g.angelaAuxiliaryChildren.length>0);const hp=f.victim.hp,queries=f.view().beam.damageQueries,accepted=f.g.angelaAuxiliaryChildren.length,expectedAux=f.g.angelaAuxiliaryChildren.filter(c=>c.target===f.victim.id).length;reaction(f,'cinder');
 f.g.updateAngelaBeam(binding.area,.25,250);assert.equal(f.victim.hp,hp);assert.equal(f.view().beam.damageQueries,queries);assert.equal(binding.area.nativeBeam.query.inspect().ended,false);
 f.g.flushTargetActionStops('post');assert.equal(f.victim.hp,hp);assert.equal(f.g.angelaAuxiliaryChildren.length,accepted);assert.equal(binding.area.nativeBeam.query.inspect().ended,true);
 f.g.advanceAngelaAuxiliaryActions(1);assert.equal(f.victim.auxiliaryBurns[f.p.id].count,expectedAux);for(let i=0;i<10;i++)f.action(66);assert.equal(f.victim.hp,hp);assert.equal(f.view().beam.damageQueries,queries);
});

test('root reaction cleanup preserves an independent self child and unrelated control/area ownership',()=>{
 const f=fixture();f.action(66);const child=f.g.angelaRSelfEffects.get(f.p),shield=f.p.shield;
 // Prepared accepted controller request bypasses combine admission. The child
 // is independent even when an external admitted stop arrives while it lives.
 f.g.interruptCurrentSkill(f.p,true);f.g.flushTargetActionStops('post');assert.equal(f.g.angelaRSelfEffects.get(f.p),child);assert.equal(f.p.shield,shield);assert.equal(child.inspect().kind3Count,1);assert.equal(f.lifecycle().inspect().change.active,true);
 f.p.immune=4;f.g.enterAfterglowSlow(f.incoming,f.p,169290,1);assert.equal(f.p.immune,4);f.action(1000);assert.equal(f.g.angelaRSelfEffects.get(f.p),child);assert.equal(f.p.immune,4);assert.equal(f.lifecycle().inspect().cooldownRequests,1);
});

test('zero-time root reaction prevents a self child or replacement activation from being invented',()=>{
 const f=fixture();reaction(f,'cinder');assert.equal(f.lifecycle().inspect().root.stopQueued,true);f.action(0);assert.equal(f.lifecycle().inspect().root.currentMs,0);assert.equal(f.lifecycle().inspect().root.stopped,true);assert.equal(f.lifecycle().inspect().activations,0);assert.equal(f.view().selfEffect,null);assert.equal(f.p.channel,0);
});

test('accepted later skill invalidates old beam producer; natural old cleanup preserves newer pose',()=>{
 const f=fixture();for(const ms of [1000,1000,1000,700])f.action(ms);assert.equal(f.p.channel,0);assert.equal(f.g.castSkillFor(f.p,0,f.victim.pos),true);f.action(1);const sequence=f.p.animationSequence;reaction(f,'cinder');assert.equal(f.lifecycle().inspect().root.stopQueued,false);assert.equal(f.view().reactionStops,0);f.action(50);assert.equal(f.lifecycle().inspect().root.stopped,true);assert.equal(f.p.animationName,'Spell1');assert.equal(f.p.animationSequence,sequence);
});

test('cleanup targets the bound area and preserves another caster beam and newer Stun animation',()=>{
 const f=fixture();deplete(f);const other=f.g.createUnit('hero','blue',point(0,6000),{heroId:'angela',mana:10000,maxMana:10000,skillRanks:[1,1,1]});assert.equal(f.g.castSkillFor(other,2,f.victim.pos),true);f.action(66);const area=f.g.angelaRBindings.get(other).area;
 reaction(f,'sun');const sequence=f.p.animationSequence;f.g.flushTargetActionStops('post');assert.equal(f.p.animationName,'Stun');assert.equal(f.p.animationSequence,sequence);assert.equal(f.g.areas.includes(area),true);assert.equal(area.nativeBeam.query.inspect().ended,false);assert.equal(f.g.angelaR.get(other).inspect().root.stopped,false);
});

test('stale life cannot admit a new-life reaction against an old attached context or erase its newer pose',()=>{
 const f=fixture();f.action(66);f.g.jungleActorLives.set(f.p,2);f.p.animationName='Spell1';f.p.animationSequence++;const sequence=f.p.animationSequence;reaction(f,'cinder');assert.equal(f.view().reactionStops,0);assert.equal(f.lifecycle().inspect().root.contextActionAttached,true);f.action(0);assert.equal(f.lifecycle().inspect().root.stopped,true);assert.equal(f.p.cooldowns[2],0);assert.equal(f.p.animationName,'Spell1');assert.equal(f.p.animationSequence,sequence);
});

test('actual incoming Arthur ultimate interrupts depleted R, while protected R rejects its knockup',()=>{
 for(const mode of ['depleted','impact-depleted','protected']){const shielded=mode==='protected',f=fixture(false);if(shielded)f.p.power=5000;assert.equal(f.g.castSkillFor(f.p,2,f.victim.pos),true);if(mode==='depleted')deplete(f);else f.action(66);assert.equal(f.g.castSkillFor(f.incoming,2,f.p.pos),true);const step=()=>{f.g.updateNativeLogic(66);f.g.updateNativeActors(66);};for(let i=0;i<8;i++)step();
  assert.equal(f.lifecycle().inspect().root.stopped,!shielded);assert.equal(f.view().reactionStops,shielded?0:1);if(!shielded){assert.equal(f.p.channel,0);assert.equal(f.p.animationName,'Stun');assert.equal(Math.round(f.p.nativeElevation*1000),495);assert.equal(f.lifecycle().inspect().recoveries,0);assert.equal(f.lifecycle().inspect().change.active,true);assert.ok(f.p.cooldowns[2]>0);}else{assert.equal(f.p.channel,1);assert.ok(f.p.shield>0);}
 }
});
