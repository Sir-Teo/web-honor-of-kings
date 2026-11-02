import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {createHash} from 'node:crypto';
import {compileSimulation} from '../scripts/simulation.mjs';
const {Game,sourceToSimulation,BrowserHeroCooldowns,createBrowserAngelaS2Root,advanceBrowserAngelaS2Root,requestBrowserAngelaS2RootStop,stopBrowserAngelaS2Root,NATIVE_ANGELA_S2_ROOT_SOURCE}=await compileSimulation("export{Game}from'./game';export{sourceToSimulation}from'./native-layout';export{BrowserHeroCooldowns}from'./browser-hero-cooldowns';export*from'./browser-angela-s2-root';");
const point=(x,z=0)=>sourceToSimulation({x:-20+x/1000,z:-20+z/1000});
const root=()=>createBrowserAngelaS2Root({numerator:1n,denominator:1n}),step=advanceBrowserAngelaS2Root,request=requestBrowserAngelaS2RootStop;
function fixture(start=true){
 const g=new Game('angela'),p=g.player;g.units=[p];p.pos=point(0);p.nativeElevation=0;p.hp=p.maxHp=p.mana=p.maxMana=10000;p.power=0;p.attack=333;p.armor=0;p.skillRanks=[1,1,1];
 g.waveScheduler={update:()=>[],nextBatchSeconds:Infinity};g.jungleCamps.advanceTo=()=>[];g.updatePlayer=g.updateBot=g.advanceHeroRegeneration=g.advanceManaRegeneration=g.deliverArthurPassive=g.advanceArthurPassiveActions=()=>{};
 const victim=g.createUnit('hero','red',point(6000),{heroId:'angela',hp:50000,maxHp:50000,armor:0,magicArmor:0});
 const incoming=g.createUnit('hero','red',point(0,3000),{heroId:'arthur',hp:50000,maxHp:50000,attack:333,mana:10000,maxMana:10000,skillRanks:[1,1,1]});
 if(start)assert.equal(g.castSkillFor(p,1,victim.pos),true);
 return{g,p,victim,incoming,active:()=>g.angelaCastBindings.get(p)?.cast.root,action:ms=>g.advanceActions(ms/1000,ms,false),view:()=>g.renderState().angelaS2Root};
}
const silence=(f,delta=66)=>{f.g.arthurPendingRootCommands.push({source:f.incoming.id,target:f.p.id,combineId:166190,route:'direct'});f.g.advanceArthurChargedPrimary(delta);};

test('exact14220 records bind ordinary factory, positive parent tracks and immediate child before CD9',async()=>{
 const raw=await readFile('public'+NATIVE_ANGELA_S2_ROOT_SOURCE.url),p=JSON.parse(raw),sha=b=>createHash('sha256').update(b).digest('hex');assert.equal(sha(raw),NATIVE_ANGELA_S2_ROOT_SOURCE.sha256);const row=Buffer.from(p.skillRow.bytesHex,'hex');assert.equal(row.readInt32LE(),14220);assert.equal(row[0x60],0);assert.equal(sha(row),p.skillRow.sha256);assert.equal(p.skillRow.resolvedPrefab.text,p.root.logicalPath);
 const get=i=>p.root.tracks.find(t=>t.index===i),fields=t=>Object.fromEntries(t.events[0].properties.map(p=>[p.name,p.value]));assert.equal(p.root.declaredDurationMs,1000);assert.equal(get(2).events[0].durationMs,300);assert.equal(fields(get(2)).delaySkillAbort,true);assert.equal(fields(get(2)).bNoDelaySkillAbortWhenLeave,undefined);assert.equal(get(7).events[0].startMs,200);assert.equal(fields(get(7)).bAgeImmeExcute,true);assert.deepEqual(fields(get(9)),{targetId:0});assert.equal(p.profile.contextSlot,2);assert.equal(p.root.tracks.every(t=>t.eventFlags9===0),true);
 for(const d of p.dependencies)assert.equal(sha(await readFile('public'+d.url)),d.sha256,d.url);
});

