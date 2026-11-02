import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {createHash} from 'node:crypto';
import {compileSimulation} from '../scripts/simulation.mjs';
const {Game,sourceToSimulation,createBrowserHouYi16930Root,advanceBrowserHouYi16930Root,requestBrowserHouYi16930RootStop,stopBrowserHouYi16930Root,BrowserHeroCooldowns,NATIVE_HOU_YI_ULTIMATE_INTERRUPTION_SOURCE}=await compileSimulation("export{Game}from'./game';export{sourceToSimulation}from'./native-layout';export{createBrowserHouYi16930Root,advanceBrowserHouYi16930Root,requestBrowserHouYi16930RootStop,stopBrowserHouYi16930Root}from'./browser-hou-yi-16930-root';export{BrowserHeroCooldowns}from'./browser-hero-cooldowns';export{NATIVE_HOU_YI_ULTIMATE_INTERRUPTION_SOURCE}from'./native-hou-yi-ultimate-interruption-profile';");
const point=(x,z=0)=>sourceToSimulation({x:-20+x/1000,z:-20+z/1000});
const guards={actual16930RootAndInstalledRateNoLaterMutation:true,ordinaryEffectiveSkin16900AndNoAvatarOrConditionalOverrides:true,ordinaryActionStartNoStopPhaseOrReentrantCallbacks:true,actualActor0SkillComponentAndContextSlot3:true,selectedExportedSpell3AndNamedManagedLegacyPath:true};
const root=()=>createBrowserHouYi16930Root({numerator:1n,denominator:1n},guards);
const step=advanceBrowserHouYi16930Root,request=requestBrowserHouYi16930RootStop;
function fixture(start=true){
 const g=new Game('hou-yi'),p=g.player;g.units=[p];p.pos=point(0);p.nativeElevation=0;p.hp=p.maxHp=p.mana=p.maxMana=10000;p.power=0;p.attack=333;p.armor=0;p.skillRanks=[1,1,1];
 g.waveScheduler={update:()=>[],nextBatchSeconds:Infinity};g.jungleCamps.advanceTo=()=>[];g.updatePlayer=g.updateBot=g.advanceHeroRegeneration=g.advanceManaRegeneration=g.deliverArthurPassive=g.advanceArthurPassiveActions=()=>{};
 const victim=g.createUnit('hero','red',point(6000),{heroId:'angela',hp:50000,maxHp:50000,armor:0,magicArmor:0});
 const incoming=g.createUnit('hero','red',point(0,3000),{heroId:'arthur',hp:50000,maxHp:50000,attack:333,mana:10000,maxMana:10000,skillRanks:[1,1,1]});
 if(start)assert.equal(g.castSkillFor(p,2,victim.pos),true);
 const binding=()=>g.houYiUltimateBindings.get(p),active=()=>g.houYiUltimate.rootForCast(binding().castId);
 return{g,p,victim,incoming,binding,active,action:ms=>g.advanceActions(ms/1000,ms,false),view:()=>g.renderState().houYiUltimate};
}
const silence=(f,delta=66)=>{f.g.arthurPendingRootCommands.push({source:f.incoming.id,target:f.p.id,combineId:166190,route:'direct'});f.g.advanceArthurChargedPrimary(delta);};

test('exact16930 source row, authored windows/stop track and shared11018 association retain existing evidence',async()=>{
 const raw=await readFile('public'+NATIVE_HOU_YI_ULTIMATE_INTERRUPTION_SOURCE.url),p=JSON.parse(raw);assert.equal(createHash('sha256').update(raw).digest('hex'),NATIVE_HOU_YI_ULTIMATE_INTERRUPTION_SOURCE.sha256);
 const row=Buffer.from(p.skillRow.bytesHex,'hex');assert.equal(row.readInt32LE(0),16930);assert.equal(row[0x60],0);assert.equal(createHash('sha256').update(row).digest('hex'),p.skillRow.sha256);
 assert.deepEqual(p.tracks.map(t=>t.index),[2,3,10,11,12,18]);assert.deepEqual(p.tracks.slice(0,2).map(t=>[t.events[0].startMs,t.events[0].durationMs]),[[0,350],[350,350]]);assert.equal(p.tracks.at(-1).eventFlags9,1);assert.equal(p.refund.immediate,true);assert.equal(p.refund.subtractMs,100000);
 for(const d of p.dependencies)assert.equal(createHash('sha256').update(await readFile('public'+d.url)).digest('hex'),d.sha256,d.url);
});

