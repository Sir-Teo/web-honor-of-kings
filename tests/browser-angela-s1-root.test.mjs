import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {createHash} from 'node:crypto';
import {compileSimulation} from '../scripts/simulation.mjs';
const {Game,sourceToSimulation,createBrowserAngelaCastRoot,advanceBrowserAngelaCastRoot,requestBrowserAngelaCastRootStop,NATIVE_ANGELA_S1_ROOT_SOURCE,createNativeAngelaProjectile,SimulationSession}=await compileSimulation("export{Game}from'./game';export{sourceToSimulation}from'./native-layout';export*from'./browser-angela-cast-root';export*from'./native-angela-s1-root-profile';export{createNativeAngelaProjectile}from'./native-angela-projectile';export{SimulationSession}from'../tools/interaction/simulation-session';");
const point=(x,z=0)=>sourceToSimulation({x:-20+x/1000,z:-20+z/1000});
function fixture(start=true){
 const g=new Game('angela'),p=g.player;g.units=[p];p.pos=point(0);p.nativeElevation=0;p.hp=p.maxHp=p.mana=p.maxMana=10000;p.power=0;p.attack=333;p.armor=0;p.skillRanks=[1,1,1];
 g.waveScheduler={update:()=>[],nextBatchSeconds:Infinity};g.jungleCamps.advanceTo=()=>[];g.updatePlayer=g.updateBot=g.advanceHeroRegeneration=g.advanceManaRegeneration=g.deliverArthurPassive=g.advanceArthurPassiveActions=()=>{};
 const victim=g.createUnit('hero','red',point(6000),{heroId:'angela',hp:50000,maxHp:50000,armor:0,magicArmor:0});
 const incoming=g.createUnit('hero','red',point(0,3000),{heroId:'arthur',hp:50000,maxHp:50000,attack:333,mana:10000,maxMana:10000,skillRanks:[1,1,1]});
 if(start)assert.equal(g.castSkillFor(p,0,victim.pos),true);
 return{g,p,victim,incoming,active:()=>g.angelaCastBindings.get(p)?.cast.root,action:ms=>g.advanceActions(ms/1000,ms,false),view:()=>g.renderState().angelaS1Root};
}

test('exact14210 parent binds ordinary row, five default-false children and CD12 on slot1',async()=>{
 const raw=await readFile('public'+NATIVE_ANGELA_S1_ROOT_SOURCE.url),p=JSON.parse(raw),sha=b=>createHash('sha256').update(b).digest('hex');
 assert.equal(sha(raw),NATIVE_ANGELA_S1_ROOT_SOURCE.sha256);const row=Buffer.from(p.skillRow.bytesHex,'hex');assert.equal(row.readInt32LE(),14210);assert.equal(row[0x60],0);assert.equal(sha(row),p.skillRow.sha256);assert.equal(p.skillRow.resolvedPrefab.text,p.root.logicalPath);
 const get=i=>p.root.tracks.find(t=>t.index===i),fields=t=>Object.fromEntries(t.events[0].properties.map(p=>[p.name,p.value]));
 assert.equal(p.root.declaredDurationMs,1066);assert.equal(get(2).events[0].durationMs,350);assert.equal(fields(get(2)).delaySkillAbort,true);assert.equal(fields(get(2)).bNoDelaySkillAbortWhenLeave,undefined);
 for(let i=7;i<=11;i++){assert.equal(get(i).events[0].startMs,0);assert.equal(fields(get(i)).bAgeImmeExcute,undefined);assert.ok(fields(get(i)).ActionName.endsWith('s1b'+(i-6)));}
 assert.deepEqual(fields(get(12)),{targetId:0});assert.equal(p.profile.contextSlot,1);assert.equal(p.root.tracks.every(t=>t.eventFlags9===0),true);
 for(const d of p.dependencies)assert.equal(sha(await readFile('public'+d.url)),d.sha256,d.url);
});

test('S1 root waits at0, emits once after0, drains delayed AC after350 and retains exact1066',()=>{
 const r=createBrowserAngelaCastRoot(14210,{numerator:1n,denominator:1n}),step=ms=>advanceBrowserAngelaCastRoot(r,ms);
 assert.deepEqual(step(0),{firstPositive:false,releaseRequested:false,movementForbidden:false});assert.equal(step(1).releaseRequested,true);assert.equal(requestBrowserAngelaCastRootStop(r,true),'deferred');assert.equal(step(349).movementForbidden,true);assert.equal(r.stopQueued,false);assert.equal(step(1).releaseRequested,false);assert.equal(r.stopQueued,true);assert.equal(r.pendingAC,false);
 const natural=createBrowserAngelaCastRoot(14210,{numerator:1n,denominator:1n});advanceBrowserAngelaCastRoot(natural,1000);advanceBrowserAngelaCastRoot(natural,66);assert.equal(natural.ended,false);advanceBrowserAngelaCastRoot(natural,1);assert.equal(natural.rootMs,1066);assert.equal(natural.ended,true);
 const slow=createBrowserAngelaCastRoot(14210,{numerator:1n,denominator:3n});advanceBrowserAngelaCastRoot(slow,1);assert.equal(slow.entered,false);assert.equal(advanceBrowserAngelaCastRoot(slow,3).firstPositive,true);
});

