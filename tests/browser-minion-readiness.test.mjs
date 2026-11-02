import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {createHash} from 'node:crypto';
import {compileSimulation} from '../scripts/simulation.mjs';
const {SimulationSession,NATIVE_MINION_ATTACK_SLOTS,nativeBasicSkillCooldownMs}=await compileSimulation("export{SimulationSession}from'../tools/interaction/simulation-session';export{NATIVE_MINION_ATTACK_SLOTS}from'./native-minion-attack-profile';export{nativeBasicSkillCooldownMs}from'./native-basic-attack-cooldown';");
const proof=JSON.parse(await readFile('public/reference/native-minion-behavior/readiness.json','utf8'));
const config=(minionKey='166001:1')=>({scenario:'minion-basic',hero:'arthur',seed:42,rank:1,spinTarget:'hero',minionKey});
test('source readiness joins nine exact skill rows, original consumers and the separate clock/stop dependencies',async()=>{
 const sha=b=>createHash('sha256').update(b).digest('hex');
 for(const p of proof.dependencies)assert.equal(sha(await readFile('public'+p.url)),p.sha256,p.url);
 for(const p of proof.code){const b=Buffer.from(p.bytesHex,'hex');assert.equal(b.length,p.length);assert.equal(sha(b),p.sha256);}
 assert.equal(proof.sourceRows.length,9);
 for(const r of proof.sourceRows){const b=Buffer.from(r.bytesHex,'hex');assert.equal(b.length,1088);assert.equal(sha(b),r.sha256);assert.equal(b.readInt32LE(),r.skillId);
  for(const o of [0x60,0x89,0xc7])assert.equal(b[o],0);for(const o of [192,336,340])assert.equal(b.readInt32LE(o),0);
 }
 assert.equal(proof.dispatch['0x4ae9dc8'],'0x2faad1c');assert.equal(proof.dispatch['0x4a49ea0'],'0x22c3084');assert.equal(proof.dispatch['0x4ac6250'],'0x2c488b0');
});
test('110 whole-original GetCD executions establish zero only in the declared unmodified66ms profile',()=>{
 assert.equal(proof.cooldownFixtures.length,110);const source=proof.cooldownFixtures.filter(f=>f.baseOverride===null&&f.frameIntervalMs===66);assert.equal(source.length,108);
 for(const f of source){assert.equal(f.nativeCalculatedMs,0);assert.equal(nativeBasicSkillCooldownMs(0,f.effectiveAttackSpeedRaw,0,66),f.nativeCalculatedMs);assert.equal(f.propertyQueries.length,1);assert.equal(f.propertyQueries[0].argument1,1);}
 assert.equal(proof.cooldownFixtures.find(f=>f.frameIntervalMs===50).nativeCalculatedMs,50);
 assert.equal(proof.cooldownFixtures.find(f=>f.baseOverride===1000).nativeCalculatedMs,666);
});
test('340 complete readiness decisions preserve forbidden counters, active abort masks, ready/rank/rule/death gates and references',()=>{
 assert.equal(proof.readinessFixtures.length,68);let observations=0;
 for(const f of proof.readinessFixtures){const g=f.readinessInitialization;let trace=[];const traces=[];
  for(const call of g.calls){if(typeof call==='string')trace.push(call);else{assert.equal(call.slotRefs,3);traces.push({calls:trace,status:call.status});trace=[];}}
  assert.equal(traces.length,f.steps.length);
  for(const [i,s]of f.steps.entries()){
   const enabled=g.slotValid&&g.ready&&(g.rank>0||g.unlearned)&&g.battleRule&&g.mode!==1;
   const accepted=s.skillCounter===0&&enabled&&(!g.active||!g.activeValid||g.allowAbort||g.ignoreActiveOverride===1);
   assert.equal(s.canUseSkill,accepted?1:2);assert.equal(traces[i].status,s.canUseSkill);
   if(s.skillCounter>0)assert.deepEqual(traces[i].calls,[]);
   if(g.slotValid&&g.active&&g.activeValid&&!g.allowAbort&&g.ignoreActiveOverride!==1&&s.skillCounter===0)assert.deepEqual(traces[i].calls,['active-abort-query']);
   observations++;
  }
 }
 assert.equal(observations,340);
});
test('positive altered cooldown and ignore-active rows are explicit counterexamples to a universal root-only gate',()=>{
 const positive=proof.readinessFixtures.find(f=>f.readinessInitialization.remainingMs===50);assert.equal(positive.readinessInitialization.ready,false);assert.equal(positive.steps[0].canUseSkill,2);
 const override=proof.readinessFixtures.find(f=>f.readinessInitialization.ignoreActiveOverride===1);assert.equal(override.readinessInitialization.active,true);assert.equal(override.readinessInitialization.allowAbort,false);assert.equal(override.steps[0].canUseSkill,1);
});
test('all31 Game sources expose free, current-root and external-restriction gates without adding a cooldown clock',()=>{
 for(const key of Object.keys(NATIVE_MINION_ATTACK_SLOTS)){
  const s=new SimulationSession(config(key));assert.equal(s.minions.attackReadiness(),'ready',key);s.command('minion-attack');s.advance(1);assert.equal(s.minions.attackReadiness(),'active attack',key);
  s.game.enterCinderControl(s.minions.target,s.minions.source,0);assert.equal(s.minions.attackReadiness(),'active attack',key);s.advance(1);assert.equal(s.minions.attackReadiness(),'restricted',key);
  s.advance(15);assert.equal(s.minions.attackReadiness(),'ready',key);s.command('minion-source-die');assert.equal(s.minions.attackReadiness(),'source dead',key);
 }
});
test('skill readiness is independent of target range and of the next admitted AI frame',()=>{
 const s=new SimulationSession(config());s.command('minion-target-far');assert.equal(s.minions.attackReadiness(),'ready');s.command('minion-target-near');s.command('minion-ai-toggle');s.advance(7);s.command('minion-hero-attack');s.advance(6);
 assert.equal(s.minions.attackReadiness(),'restricted');s.advance(7);assert.equal(s.report().minions.ai.agent.treeStepped,false);assert.equal(s.minions.attackReadiness(),'ready');
 const before=s.fingerprint();for(let i=0;i<20;i++)s.minions.attackReadiness();assert.equal(s.fingerprint(),before);s.advance(1);assert.equal(s.minions.attackReadiness(),'active attack');assert.equal(SimulationSession.fromReplay(s.toReplay()).matched,true);
});
