import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {createHash} from 'node:crypto';
import {compileSimulation} from '../scripts/simulation.mjs';
const {Game,sourceToSimulation,createBrowserArthurUltimateRoot,advanceBrowserArthurUltimateRootClock,requestBrowserArthurUltimateRootStop,stopBrowserArthurUltimateRoot,NATIVE_ARTHUR_ULTIMATE_INTERRUPTION_SOURCE}=await compileSimulation("export{Game}from'./game';export{sourceToSimulation}from'./native-layout';export{createBrowserArthurUltimateRoot,advanceBrowserArthurUltimateRootClock,requestBrowserArthurUltimateRootStop,stopBrowserArthurUltimateRoot}from'./browser-arthur-ultimate-root';export{NATIVE_ARTHUR_ULTIMATE_INTERRUPTION_SOURCE}from'./native-arthur-ultimate-interruption-profile';");
const point=(x,z=0)=>sourceToSimulation({x:-20+x/1000,z:-20+z/1000});
const step=advanceBrowserArthurUltimateRootClock,request=requestBrowserArthurUltimateRootStop,root=()=>createBrowserArthurUltimateRoot(2);
function fixture(start=true){
 const g=new Game('arthur'),p=g.player;g.units=[p];p.pos=point(0);p.nativeElevation=0;p.hp=p.maxHp=p.mana=p.maxMana=10000;p.attack=333;p.armor=0;p.skillRanks=[1,1,1];
 g.waveScheduler={update:()=>[],nextBatchSeconds:Infinity};g.jungleCamps.advanceTo=()=>[];g.updatePlayer=g.updateBot=g.advanceHeroRegeneration=g.advanceManaRegeneration=g.deliverArthurPassive=g.advanceArthurPassiveActions=()=>{};
 const victim=g.createUnit('hero','red',point(6000),{heroId:'angela',hp:50000,maxHp:50000,armor:0,magicArmor:0});
 const incoming=g.createUnit('hero','red',point(0,3000),{heroId:'arthur',hp:50000,maxHp:50000,attack:333,mana:10000,maxMana:10000,skillRanks:[1,1,1]});
 if(start)assert.equal(g.castSkillFor(p,2,victim.pos),true);
 return{g,p,victim,incoming,active:()=>g.arthurUltimateBindings.get(p)?.root,action:ms=>g.advanceActions(ms/1000,ms,false),view:()=>g.renderState().arthurUltimate};
}
const silence=(f,delta=66)=>{f.g.arthurPendingRootCommands.push({source:f.incoming.id,target:f.p.id,combineId:166190,route:'direct'});f.g.advanceArthurChargedPrimary(delta);};

test('exact16630 records and original C0 prefix distinguish entered correction from zero-Enter skip',async()=>{
 const raw=await readFile('public'+NATIVE_ARTHUR_ULTIMATE_INTERRUPTION_SOURCE.url),p=JSON.parse(raw),sha=b=>createHash('sha256').update(b).digest('hex');assert.equal(sha(raw),NATIVE_ARTHUR_ULTIMATE_INTERRUPTION_SOURCE.sha256);const row=Buffer.from(p.skillRow.bytesHex,'hex');assert.equal(row.readInt32LE(),16630);assert.equal(row[0x60],0);assert.equal(sha(row),p.skillRow.sha256);
 const t=p.root.tracks[0],fields=t.events.map(e=>Object.fromEntries(e.properties.map(p=>[p.name,p.value])));assert.equal(t.index,2);assert.deepEqual(t.events.map(e=>[e.startMs,e.durationMs]),[[0,750],[750,200]]);assert.equal(fields[0].bNoDelaySkillAbortWhenLeave,true);assert.equal(fields[1].bNoDelaySkillAbortWhenLeave,undefined);assert.equal(p.bindings['0x48e5388'],'0x381f974');
 assert.equal(p.fixtures.length,6);for(const f of p.fixtures){assert.deepEqual(f.trace.slice(0,3),['0x381f974','0x381f920','0x380ebc0']);assert.equal(f.reachedCorrection,!f.zeroEnterSkip1a5);assert.equal(f.completion1a4,f.zeroEnterSkip1a5);assert.equal(f.movementCounter,Number(f.zeroEnterSkip1a5));assert.equal(f.abortCounter,Number(f.zeroEnterSkip1a5));}
 for(const d of p.dependencies)assert.equal(sha(await readFile('public'+d.url)),d.sha256,d.url);for(const c of p.code)assert.equal(sha(Buffer.from(c.bytesHex,'hex')),c.sha256);
});