test('zero waits, exact200 does not release, exact300 retainsAD and a delayed request drains on strict crossing',()=>{
 const r=root();assert.deepEqual(step(r,0),{firstPositive:false,releaseRequested:false,movementForbidden:false});assert.equal(step(r,1).firstPositive,true);assert.equal(request(r,true),'deferred');assert.equal(step(r,199).releaseRequested,false);assert.equal(r.rootMs,200);assert.equal(step(r,1).releaseRequested,true);assert.equal(step(r,99).movementForbidden,true);assert.equal(r.delayAD,true);assert.equal(r.stopQueued,false);step(r,1);assert.equal(r.stopQueued,true);assert.equal(r.delayAD,false);assert.equal(r.pendingAC,false);stopBrowserAngelaS2Root(r);assert.equal(r.ended,true);assert.equal(step(r,66).releaseRequested,false);assert.equal(request(r,true),'inactive');
});

test('queued stop preserves the current root pass and source1000 endpoint; fractional updates cannot invent time',()=>{
 const r=root();step(r,1);request(r,true);const out=step(r,329);assert.equal(out.releaseRequested,true);assert.equal(r.stopQueued,true);assert.equal(r.ended,false);const fresh=root();assert.equal(step(fresh,1000).releaseRequested,true);assert.equal(fresh.ended,false);step(fresh,1);assert.equal(fresh.rootMs,1000);assert.equal(fresh.ended,true);
 const slow=createBrowserAngelaS2Root({numerator:1n,denominator:3n});step(slow,1);step(slow,1);assert.equal(slow.entered,false);assert.equal(step(slow,3).firstPositive,true);const before=root();request(before,true);stopBrowserAngelaS2Root(before);assert.equal(before.delayEntered,false);assert.equal(step(before,66).firstPositive,false);
});

test('root-owned CD gate skips automatic starts, delivers once and cancels only the matching slot/life',()=>{
 const c=new BrowserHeroCooldowns([14210,14220,14230],[6000,10000,25000]);c.acceptOrdinaryRoot(0,'hero@1');c.acceptOrdinaryRoot(1,'hero@1',true);c.advanceActions(66,()=>true);assert.equal(c.state(0).remainingMs,6000);assert.equal(c.state(1).remainingMs,0);assert.equal(c.canCast(1),false);assert.deepEqual(c.inspect().pendingOwners,[null,'hero@1',null]);assert.equal(c.deliverOrdinaryRootCd(1,'hero@2'),null);assert.equal(c.cancelPendingOrdinaryRoot(1,'hero@2'),false);assert.equal(c.deliverOrdinaryRootCd(1,'hero@1').remainingMs,10000);assert.equal(c.deliverOrdinaryRootCd(1,'hero@1'),null);assert.equal(c.inspect().starts,2);
 const cancelled=new BrowserHeroCooldowns([14210,14220,14230],[6000,10000,25000]);cancelled.acceptOrdinaryRoot(0,'hero@1');cancelled.acceptOrdinaryRoot(1,'hero@1',true);assert.equal(cancelled.cancelPendingOrdinaryRoot(1,'hero@1'),true);assert.equal(cancelled.canCast(1),true);assert.equal(cancelled.canCast(0),false);cancelled.advanceActions(66,()=>true);assert.equal(cancelled.state(0).remainingMs,6000);assert.equal(cancelled.state(1).remainingMs,0);assert.equal(cancelled.inspect().cancelledPending,1);
});

test('Game retains the root, waits for real CD/pose entry and gives the new missile one full frame exactly once',()=>{
 const f=fixture(),r=f.active(),sequence=f.p.animationSequence,mana=f.p.mana;assert.equal(f.p.cooldowns[1],0);assert.equal(f.p.forbidMove,0);assert.equal(f.g.heroCooldownReady(f.p,1),false);f.g.advanceHeroCooldownActions(66);assert.equal(f.view().cooldownStarts,0);assert.equal(f.p.cooldowns[1],0);f.action(0);assert.equal(f.p.animationSequence,sequence);assert.equal(r.entered,false);
 f.action(66);assert.equal(f.p.animationName,'Spell2');assert.equal(f.view().cooldownStarts,1);assert.ok(f.p.cooldowns[1]>0);assert.equal(f.g.moveSpeed(f.p),0);assert.equal(f.g.isStunned(f.p),false);f.action(132);assert.equal(r.rootMs,198);assert.equal(f.g.projectiles.length,0);f.action(2);assert.equal(f.g.projectiles.length,0);f.action(64);
 const child=f.g.projectiles.find(p=>p.nativeCinder);assert.ok(child);assert.equal(child.nativeCinder.motion.childActionMs,64);assert.equal(f.view().casts.length,1);assert.equal(f.view().releases,1);assert.equal(f.view().cooldownStarts,1);assert.equal(f.p.mana,mana);f.action(36);assert.equal(r.rootMs,300);assert.equal(f.g.moveSpeed(f.p),0);f.action(1);assert.ok(f.g.moveSpeed(f.p)>0);assert.equal(r.ended,false);
});