test('two literal AD windows defer through equality and drain AC before the next window enters',()=>{
 const r=root();step(r,0);assert.equal(r.delayAD,false);step(r,1);assert.equal(request(r,true),'deferred');assert.equal(r.pendingAC,true);step(r,349);assert.equal(r.rootMs,350);assert.equal(r.stopQueued,false);
 const out=step(r,1);assert.equal(r.stopQueued,true);assert.equal(r.pendingAC,false);assert.equal(r.delayAD,true);assert.deepEqual(out.requests.filter(e=>[2,3].includes(e.track)).map(e=>[e.track,e.operation]),[[2,'leave'],[3,'enter'],[3,'update']]);
 const stopped=stopBrowserHouYi16930Root(r);assert.equal(stopped.refundRequested,false);assert.equal(r.delayAD,false);assert.equal(r.pendingAC,false);assert.equal(r.ended,true);assert.equal(request(r,true),'inactive');
 const second=root();step(second,351);assert.equal(request(second,true),'deferred');step(second,349);assert.equal(second.stopQueued,false);step(second,1);assert.equal(second.stopQueued,true);assert.equal(second.delayAD,false);
});

test('queued stop completes the current root pass; only an immediate stop before track10 delivers stop-only18',()=>{
 const r=root();step(r,1);request(r,true);const out=step(r,350);assert.equal(out.releaseRequested,true);assert.equal(r.stopQueued,true);assert.equal(out.requests.some(e=>e.track===12),true);assert.equal(stopBrowserHouYi16930Root(r).refundRequested,false);
 for(const time of [0,1,300,301,701]){const early=root();if(time)step(early,time);assert.equal(request(early,false),'requested');const stop=stopBrowserHouYi16930Root(early);assert.equal(stop.refundRequested,time<=300);assert.equal(stop.requests.some(e=>e.track===18),time<=300);assert.equal(early.delayAD,false);assert.equal(stopBrowserHouYi16930Root(early).refundRequested,false);}
});

test('delivered11018 preserves native subtraction equality, ready callback, cache and other slots',()=>{
 for(const remaining of [0,1,45000,100000,100001])for(const ready of [false,true]){
  const c=new BrowserHeroCooldowns([16910,16920,16930],[9000,10000,45000]);c.installPreparedState(2,{remainingMs:remaining,totalMs:120000,cachedCalculatedMs:45000,ready},true);const before=c.inspect();const after=c.subtractDelivered11018();
  assert.equal(after.cachedCalculatedMs,45000);assert.equal(after.remainingMs,ready?remaining:Math.max(0,remaining-100000));assert.equal(after.ready,ready||remaining<100000);assert.equal(after.totalMs,!ready&&remaining<100000?0:120000);assert.deepEqual(c.inspect().slots.slice(0,2),before.slots.slice(0,2));assert.equal(c.inspect().readyCallbacks,!ready&&remaining<100000?1:0);assert.equal(c.inspect().starts,0);
 }
});

test('immediate early stop waits for the drain, refunds CD once and preserves spent mana without releasing an arrow',()=>{
 const f=fixture();f.action(66);const mana=f.p.mana,cooldown=f.p.cooldowns[2];assert.ok(cooldown>0);const active=f.active();f.g.interruptCurrentSkill(f.p);assert.equal(active.stopQueued,true);assert.equal(f.p.cooldowns[2],cooldown);f.g.flushTargetActionStops('post',66);
 assert.equal(active.ended,true);assert.equal(f.p.cooldowns[2],0);assert.equal(f.p.mana,mana);assert.equal(f.view().earlyCooldownRequests,1);assert.equal(f.view().reactionStops,1);assert.equal(f.g.houYiUltimate.inputBlocked(f.p.id),false);assert.equal(f.p.animationName,'');
 for(let i=0;i<25;i++)f.action(66);assert.equal(f.view().releases,0);assert.equal(f.view().births,0);assert.equal(f.view().cooldownStarts,1);assert.equal(f.view().earlyCooldownRequests,1);assert.equal(f.victim.hp,50000);
});

test('zero startup/drain cannot invent CD or functional delivery; accepted self request waits for positive time',()=>{
 for(const entered of [false,true]){const f=fixture();if(entered)f.action(66);const active=f.active();f.g.interruptCurrentSkill(f.p);f.action(0);assert.equal(active.ended,true);assert.equal(f.view().earlyCooldownRequests,0);assert.equal(f.view().snapshots[0].refundPending,true);assert.equal(f.view().cooldownStarts,entered?1:0);f.action(1);assert.equal(f.view().earlyCooldownRequests,1);assert.equal(f.p.cooldowns[2],0);assert.equal(f.view().cooldownStarts,entered?1:0);assert.equal(f.view().casts,0);}
});