test('first noDelayLeave retains AC through750; only the second matching leave can consume it after950',()=>{
 const r=root();step(r,1);assert.equal(request(r,true),'deferred');step(r,749);assert.equal(r.rootMs,750);assert.equal(r.delayAD,true);assert.equal(r.pendingAC,true);assert.equal(r.stopQueued,false);step(r,1);assert.equal(r.delayWindows[0].left,true);assert.equal(r.delayWindows[1].entered,true);assert.equal(r.delayAD,true);assert.equal(r.pendingAC,true);assert.equal(r.stopQueued,false);
 step(r,199);assert.equal(r.rootMs,950);assert.equal(r.stopQueued,false);step(r,1);assert.equal(r.stopQueued,true);assert.equal(r.delayAD,false);assert.equal(r.pendingAC,false);assert.equal(stopBrowserArthurUltimateRoot(r).refundRequested,false);
 const skip=root();step(skip,1);request(skip,true);step(skip,950);assert.equal(skip.stopQueued,true);assert.equal(skip.pendingAC,false);assert.equal(skip.delayWindows.every(w=>w.left),true);
});

test('immediate stop bypassesAD while first-window cleanup preserves source pendingAC; stop18 uses strict150',()=>{
 for(const time of [0,1,150,151,751]){const r=root();if(time)step(r,time);if(time)request(r,true);assert.equal(request(r,false),'requested');const out=stopBrowserArthurUltimateRoot(r);assert.equal(out.refundRequested,time<=150);assert.equal(r.delayAD,false);assert.equal(r.pendingAC,time>0&&time<=750);assert.equal(r.ended,true);assert.equal(request(r,false),'inactive');assert.equal(stopBrowserArthurUltimateRoot(r).refundRequested,false);}
});

test('early entered Move9 stop performs existing Leave correction at the unchanged clock and cannot emit later root ticks',()=>{
 const f=fixture();f.action(198);const r=f.active(),before=f.g.arthurUltimateRawPosition(f.p);assert.equal(before.x,-18800);assert.equal(r.motion.inspect().rootMs,198);const cooldown=f.p.cooldowns[2];f.g.interruptCurrentSkill(f.p);assert.equal(r.stopQueued,true);assert.equal(f.g.arthurUltimateRawPosition(f.p).x,before.x);f.g.flushTargetActionStops('post',66);
 assert.equal(r.ended,true);assert.equal(r.rootMs,198);assert.equal(r.motion.inspect().rootMs,198);assert.equal(r.motion.inspect().eventEnded,true);assert.equal(f.g.arthurUltimateRawPosition(f.p).x,-15000);assert.equal(f.p.nativeElevation,0);assert.equal(f.view().unsupportedStopMotion,0);assert.equal(f.view().reactionStops,1);assert.equal(f.view().earlyCooldownRequests,0);assert.equal(f.p.cooldowns[2],cooldown);
 for(let i=0;i<12;i++)f.action(66);assert.equal(f.view().directRequests,0);assert.equal(f.view().pendingFields,0);assert.equal(f.victim.hp,50000);assert.equal(f.p.animationName,'');
});

test('unentered or zero-XZ Move9 cleanup cannot invent a destination correction',()=>{
 const f=fixture();f.action(66);const r=f.active(),pos={...f.p.pos};f.g.interruptCurrentSkill(f.p);f.g.flushTargetActionStops('post',66);assert.deepEqual(f.p.pos,pos);assert.equal(r.motion.inspect().entered,false);assert.equal(r.motion.inspect().eventEnded,true);assert.equal(f.p.cooldowns[2],0);assert.equal(f.view().earlyCooldownRequests,1);assert.equal(f.view().motionLeaves,0);
 const z=root(),current={x:-20000,y:0,z:-20000};z.motion.advance(198,current,{...current,y:500});const out=z.motion.stop(current);assert.equal(out.positionRequest,null);assert.equal(out.publication.value,true);assert.equal(z.motion.inspect().eventEnded,true);assert.equal(z.motion.stop(current).publication,null);
});

test('zero startup and zero drain leave immediate11018 pending until positive delivery, without a second CDStart',()=>{
 for(const entered of [false,true]){const f=fixture();if(entered)f.action(66);const r=f.active(),mana=f.p.mana;f.g.interruptCurrentSkill(f.p);f.action(0);assert.equal(r.ended,true);assert.equal(f.view().earlyCooldownRequests,0);assert.equal(f.g.arthurUltimateRefunds.length,1);assert.equal(f.view().cooldownStarts,entered?1:0);f.action(1);assert.equal(f.p.cooldowns[2],0);assert.equal(f.p.mana,mana);assert.equal(f.view().earlyCooldownRequests,1);assert.equal(f.g.arthurUltimateRefunds.length,0);assert.equal(f.view().cooldownStarts,entered?1:0);}
});