test('fresh skipped root sample initializes the immediate flight before CD9 without a second projectile snapshot update',()=>{
 const f=fixture(),seen=[],original=f.g.updateNativeCinder;f.g.updateNativeCinder=function(...args){seen.push(this.heroCooldownManager(f.p).state(1).remainingMs);return original.apply(this,args);};f.action(264);assert.deepEqual(seen,[0]);assert.equal(f.g.projectiles[0].nativeCinder.motion.childActionMs,264);assert.equal(f.view().cooldownStarts,1);assert.ok(f.p.cooldowns[1]>0);assert.equal(f.view().casts[0].released,true);
 f.action(1);assert.equal(seen.length,2);assert.ok(seen[1]>0);assert.equal(f.g.projectiles[0].nativeCinder.motion.childActionMs,265);
});

test('immediate pre-release stop removes only its pending CD gate and leaves spent mana unchanged',()=>{
 const f=fixture(),r=f.active(),mana=f.p.mana;f.g.interruptCurrentSkill(f.p);assert.equal(r.stopQueued,true);f.action(66);assert.equal(r.ended,true);assert.equal(r.rootMs,0);assert.equal(f.view().interrupted,1);assert.equal(f.view().releases,0);assert.equal(f.view().cooldownStarts,0);assert.equal(f.p.cooldowns[1],0);assert.equal(f.p.mana,mana);assert.equal(f.g.heroCooldownReady(f.p,1),true);for(let i=0;i<20;i++)f.action(66);assert.equal(f.g.projectiles.length,0);assert.equal(f.g.areas.length,0);
 const entered=fixture();entered.action(66);const cooldown=entered.p.cooldowns[1];entered.g.interruptCurrentSkill(entered.p,true);entered.g.interruptCurrentSkill(entered.p);entered.g.flushTargetActionStops('post');assert.equal(entered.active().pendingAC,false);assert.equal(entered.p.cooldowns[1],cooldown);assert.equal(entered.view().cooldownStarts,1);assert.equal(entered.g.heroCooldownManager(entered.p).inspect().delivered11018,0);
});

test('an accepted reaction before this root visit suppresses CD/pose entry and cannot borrow another pending slot',()=>{
 const f=fixture(false);f.g.enterCinderControl(f.incoming,f.p,0);assert.equal(f.g.castSkillFor(f.p,1,f.victim.pos),true);const r=f.active(),sequence=f.p.animationSequence;f.action(1);assert.equal(r.ended,true);assert.equal(r.rootMs,0);assert.equal(f.view().cooldownStarts,0);assert.equal(f.p.animationSequence,sequence);assert.equal(f.p.cooldowns[1],0);assert.equal(f.g.isStunned(f.p),true);
 const other=fixture(),oldRoot=other.active();assert.equal(other.g.castSkillFor(other.p,0,other.victim.pos),true);request(oldRoot,false);other.g.flushTargetActionStops('post');assert.equal(other.g.heroCooldownManager(other.p).canCast(0),false);other.action(1);assert.ok(other.p.cooldowns[0]>0);assert.equal(other.p.cooldowns[1],0);
});

test('delayed silence retains the parent through300, then stops it while the accepted missile/pool still resolves',()=>{
 const f=fixture(),r=f.active();f.action(66);silence(f);assert.equal(r.pendingAC,true);assert.equal(f.g.isSkillSilenced(f.p),true);f.action(134);assert.equal(r.rootMs,200);assert.equal(f.view().releases,0);f.action(66);assert.equal(f.view().releases,1);f.action(34);assert.equal(r.rootMs,300);assert.equal(r.ended,false);f.action(1);assert.equal(r.ended,true);assert.equal(r.pendingAC,false);assert.equal(f.view().interrupted,1);assert.equal(f.view().cooldownStarts,1);assert.equal(f.view().casts.length,0);assert.ok(f.p.cooldowns[1]>0);
 for(let i=0;i<15;i++)f.action(66);assert.ok(f.victim.hp<50000);assert.equal(f.g.isStunned(f.victim),true);assert.ok(f.g.areas.some(a=>a.nativePool));assert.equal(f.view().releases,1);
});