test('Game root owns pose/CD and queues five children before any visible actor or child update',()=>{
 const f=fixture(),sequence=f.p.animationSequence,mana=f.p.mana;assert.equal(f.p.forbidMove,0);assert.equal(f.g.heroCooldownReady(f.p,0),false);assert.equal(f.g.projectiles.length,0);f.g.advanceHeroCooldownActions(66);assert.equal(f.p.cooldowns[0],0);f.action(0);assert.equal(f.p.animationSequence,sequence);assert.equal(f.view().children.length,0);
 f.action(66);assert.equal(f.p.animationName,'Spell1');assert.equal(f.view().cooldownStarts,1);assert.equal(f.view().releases,1);assert.deepEqual(f.view().children.map(c=>c.childIndex),[0,1,2,3,4]);assert.equal(f.g.projectiles.length,0);assert.equal(f.g.sceneState().projectiles.length,0);assert.equal(f.g.moveSpeed(f.p),0);assert.equal(f.g.isStunned(f.p),false);assert.equal(f.p.mana,mana);
 f.action(0);assert.equal(f.g.projectiles.length,0);assert.equal(f.view().children.length,5);f.action(37);assert.equal(f.view().children.length,0);assert.equal(f.view().births,5);assert.deepEqual(f.g.projectiles.map(p=>p.nativeMotion.requestedTimeMs),[37,37,37,37,37]);assert.equal(f.view().cooldownStarts,1);
});

test('non-immediate children use admitted live actor0 birth pose while preserving copied target',()=>{
 const f=fixture();f.action(330);assert.equal(f.g.projectiles.length,0);const target={...f.view().children[0].targetRaw};
 f.p.pos=point(2000,4000);f.p.nativeElevation=2;f.p.heading=Math.PI/2;f.victim.pos=point(15000);const pose=f.g.nativeSpellPose(f.p);
 f.action(66);assert.equal(f.view().births,5);for(const [i,p]of f.g.projectiles.entries()){
  const expected=createNativeAngelaProjectile(i,pose.positionRaw,pose.forwardRaw,target);assert.deepEqual(p.nativeMotion.positionRaw,expected.positionRaw);assert.deepEqual(p.nativeMotion.forwardRaw,pose.forwardRaw);assert.deepEqual(p.nativeMotion.resolvedTargetRaw,target);assert.equal(p.nativeMotion.requestedTimeMs,66);assert.equal(p.nativeMotion.velocityRaw,13000);
 }
 f.action(134);assert.equal(f.g.projectiles[0].nativeMotion.requestedTimeMs,200);assert.ok(f.g.projectiles[0].nativeMotion.storedDestinationRaw);assert.deepEqual(f.g.projectiles[0].nativeMotion.resolvedTargetRaw,target);
});

test('pre-start stop clears only pending Q, refunds no mana and never creates children',()=>{
 const f=fixture(),r=f.active(),mana=f.p.mana;assert.equal(f.g.castSkillFor(f.p,1,f.victim.pos),true);requestBrowserAngelaCastRootStop(r,false);f.action(66);assert.equal(r.ended,true);assert.equal(r.rootMs,0);assert.equal(f.view().interrupted,1);assert.equal(f.view().cooldownStarts,0);assert.equal(f.view().children.length,0);assert.equal(f.p.cooldowns[0],0);assert.equal(f.g.heroCooldownReady(f.p,0),true);assert.equal(f.g.heroCooldownReady(f.p,1),false);assert.ok(f.p.mana<mana);assert.equal(f.p.animationName,'Spell2');
 const single=fixture(),spent=single.p.mana;single.g.interruptCurrentSkill(single.p);single.action(66);assert.equal(single.p.mana,spent);assert.equal(single.g.projectiles.length,0);
});

test('parent stop preserves accepted pending children and later initialized missiles',()=>{
 const f=fixture();f.action(66);const cooldown=f.p.cooldowns[0];f.g.interruptCurrentSkill(f.p);f.g.flushTargetActionStops('post');assert.equal(f.view().casts.length,0);assert.equal(f.view().children.length,5);assert.equal(f.p.animationName,'');assert.equal(f.p.cooldowns[0],cooldown);f.action(66);assert.equal(f.view().births,5);assert.equal(f.g.projectiles[0].nativeMotion.requestedTimeMs,66);for(let i=0;i<12;i++)f.action(66);assert.ok(f.victim.hp<50000);assert.equal(f.view().releases,1);assert.equal(f.view().cooldownStarts,1);assert.equal(f.g.heroCooldownManager(f.p).inspect().delivered11018,0);
 const initialized=fixture();initialized.action(66);initialized.action(66);const child=initialized.g.projectiles[0];initialized.g.interruptCurrentSkill(initialized.p);initialized.action(1);assert.equal(child.nativeMotion.requestedTimeMs,67);assert.equal(initialized.view().casts.length,0);
});