test('mask1 silence defers the current slot3 root, retains exact350, then preserves its accepted child and cooldown',()=>{
 const f=fixture();f.action(330);const active=f.active(),cooldown=f.p.cooldowns[2];silence(f);assert.equal(active.pendingAC,true);assert.equal(active.stopQueued,false);assert.equal(f.g.isSkillSilenced(f.p),true);assert.equal(f.view().deferredStops,1);f.action(20);assert.equal(active.rootMs,350);assert.equal(active.ended,false);f.action(1);
 assert.equal(active.ended,true);assert.equal(active.delayAD,false);assert.equal(active.pendingAC,false);assert.equal(f.view().releases,1);assert.equal(f.view().reactionStops,1);assert.equal(f.view().earlyCooldownRequests,0);assert.equal(f.p.cooldowns[2],cooldown);assert.equal(f.view().snapshots[0].childMs,21);
 for(let i=0;i<20;i++)f.action(66);assert.ok(f.victim.hp<50000);assert.equal(f.view().appliedHurts,1);assert.equal(f.view().cooldownStarts,1);assert.equal(f.view().earlyCooldownRequests,0);
});

test('second-window interruption waits through exact700 and preserves a newer control animation',()=>{
 const f=fixture();f.action(330);f.action(66);const active=f.active(),caster=f.g.createUnit('hero','red',point(0,-3000),{heroId:'hou-yi',skillRanks:[1,1,1]});f.g.houYiUltimate.requestReceiver({sourceId:caster.id,targetId:f.p.id,combineId:169390,currentFrameDeltaMs:66},f.g.houYiUltimateHost(66));assert.equal(active.pendingAC,true);assert.equal(f.p.animationName,'Stun');const sequence=f.p.animationSequence;
 for(let i=0;i<3;i++)f.action(100);f.action(4);assert.equal(active.rootMs,700);assert.equal(active.ended,false);f.action(1);assert.equal(active.ended,true);assert.equal(f.p.animationName,'Stun');assert.equal(f.p.animationSequence,sequence);assert.equal(f.view().earlyCooldownRequests,0);assert.equal(f.view().releases,1);
});

test('newer accepted basic/ability owns interruption while an old released ultimate root finishes independently',()=>{
 for(const next of ['basic','ability']){const f=fixture();f.action(330);for(let i=0;i<4;i++)f.action(100);const old=f.active();if(next==='basic')f.g.basicAttack(f.p,f.victim);else assert.equal(f.g.castSkillFor(f.p,0,f.victim.pos),true);assert.equal(f.binding().current,false);const sequence=f.p.animationSequence;
  f.g.interruptCurrentSkill(f.p,true);assert.equal(old.stopQueued,false);assert.equal(old.pendingAC,false);assert.equal(old.ended,false);if(next==='basic')assert.equal(f.g.heroBasicOwners.has(f.p),false);else assert.equal(f.p.animationSequence,sequence);
  assert.equal(f.view().reactionStops,0);assert.equal(f.view().earlyCooldownRequests,0);
 }
});

test('other casters, target immunity and owner generation reset retain independent roots and pending self effects',()=>{
 const f=fixture();f.action(66);f.p.immune=1;silence(f);assert.equal(f.active().pendingAC,false);assert.equal(f.g.arthurSilence.presentation().admitted,0);f.p.immune=0;
 const ally=f.g.createUnit('hero','blue',point(1000,1000),{heroId:'hou-yi',hp:50000,maxHp:50000,mana:10000,maxMana:10000,skillRanks:[1,1,1]});assert.equal(f.g.castSkillFor(ally,2,f.victim.pos),true);f.action(66);const other=f.g.houYiUltimate.rootForCast(f.g.houYiUltimateBindings.get(ally).castId);f.g.interruptCurrentSkill(f.p);f.action(0);assert.equal(other.ended,false);assert.equal(other.pendingAC,false);f.g.resetHouYiUltimateGeneration(f.p);f.action(1);assert.equal(f.view().earlyCooldownRequests,0);assert.equal(f.g.houYiUltimateBindings.has(f.p),false);assert.equal(other.ended,false);
});

test('actual incoming charged Arthur silences during windup; the released arrow still hits its first hero',()=>{
 const f=fixture();assert.equal(f.g.castSkillFor(f.incoming,0,f.p.pos),true);f.g.basicAttack(f.incoming,f.p);const active=f.active();
 const tick=()=>{f.g.updateNativeLogic(66);f.g.updateNativeActors(66);};for(let i=0;i<3;i++)tick();assert.equal(f.g.isSkillSilenced(f.p),true);assert.equal(active.pendingAC,true);assert.equal(f.view().reactionStops,0);
 for(let i=0;i<3;i++)tick();assert.equal(active.ended,true);assert.equal(f.view().reactionStops,1);assert.equal(f.view().releases,1);assert.equal(f.view().earlyCooldownRequests,0);assert.ok(f.p.cooldowns[2]>0);assert.equal(f.g.isStunned(f.p),false);
 for(let i=0;i<20;i++)tick();assert.ok(f.incoming.hp<50000);assert.equal(f.victim.hp,50000);assert.equal(f.view().appliedHurts,1);assert.equal(f.view().cooldownStarts,1);
});
