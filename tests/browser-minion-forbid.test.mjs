import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {createHash} from 'node:crypto';
import {compileSimulation} from '../scripts/simulation.mjs';
const {SimulationSession,SimulationTimeline,replaySimulation,NATIVE_MINION_ATTACK_SLOTS}=await compileSimulation("export{SimulationSession}from'../tools/interaction/simulation-session';export{SimulationTimeline,replaySimulation}from'../tools/interaction/simulation-runner';export{NATIVE_MINION_ATTACK_SLOTS}from'./native-minion-attack-profile';");
const proof=JSON.parse(await readFile('public/reference/native-minion-behavior/forbid-admission.json','utf8'));
const sha=b=>createHash('sha256').update(b).digest('hex');
const config=(minionKey='166001:1')=>({scenario:'minion-basic',hero:'arthur',seed:42,rank:1,spinTarget:'hero',minionKey});
const receipt=s=>s.report().minions;
function prepare(key,layout='minion-target-near'){
 const s=new SimulationSession(config(key));s.command(layout);s.command('minion-ai-toggle');return s;
}
const forbid=s=>s.game.enterCinderControl(s.minions.target,s.minions.source,1);
test('Forbid admission retains exact source stages, dependencies, dispatch and named behavior metadata',async()=>{
 for(const d of proof.dependencies)assert.equal(sha(await readFile('public'+d.url)),d.sha256,d.url);
 for(const c of proof.code){const b=Buffer.from(c.bytesHex,'hex');assert.equal(b.length,c.length);assert.equal(sha(b),c.sha256);}
 assert.equal(proof.dispatch['0x4acea98'],'0x2d05574');assert.equal(proof.dispatch['0x4acf068'],'0x2d0ecb4');assert.equal(proof.dispatch['0x4b359c8'],'0x3685640');
 const table=await readFile('public/reference/native-jungle-combat/xml-method-crc-table.bin');
 for(const [name,binding]of Object.entries(proof.methodBindings)){
  let hash=0xffffffff;const bytes=Buffer.from(name);
  for(const byte of [...bytes,bytes.length])hash=(table.readUInt32LE(((hash^byte)&255)*4)^(hash>>>8))>>>0;
  assert.equal(binding.hash,hash,name);
 }
 assert.equal(proof.methodBindings.CanMove.sourceThunk.leafRva,'0x2d05574');assert.equal(proof.methodBindings.CanUseSkill.sourceThunk.leafRva,'0x2d0ecb4');
 const mode=proof.metadata.enums.find(e=>e.name==='ObjBehaviMode');assert.equal(mode.namespace,'CoreDef');
 for(const f of mode.fields)assert.equal(f.value,f.compressedByte&1?-(f.compressedByte>>1)-1:f.compressedByte>>1);
 assert.equal(mode.fields.find(f=>f.name==='Attack_Path').value,6);assert.equal(mode.fields.find(f=>f.name==='State_OutOfControl').value,25);
});
test('72 original counter/admission sessions preserve independent restrictions, nesting and neutral observer state',()=>{
 assert.equal(proof.fixtures.length,72);let observations=0;
 for(const f of proof.fixtures){let move=0,skill=0;
  for(const s of f.steps){
   move+=Number(['enter','move-enter'].includes(s.operation))-Number(['leave','move-leave'].includes(s.operation));
   skill+=Number(['enter','skill-enter'].includes(s.operation))-Number(['leave','skill-leave'].includes(s.operation));
   assert.equal(s.moveCounter,move);assert.equal(s.skillCounter,skill);
   assert.equal(s.canMove,move>0||f.rootGenerationValid&&!f.entityCanMove?2:1);
   assert.equal(s.canUseSkill,skill===0&&f.skillReady?1:2);
   assert.equal(s.behavior,6);assert.equal(s.previousBehavior,0);assert.equal(s.agentDisabled,0);assert.equal(s.refs,3);observations++;
  }
  assert.deepEqual(f.notifications,f.steps.filter(s=>['enter','move-enter','leave','move-leave'].includes(s.operation)).map(s=>({kind:1,entering:['enter','move-enter'].includes(s.operation),count:s.moveCounter})));
 }
 assert.equal(observations,312);
});
test('all23 normal keys keep their admitted decision clocks while142291 holds movement and new attacks',()=>{
 const keys=Object.keys(NATIVE_MINION_ATTACK_SLOTS).filter(k=>[10010,10012,100121].includes(NATIVE_MINION_ATTACK_SLOTS[k]));assert.equal(keys.length,23);
 for(const key of keys){
  const s=prepare(key),before={...s.minions.source.pos};forbid(s);s.advance(7);let r=receipt(s);
  assert.equal(r.ai.behavior.clock.currentD8,4,key);assert.equal(r.ai.behavior.targetId,r.targetId,key);assert.equal(r.attacks.accepted,0,key);assert.deepEqual(s.minions.source.pos,before,key);
  s.advance(8);r=receipt(s);assert.equal(r.ai.behavior.clock.currentD8,8,key);assert.equal(r.attacks.accepted,0,key);assert.equal(s.game.cinderControls.get(s.minions.source).blocksAbilities(),true,key);
  s.advance(1);assert.equal(s.game.cinderControls.get(s.minions.source)?.blocksAbilities()??false,false,key);assert.equal(receipt(s).ai.agent.treeStepped,false,key);assert.equal(receipt(s).attacks.accepted,0,key);
  s.advance(1);assert.equal(receipt(s).attacks.accepted,1,key);assert.equal(receipt(s).ai.behavior.clock.currentD8,9,key);
 }
});
test('an existing chase holds position under142291 then resumes on a skipped tree frame without losing its task',()=>{
 const s=prepare('166000:1','minion-target-pair');s.advance(8);assert.equal(receipt(s).ai.approachTargetId,receipt(s).targetId);
 const before={...s.minions.source.pos};forbid(s);s.advance(8);assert.deepEqual(s.minions.source.pos,before);assert.equal(receipt(s).ai.behavior.clock.currentD8,8);
 assert.equal(receipt(s).ai.approachTargetId,receipt(s).targetId);s.advance(7);
 assert.equal(receipt(s).ai.agent.treeStepped,true); // frame23 precedes the release at24.
 assert.deepEqual(s.minions.source.pos,before);s.advance(1);
 assert.equal(receipt(s).ai.agent.treeStepped,false);assert.notDeepEqual(s.minions.source.pos,before);assert.equal(receipt(s).ai.approachTargetId,receipt(s).targetId);
});
test('ForbidAbility does not erase an accepted wizard root or stop its independent release clock',()=>{
 const s=prepare();s.advance(7);const victim=receipt(s).ai.activeTargetId;forbid(s);s.advance(8);const r=receipt(s);
 assert.equal(r.ai.behavior.clock.currentD8,8);assert.equal(r.attacks.accepted,1);assert.equal(r.attacks.releases,1);assert.equal(r.attacks.cancelledRoots,0);assert.equal(r.ai.activeTargetId,victim);
});
test('replacing142291 keeps the new contribution active and does not reset the normal decision clock',()=>{
 const s=prepare();forbid(s);s.advance(7);forbid(s);assert.equal(s.game.cinderControls.get(s.minions.source).inspect().contributions,2);
 s.advance(8);assert.equal(s.game.cinderControls.get(s.minions.source).inspect().contributions,1);assert.equal(receipt(s).ai.behavior.clock.currentD8,8);assert.equal(receipt(s).attacks.accepted,0);
 s.advance(7);assert.equal(receipt(s).attacks.accepted,0);s.advance(1);assert.equal(receipt(s).attacks.accepted,1);
});
test('other control-state mappings keep their preceding qualification rather than inheriting142291 admission',()=>{
 const s=prepare();s.advance(7);forbid(s);s.minions.source.stun=1;s.advance(8);
 assert.equal(receipt(s).ai.behavior.clock.currentD8,4);assert.equal(receipt(s).ai.agent.lastFrame,7);
});
test('lab restriction records pending entry, exact Action lifetime, clock progress and release for portable replay',async()=>{
 const s=prepare();assert.equal(Object.hasOwn(receipt(s),'sourceRestriction'),false);s.command('minion-source-forbid');
 assert.equal(receipt(s).sourceRestriction.active,false);assert.equal(receipt(s).sourceRestriction.effects.length,1);
 assert.equal(SimulationSession.fromReplay(s.toReplay()).matched,true);s.advance(15);
 assert.equal(receipt(s).sourceRestriction.active,true);assert.equal(receipt(s).sourceRestriction.remainingActionMs,10);assert.equal(receipt(s).ai.behavior.clock.currentD8,8);assert.equal(receipt(s).attacks.accepted,0);
 s.advance(2);assert.equal(receipt(s).sourceRestriction.active,false);assert.equal(receipt(s).attacks.accepted,1);
 const options={signal:new AbortController().signal,now:()=>0,yieldControl:async()=>{}};
 const recipe=s.toReplay();assert.equal((await replaySimulation(recipe,options)).matched,true);const timeline=new SimulationTimeline(s);
 await timeline.seek(15,options);assert.equal(receipt(timeline.session).sourceRestriction.active,true);await timeline.seek(17,options);assert.deepEqual(timeline.session.toReplay(),recipe);
 await timeline.seek(15,options);timeline.command('minion-source-forbid');await timeline.seek(17,options);assert.equal(receipt(timeline.session).attacks.accepted,0);
 assert.equal(SimulationSession.fromReplay(timeline.session.toReplay()).matched,true);
 const siege=new SimulationSession(config('166002:1'));assert.match(siege.command('minion-source-forbid'),/qualified/);assert.equal(Object.hasOwn(receipt(siege),'sourceRestriction'),false);
});