test('actual charged Arthur silence addresses slot1 and drains after350 without revoking children',()=>{
 const f=fixture(),r=f.active(),tick=()=>{f.g.updateNativeLogic(66);f.g.updateNativeActors(66);};assert.equal(f.g.castSkillFor(f.incoming,0,f.p.pos),true);f.g.basicAttack(f.incoming,f.p);tick();assert.equal(r.rootMs,66);assert.equal(r.pendingAC,true);assert.equal(f.g.isSkillSilenced(f.p),true);assert.equal(f.view().children.length,5);assert.equal(f.view().births,0);tick();assert.equal(f.view().births,5);assert.equal(f.g.projectiles[0].nativeMotion.requestedTimeMs,66);for(let i=0;i<4;i++)tick();assert.equal(r.rootMs,396);assert.equal(r.ended,true);assert.equal(r.pendingAC,false);assert.equal(f.view().interrupted,1);assert.equal(f.view().cooldownStarts,1);assert.ok(f.p.cooldowns[0]>0);for(let i=0;i<12;i++)tick();assert.ok(f.incoming.hp<50000||f.victim.hp<50000);
});

test('own movement ends after350; natural parent completion cannot clear a newer pose',()=>{
 const f=fixture();f.action(350);assert.equal(f.g.moveSpeed(f.p),0);f.action(1);assert.ok(f.g.moveSpeed(f.p)>0);f.p.forbidMove=1;f.p.animationName='Hit';f.p.animationSequence++;const sequence=f.p.animationSequence;f.action(715);assert.equal(f.active().rootMs,1066);assert.equal(f.active().ended,false);f.action(1);assert.equal(f.active().ended,true);assert.equal(f.view().completed,1);assert.equal(f.p.animationName,'Hit');assert.equal(f.p.animationSequence,sequence);assert.equal(f.p.forbidMove,1);
});

test('new current contexts, immunity and other caster roots do not share interruption ownership',()=>{
 const f=fixture();f.action(351);const old=f.active();assert.equal(f.g.castSkillFor(f.p,1,f.victim.pos),true);f.g.interruptCurrentSkill(f.p,true);assert.equal(old.pendingAC,false);assert.equal(f.active().stopQueued,true);
 const immune=fixture();immune.action(66);immune.p.immune=1;immune.g.arthurPendingRootCommands.push({source:immune.incoming.id,target:immune.p.id,combineId:166190,route:'direct'});immune.g.advanceArthurChargedPrimary(66);assert.equal(immune.active().pendingAC,false);assert.equal(immune.g.arthurSilence.presentation().admitted,0);
 const pair=fixture(),ally=pair.g.createUnit('hero','blue',point(0,-3000),{heroId:'angela',hp:10000,maxHp:10000,mana:10000,maxMana:10000,skillRanks:[1,1,1]});assert.equal(pair.g.castSkillFor(ally,0,pair.victim.pos),true);pair.action(66);const other=pair.g.angelaCastBindings.get(ally).cast.root;pair.g.interruptCurrentSkill(pair.p);pair.g.flushTargetActionStops('post');assert.equal(other.ended,false);assert.equal(pair.view().children.length,10);pair.g.resetAngelaCastGeneration(ally);assert.equal(other.ended,true);assert.equal(pair.view().children.length,10);
});

test('owner loss cancels only parents; selected child actor resolver distinguishes absent from dead',()=>{
 const early=fixture();early.p.dead=true;early.action(66);assert.equal(early.view().cancelled,1);assert.equal(early.view().children.length,0);assert.equal(early.p.cooldowns[0],0);
 const dead=fixture();dead.action(66);dead.p.dead=true;dead.action(66);assert.equal(dead.view().cancelled,1);assert.equal(dead.view().births,5);assert.equal(dead.g.projectiles[0].nativeMotion.requestedTimeMs,66);
 const absent=fixture();absent.action(66);absent.g.units=absent.g.units.filter(u=>u!==absent.p);absent.action(66);assert.equal(absent.view().missingSources,5);assert.equal(absent.view().births,0);assert.equal(absent.g.projectiles.length,0);
});

test('portable S1 command fingerprints pending children, replays exact state and rejects other scenes',()=>{
 const config={scenario:'angela-s2',hero:'arthur',seed:42,rank:1,spinTarget:'hero'},s=new SimulationSession(config);assert.equal(JSON.parse(s.fingerprint()).angelaS1Root,undefined);assert.match(s.command('cast-s1'),/accepted/);s.advance(1);const pending=JSON.parse(s.fingerprint()).angelaS1Root;assert.equal(pending.children.length,5);assert.equal(pending.births,0);assert.equal(SimulationSession.fromReplay(s.toReplay()).matched,true);s.advance(1);assert.equal(JSON.parse(s.fingerprint()).angelaS1Root.births,5);assert.equal(SimulationSession.fromReplay(s.toReplay()).matched,true);assert.throws(()=>new SimulationSession({...config,scenario:'hou-yi-s2'}).command('cast-s1'),/belong/);
});