test('a reaction queued before the root visit cannot enter windup or start its cooldown',()=>{
 const f=fixture(false);f.g.enterCinderControl(f.incoming,f.p,0);assert.equal(f.g.castSkillFor(f.p,2,f.victim.pos),true);const r=f.active();f.action(1);assert.equal(r.ended,true);assert.equal(r.rootMs,0);assert.equal(r.entered,false);assert.equal(r.motion.inspect().entered,false);assert.equal(f.view().cooldownStarts,0);assert.equal(f.view().earlyCooldownRequests,1);assert.equal(f.view().pendingFields,0);assert.equal(f.g.isStunned(f.p),true);
});

test('silence admits slot3 delayed arbitration, survives first leave and stops only after950 with its field still active',()=>{
 const f=fixture();f.action(66);const r=f.active();silence(f);assert.equal(r.pendingAC,true);assert.equal(f.g.isSkillSilenced(f.p),true);for(let i=0;i<11;i++)f.action(66);assert.equal(r.rootMs,792);assert.equal(r.delayWindows[0].left,true);assert.equal(r.pendingAC,true);assert.equal(r.ended,false);assert.equal(f.view().reactionStops,0);assert.equal(f.view().pendingFields,1);
 f.action(158);assert.equal(r.rootMs,950);assert.equal(r.ended,false);f.action(1);assert.equal(r.ended,true);assert.equal(r.pendingAC,false);assert.equal(f.view().reactionStops,1);assert.equal(f.view().earlyCooldownRequests,0);assert.equal(f.view().pendingFields,1);assert.equal(f.view().cooldownStarts,1);assert.ok(f.p.cooldowns[2]>0);
});

test('postrelease root cleanup preserves accepted direct damage, field queries and newer control animation',()=>{
 const f=fixture();for(let i=0;i<6;i++)f.action(66);const r=f.active();assert.equal(f.view().directRequests,2);assert.equal(f.view().pendingFields,1);assert.equal(f.view().appliedImpactHurts,0);f.g.interruptCurrentSkill(f.p);f.p.animationName='Hit';f.p.animationSequence++;const sequence=f.p.animationSequence;f.g.flushTargetActionStops('post',66);
 assert.equal(r.ended,true);assert.equal(f.p.animationName,'Hit');assert.equal(f.p.animationSequence,sequence);f.action(66);assert.equal(f.view().appliedImpactHurts,1);assert.equal(f.view().fieldBirths,1);assert.equal(f.view().pendingFields,1);for(let i=0;i<15;i++)f.action(66);assert.ok(f.view().appliedFieldHurts>0);assert.ok(f.victim.hp<42000);assert.equal(f.view().earlyCooldownRequests,0);
});

test('newer accepted actions own the current producer; immunity and generation reset isolate old requests',()=>{
 const f=fixture();for(let i=0;i<15;i++)f.action(66);const r=f.active();f.g.basicAttack(f.p,f.victim);assert.equal(f.g.arthurUltimateBindings.get(f.p).current,false);f.g.interruptCurrentSkill(f.p,true);assert.equal(r.stopQueued,false);assert.equal(r.pendingAC,false);assert.equal(f.g.heroBasicOwners.has(f.p),false);
 const immune=fixture();immune.action(66);immune.p.immune=1;silence(immune);assert.equal(immune.active().pendingAC,false);assert.equal(immune.g.arthurSilence.presentation().admitted,0);
 const old=fixture();old.action(66);old.g.interruptCurrentSkill(old.p);old.action(0);old.g.resetArthurUltimateGeneration(old.p);old.action(1);assert.equal(old.view().earlyCooldownRequests,0);assert.equal(old.g.arthurUltimateBindings.has(old.p),false);assert.equal(old.g.arthurUltimateRefunds.length,0);
});

test('actual incoming charged Arthur silence is retained through first protection leave and cannot remove accepted effects',()=>{
 const f=fixture(),tick=()=>{f.g.updateNativeLogic(66);f.g.updateNativeActors(66);};assert.equal(f.g.castSkillFor(f.incoming,0,f.p.pos),true);f.g.basicAttack(f.incoming,f.p);const r=f.active();tick();assert.equal(r.rootMs,66);assert.equal(r.pendingAC,true);assert.equal(f.g.isSkillSilenced(f.p),true);
 for(let i=0;i<11;i++)tick();assert.equal(r.rootMs,792);assert.equal(r.pendingAC,true);assert.equal(r.ended,false);assert.equal(f.view().reactionStops,0);for(let i=0;i<3;i++)tick();assert.equal(r.rootMs,990);assert.equal(r.ended,true);assert.equal(f.view().reactionStops,1);assert.equal(f.view().earlyCooldownRequests,0);assert.equal(f.view().cooldownStarts,1);assert.equal(f.view().appliedImpactHurts,1);assert.ok(f.view().appliedFieldHurts>0);assert.equal(f.view().pendingFields,1);assert.equal(f.g.isStunned(f.p),false);
});