test('ordinary parent lifetime holds at1000, clears only its owned pose and does not end surviving child effects',()=>{
 const f=fixture();f.action(264);const r=f.active();for(let i=0;i<3;i++)f.action(200);f.action(136);assert.equal(r.rootMs,1000);assert.equal(r.ended,false);assert.equal(f.p.animationName,'Spell2');f.action(1);assert.equal(r.ended,true);assert.equal(f.view().completed,1);assert.equal(f.p.animationName,'');assert.ok(f.g.areas.some(a=>a.nativePool));
 const newer=fixture();newer.action(66);newer.p.animationName='Hit';newer.p.animationSequence++;const sequence=newer.p.animationSequence;newer.g.interruptCurrentSkill(newer.p);newer.g.flushTargetActionStops('post');assert.equal(newer.p.animationName,'Hit');assert.equal(newer.p.animationSequence,sequence);
});

test('newer context ownership, another caster, immunity and generation reset stay independent',()=>{
 const f=fixture();f.action(301);const r=f.active();f.g.basicAttack(f.p,f.victim);assert.equal(f.g.angelaCastBindings.get(f.p).current,false);f.g.interruptCurrentSkill(f.p,true);assert.equal(r.pendingAC,false);assert.equal(r.ended,false);assert.equal(f.g.heroBasicOwners.has(f.p),false);
 const immune=fixture();immune.action(66);immune.p.immune=1;silence(immune);assert.equal(immune.active().pendingAC,false);assert.equal(immune.g.arthurSilence.presentation().admitted,0);
 const pair=fixture(),ally=pair.g.createUnit('hero','blue',point(0,-3000),{heroId:'angela',hp:10000,maxHp:10000,mana:10000,maxMana:10000,skillRanks:[1,1,1]});assert.equal(pair.g.castSkillFor(ally,1,pair.victim.pos),true);pair.action(66);const other=pair.g.angelaCastBindings.get(ally).cast.root;pair.p.forbidMove=1;pair.g.interruptCurrentSkill(pair.p);pair.g.flushTargetActionStops('post');assert.equal(other.ended,false);assert.equal(pair.p.forbidMove,1);assert.equal(pair.g.moveSpeed(ally),0);pair.g.resetAngelaCastGeneration(ally);assert.equal(pair.g.angelaCastBindings.has(ally),false);assert.equal(other.ended,true);assert.ok(pair.g.moveSpeed(ally)>0);
});

test('owner loss cancels an unreleased parent and pending CD without directly disposing a released missile',()=>{
 const early=fixture(),r=early.active();early.p.dead=true;early.action(66);assert.equal(r.ended,true);assert.equal(early.view().cancelled,1);assert.equal(early.view().releases,0);assert.equal(early.view().cooldownStarts,0);assert.equal(early.g.heroCooldownManager(early.p).inspect().pendingOwners[1],null);
 const released=fixture();released.action(264);const child=released.g.projectiles[0],clock=child.nativeCinder.motion.childActionMs;released.p.dead=true;released.action(1);assert.equal(released.active().ended,true);assert.equal(released.view().cancelled,1);assert.equal(child.nativeCinder.motion.childActionMs,clock+1);assert.equal(released.view().cooldownStarts,1);
});

test('actual incoming charged Arthur sets pending silence after root entry; release survives the330ms interruption',()=>{
 const f=fixture(),r=f.active(),tick=()=>{f.g.updateNativeLogic(66);f.g.updateNativeActors(66);};assert.equal(f.g.castSkillFor(f.incoming,0,f.p.pos),true);f.g.basicAttack(f.incoming,f.p);tick();assert.equal(r.rootMs,66);assert.equal(r.pendingAC,true);assert.equal(f.g.isSkillSilenced(f.p),true);for(let i=0;i<4;i++)tick();assert.equal(r.rootMs,330);assert.equal(r.ended,true);assert.equal(f.view().interrupted,1);assert.equal(f.view().releases,1);assert.equal(f.view().cooldownStarts,1);assert.ok(f.p.cooldowns[1]>0);assert.equal(f.g.isStunned(f.p),false);for(let i=0;i<12;i++)tick();assert.ok(f.incoming.hp<50000||f.victim.hp<50000);assert.ok(f.g.areas.some(a=>a.nativePool));assert.equal(f.view().releases,1);
});
