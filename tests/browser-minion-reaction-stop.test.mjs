import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {createHash} from 'node:crypto';
import {compileSimulation} from '../scripts/simulation.mjs';
const m=await compileSimulation("export{SimulationSession}from'../tools/interaction/simulation-session';export{SimulationTimeline,replaySimulation}from'../tools/interaction/simulation-runner';export{NATIVE_MINION_ATTACK_SLOTS}from'./native-minion-attack-profile';export{BrowserHitControl}from'./browser-hit-control';export{BrowserAngelaS2Control}from'./browser-angela-s2-control';");
const proof=JSON.parse(await readFile('public/reference/native-minion-behavior/reaction-stop.json','utf8'));
const config=(minionKey='166001:1',hero='arthur')=>({scenario:'minion-basic',hero,seed:42,rank:1,spinTarget:'hero',minionKey});
const receipt=s=>s.report().minions;
const setup=()=>{const s=new m.SimulationSession(config());s.command('minion-target-near');s.command('minion-ai-toggle');s.advance(7);return s;};
test('reaction profiles bind ordered typed stops, shared Forbid fields, constructor defaults and seven root abort restrictions',async()=>{
 const sha=b=>createHash('sha256').update(b).digest('hex');
 for(const p of proof.dependencies)assert.equal(sha(await readFile('public'+p.url)),p.sha256,p.url);
 for(const c of proof.code){const b=Buffer.from(c.bytesHex,'hex');assert.equal(b.length,c.length);assert.equal(sha(b),c.sha256);}
 for(const [name,p]of Object.entries(proof.profiles)){
  assert.ok(p.stopTrack.index<p.forbidTrack.index);assert.equal(p.stopMove,true);assert.equal(p.stopSkill,name!=='cinder');assert.equal(p.delayedStop,name==='cinder');
  assert.equal(p.clearMove,['ordinary','spin'].includes(name));assert.equal(p.immediateMask,0);assert.equal(p.delayedMask,0);
 }
 assert.equal(proof.minionRootForbidTracks.length,7);
 for(const p of proof.minionRootForbidTracks){const fields=Object.fromEntries(p.track.events[0].properties.map(p=>[p.name,p.value]));assert.equal(fields.forbidSkillAbort,true);assert.equal(fields.delaySkillAbort,undefined);}
 assert.equal(proof.dispatch['0x4b35b68'],'0x3686920');assert.equal(proof.dispatch['0x4b35b78'],'0x368697c');
});
test('146 whole-original reaction stops preserve masks, handles, AD deferral and request-versus-drain ownership',()=>{
 assert.equal(proof.fixtures.length,146);
 for(const f of proof.fixtures){
  const s=f.input,valid=s.actorValid&&s.controllerValid,mask=s.stopSkill?s.mask:s.delayedMask;
  const selected=valid&&s.activeValid&&!(mask>0&&mask<0x80000000&&(mask>>>(s.activeSlot&31))&1);
  const deferred=selected&&s.delayedStop&&s.delayFlag,queued=selected&&!deferred&&s.contextValid&&s.actionValid;
  const events=f.afterRequest.events;
  assert.equal(events.includes('stop-move'),valid);assert.equal(events.includes('clear-move'),valid&&s.clearMove);
  assert.equal(events.some(e=>e==='stop-skill-request'||e==='delay-stop-skill-request'),selected);
  assert.equal(events.includes('queued'),queued);assert.equal(f.afterRequest.pendingAC,deferred);assert.equal(f.afterRequest.action231,queued);
  assert.equal(f.afterRequest.trackActive,true);assert.equal(f.afterDrain.events.includes('event-leave'),queued&&s.depth===0);
  assert.equal(f.defaultTemplate48Hex,'ffffffff00000000000000000100000000000000000000000000');
 }
});
test('entry stop callbacks run once at positive Action entry and ignore superseded zero-time contexts',()=>{
 let hits=0;const hit=new m.BrowserHitControl('x:1',0,500,()=>hits++);assert.equal(hits,0);hit.advance(0);hit.advance(66);hit.advance(434);assert.equal(hits,1);
 hit.advance(1);hit.flushStops();hit.advance(66);assert.equal(hits,1);
 const c=new m.BrowserAngelaS2Control('x:1',()=>hits++);c.apply(1,'a:1',0);c.apply(2,'b:1',0);assert.equal(hits,1);c.advance(66);c.flushStops();c.advance(66);assert.equal(hits,2);
});
test('all31 accepted slot0 roots stop at positive142291 entry without advancing later release/change ticks',()=>{
 for(const key of Object.keys(m.NATIVE_MINION_ATTACK_SLOTS)){
  const s=new m.SimulationSession(config(key));s.command('minion-attack');s.advance(1);const entry=s.game.minionRoots.get(s.minions.source);assert.ok(entry,key);
  const oldReplacement=s.game.minionReplacements.get(s.minions.source);s.game.enterCinderControl(s.minions.target,s.minions.source,0);
  assert.equal(s.game.minionRoots.get(s.minions.source),entry,key);s.advance(1);
  assert.equal(entry.action.ended,true,key);assert.equal(s.game.minionRoots.has(s.minions.source),false,key);assert.equal(receipt(s).attacks.cancelledRoots,1,key);
  assert.equal(s.game.minionReplacements.get(s.minions.source),oldReplacement,key);s.advance(35);assert.equal(receipt(s).attacks.releases,0,key);
 }
});
test('released wizard projectile retains its victim and installed replacement after its parent is interrupted',()=>{
 for(const stopFrame of [8,20]){
 const s=new m.SimulationSession(config('1660012:1'));s.command('minion-attack');s.advance(8);assert.equal(receipt(s).attacks.releases,1);
 s.command('minion-target-far');s.advance(stopFrame-8);
 const replacement=s.game.minionReplacements.get(s.minions.source)?.skillId,victim=s.minions.target.id;
 assert.equal(replacement,stopFrame===20?10022:undefined);s.command('minion-source-forbid');s.advance(1);assert.equal(receipt(s).attacks.cancelledRoots,1);
 assert.equal(s.game.projectiles.find(p=>p.nativeMinion)?.nativeMinion.targetId,victim);s.advance(40);
 assert.equal(receipt(s).attacks.releases,1);assert.equal(receipt(s).attacks.appliedHurts,1);assert.equal(receipt(s).targetHealth,10000-s.minions.source.attack);
 assert.equal(s.game.minionReplacements.get(s.minions.source)?.skillId,replacement);assert.equal(m.SimulationSession.fromReplay(s.toReplay()).matched,true);
 }
});
test('actual Arthur attack input cancels an unreleased minion root and its500ms reaction keeps the AI clock moving',async()=>{
 const s=setup();assert.equal(receipt(s).attacks.accepted,1);s.command('minion-hero-attack');assert.equal(receipt(s).heroAttack.pending,true);assert.equal(m.SimulationSession.fromReplay(s.toReplay()).matched,true);
 s.advance(5);assert.equal(receipt(s).attacks.cancelledRoots,0);s.advance(1);let r=receipt(s);
 assert.equal(r.sourceAnimation,'Hit');assert.equal(r.heroAttack.controls[0].currentMs,66);assert.equal(r.ai.behavior.clock.currentD8,7);assert.equal(r.attacks.cancelledRoots,1);assert.equal(r.attacks.releases,0);
 s.advance(6);r=receipt(s);assert.equal(r.heroAttack.controls[0].currentMs,462);assert.equal(r.ai.behavior.clock.currentD8,10);assert.equal(r.attacks.accepted,1);
 s.advance(1);assert.equal(receipt(s).heroAttack.controls.length,0);assert.equal(receipt(s).ai.agent.treeStepped,false);s.advance(1);assert.equal(receipt(s).attacks.accepted,2);assert.equal(receipt(s).targetHealth,10000);
 const recipe=s.toReplay(),options={signal:new AbortController().signal,now:()=>0,yieldControl:async()=>{}};assert.equal((await m.replaySimulation(recipe,options)).matched,true);
 const timeline=new m.SimulationTimeline(s);await timeline.seek(13,options);assert.equal(receipt(timeline.session).attacks.cancelledRoots,1);await timeline.seek(21,options);assert.deepEqual(timeline.session.toReplay(),recipe);
 await timeline.seek(7,options);timeline.command('minion-target-far');await timeline.seek(21,options);assert.equal(receipt(timeline.session).attacks.cancelledRoots,0);assert.equal(receipt(timeline.session).attacks.releases,1);assert.equal(m.SimulationSession.fromReplay(timeline.session.toReplay()).matched,true);
});
test('actual charged attack and Whirling Strike deliver the same selected minion stop before their restrictions',()=>{
 for(const skill of [0,1]){
  const s=setup(),g=s.game;g.player.skillRanks[skill]=1;assert.equal(g.castSkill(skill),true);
  if(skill===0)s.command('minion-hero-attack');
  let found=false;
  for(let i=0;i<35;i++){s.advance(1);const d=g.renderState();if(skill===0?d.arthurBasic.controls.some(c=>c.targetId===s.minions.source.id&&c.combineId===166100):d.arthurSpin.controls.some(c=>c.targetId===s.minions.source.id)){found=true;break;}}
  assert.equal(found,true,'skill'+skill);assert.equal(receipt(s).attacks.cancelledRoots,1);assert.equal(receipt(s).ai.activeTargetId,null);
  const clock=receipt(s).ai.behavior.clock.currentD8;s.advance(2);assert.ok(receipt(s).ai.behavior.clock.currentD8>clock,'skill'+skill);
 }
});
test('the existing Game immunity gate rejects the reaction without stopping a living accepted minion root',()=>{
 const s=setup();s.minions.source.immune=2;s.command('minion-hero-attack');s.advance(6);
 assert.equal(receipt(s).heroAttack.controls.length,0);assert.equal(receipt(s).attacks.cancelledRoots,0);assert.ok(receipt(s).sourceHealth<s.minions.source.maxHp);
 s.advance(1);assert.equal(receipt(s).attacks.releases,1);
});
test('an actual Angela S2 projectile hit delivers its stop through the minion control receiver',()=>{
 const s=new m.SimulationSession(config('166001:1','angela'));s.command('minion-target-near');s.command('minion-ai-toggle');s.advance(7);
 s.game.player.skillRanks[1]=1;assert.equal(s.game.castSkill(1),true);let control;
 for(let i=0;i<25&&!control;i++){s.advance(1);control=s.game.cinderControls.get(s.minions.source);}
 assert.ok(control?.blocksAbilities());assert.equal(control.inspect().effects[0].currentMs,66);assert.equal(receipt(s).attacks.cancelledRoots,1);assert.equal(receipt(s).ai.activeTargetId,null);
 const clock=receipt(s).ai.behavior.clock.currentD8;s.advance(2);assert.ok(receipt(s).ai.behavior.clock.currentD8>clock);
});
