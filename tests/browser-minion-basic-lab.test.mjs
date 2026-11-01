import test from'node:test';
import assert from'node:assert/strict';
import{compileSimulation}from'../scripts/simulation.mjs';
const{SimulationSession,validateReplay,SimulationTimeline,replaySimulation,NATIVE_MINION_ATTACK_SLOTS,nativeMinionStats,configuredMinionAttack,NATIVE_WAVE_PROFILE,sourceToSimulation}=await compileSimulation(
 "export{SimulationSession,validateReplay}from'../tools/interaction/simulation-session';export{SimulationTimeline,replaySimulation}from'../tools/interaction/simulation-runner';export{NATIVE_MINION_ATTACK_SLOTS}from'./native-minion-attack-profile';export{nativeMinionStats}from'./native-minion-stats';export{configuredMinionAttack}from'./browser-minion-attack';export{NATIVE_WAVE_PROFILE}from'./native-wave-profile';export{sourceToSimulation}from'./native-layout';");
const config=(minionKey='166000:1',hero='arthur')=>({scenario:'minion-basic',hero,seed:42,rank:1,spinTarget:'hero',minionKey});
const options=()=>({signal:new AbortController().signal,now:()=>0,yieldControl:async()=>{}});
const receipt=s=>s.report().minions;

test('all31 minion lab sources keep source combat stats and deliver a single deferred attack through paired Game phases',()=>{
 for(const key of Object.keys(NATIVE_MINION_ATTACK_SLOTS)){
  const s=new SimulationSession(config(key)),stats=nativeMinionStats(key,0);assert.equal(s.game.units.length,2);
  assert.equal(s.minions.source.attack,stats.attack);assert.equal(s.minions.source.hp,stats.maxHp);assert.equal(receipt(s).targetHealth,10000);
  s.command('minion-attack');assert.equal(receipt(s).attackPending,true);s.advance(1);
  assert.equal(receipt(s).targetHealth,10000);assert.equal(receipt(s).attacks.roots[0].rootMs,0);assert.equal(receipt(s).attackPending,false);
  s.advance(40);assert.equal(receipt(s).attacks.appliedHurts,1);assert.equal(receipt(s).targetHealth,10000-stats.attack);
  assert.equal(s.report().nativePhases.logicFrames,s.report().nativePhases.actorFrames);assert.equal(SimulationSession.fromReplay(s.toReplay()).matched,true);
 }
});
test('all three prepared hero receivers stay stationary and respect search admission before accepting a source request',()=>{
 for(const hero of ['arthur','angela','hou-yi']){
  const s=new SimulationSession(config('166001:1',hero));s.command('minion-target-far');s.command('minion-attack');s.advance(5);
  assert.equal(receipt(s).attacks.accepted,0);assert.equal(receipt(s).attackPending,false);assert.equal(receipt(s).targetHealth,10000);
  s.command('minion-target-near');const pos={...s.minions.target.pos};s.command('minion-attack');s.advance(30);
  assert.equal(receipt(s).attacks.accepted,1);assert.equal(receipt(s).attacks.appliedHurts,1);assert.deepEqual(s.minions.target.pos,pos);
 }
});
test('repeated requests preserve wizard cycle, changing range and recovery instead of resetting active roots',()=>{
 const s=new SimulationSession(config('1660012:1'));assert.equal(receipt(s).searchRangeRaw,6000);s.command('minion-auto-attack');s.advance(1);
 for(const id of [100121,10022,10023,10012]){assert.equal(receipt(s).attacks.roots[0].skillId,id);s.advance(20);}
 assert.equal(receipt(s).searchRangeRaw,7000);s.command('minion-auto-attack');s.advance(100);
 assert.equal(receipt(s).autoAttack,false);assert.equal(receipt(s).selectedSkillId,10012);assert.equal(receipt(s).replacement.remainingMs,null);
 assert.equal(SimulationSession.fromReplay(s.toReplay()).matched,true);
});
test('source death before release cancels; death after release lets the accepted projectile finish after corpse removal',()=>{
 const early=new SimulationSession(config('166001:1'));early.command('minion-attack');early.advance(2);early.command('minion-source-die');early.advance(40);
 assert.equal(receipt(early).attacks.releases,0);assert.equal(receipt(early).attacks.cancelledRoots,1);assert.equal(receipt(early).targetHealth,10000);
 const late=new SimulationSession(config('166001:1'));late.command('minion-attack');late.advance(8);assert.equal(receipt(late).attacks.releases,1);
 late.command('minion-source-die');late.advance(40);assert.equal(receipt(late).attacks.appliedHurts,1);assert.equal(late.game.units.includes(late.minions.source),false);
 assert.equal(SimulationSession.fromReplay(late.toReplay()).matched,true);
});
test('moving or killing a released projectile victim exercises the stable accepted ID without inventing a replacement',()=>{
 const moving=new SimulationSession(config('166001:1'));moving.command('minion-attack');moving.advance(8);moving.command('minion-target-far');moving.advance(70);
 assert.equal(receipt(moving).attacks.impacts,1);assert.equal(receipt(moving).attacks.appliedHurts,1);
 const dead=new SimulationSession(config('166001:1'));dead.command('minion-attack');dead.advance(8);dead.command('minion-target-die');dead.advance(30);
 assert.equal(receipt(dead).attacks.impacts,0);assert.equal(receipt(dead).attacks.appliedHurts,0);assert.equal(receipt(dead).targetDead,true);
 assert.equal(SimulationSession.fromReplay(dead.toReplay()).matched,true);
});
test('queued requests, selected unit, recovery timer and deaths survive replay, rewind and branching',async()=>{
 const s=new SimulationSession(config('1660012:1'));s.command('minion-auto-attack');s.advance(20);s.command('minion-target-far');s.advance(80);
 const recipe=s.toReplay();assert.equal((await replaySimulation(recipe,options())).matched,true);
 const timeline=new SimulationTimeline(s);await timeline.seek(0,options());assert.equal(receipt(timeline.session).autoAttack,true);
 await timeline.seek(100,options());assert.deepEqual(timeline.session.toReplay(),recipe);
 await timeline.seek(20,options());timeline.command('minion-source-die');await timeline.seek(100,options());assert.equal(receipt(timeline.session).sourceDead,true);
 assert.equal(SimulationSession.fromReplay(timeline.session.toReplay()).matched,true);
 const pending=new SimulationSession(config());pending.command('minion-attack');const restored=SimulationSession.fromReplay(pending.toReplay());assert.equal(restored.matched,true);
 pending.advance(30);restored.session.advance(30);assert.equal(restored.session.fingerprint(),pending.fingerprint());
});
test('minion setup rejects unknown and prototype keys, scopes commands and preserves prior replay config shapes',()=>{
 for(const key of ['no-such-unit','__proto__','constructor','toString']){assert.equal(configuredMinionAttack(key),undefined);assert.throws(()=>new SimulationSession(config(key)),/Unknown lane-minion/);}
 const old=new SimulationSession({...config(),scenario:'world'});assert.equal(Object.hasOwn(old.config,'minionKey'),false);assert.equal(Object.hasOwn(JSON.parse(old.fingerprint()),'minions'),false);
 const bad=old.inputReplay();bad.commands=[{frame:0,kind:'minion-attack'}];assert.throws(()=>validateReplay(bad),/does not belong/);
 assert.throws(()=>new SimulationSession(config()).command('siege-attack'),/does not belong/);
});
test('two prepared targets exercise real raw-nearest bot choice and source approach for every normal key',()=>{
 const normalKeys=Object.keys(NATIVE_MINION_ATTACK_SLOTS).filter(k=>[10010,10012,100121].includes(NATIVE_MINION_ATTACK_SLOTS[k]));assert.equal(normalKeys.length,23);
 for(const key of normalKeys){
  const s=new SimulationSession(config(key));s.command('minion-target-pair');let r=receipt(s);assert.equal(r.ai.enabled,false);assert.equal(r.ai.targets.length,2);
  assert.equal(r.ai.nextCandidateId,r.targetId);assert.deepEqual(r.ai.targets.map(t=>t.distanceSquared),[6000**2,6500**2]);
  const before={...s.minions.source.pos};s.command('minion-ai-toggle');s.advance(6);
  assert.deepEqual(s.minions.source.pos,before);assert.equal(receipt(s).attacks.accepted,0);s.advance(1);r=receipt(s);
  if(NATIVE_MINION_ATTACK_SLOTS[key]===10010){assert.equal(r.attacks.accepted,0);assert.notDeepEqual(s.minions.source.pos,before);}
  else{assert.equal(r.attacks.accepted,1);assert.equal(r.ai.activeTargetId,r.targetId);assert.deepEqual(s.minions.source.pos,before);}
  s.advance(60);assert.ok(receipt(s).attacks.appliedHurts>0,key);assert.equal(SimulationSession.fromReplay(s.toReplay()).matched,true,key);
 }
});
test('normal source sight boundary placement excludes both prepared targets without changing accepted Actions',()=>{
 for(const key of ['166000:1','166001:1']){
  const s=new SimulationSession(config(key));s.command('minion-target-boundary');let r=receipt(s);assert.equal(r.ai.nextCandidateId,null);
  assert.deepEqual(r.ai.targets.map(t=>t.distanceSquared),[r.ai.sightRaw**2,(r.ai.sightRaw+1000)**2]);
  s.command('minion-ai-toggle');s.advance(2);assert.equal(receipt(s).attacks.accepted,0);
  s.command('minion-target-near');s.advance(5);r=receipt(s);assert.equal(r.attacks.accepted,1);const id=r.ai.activeTargetId;
  s.command('minion-ai-toggle');s.command('minion-target-boundary');r=receipt(s);assert.equal(r.ai.nextCandidateId,null);assert.equal(r.ai.activeTargetId,id);
  s.advance(60);assert.equal(receipt(s).attacks.accepted,1);assert.equal(receipt(s).attacks.impacts,key==='166001:1'?1:0);
  assert.equal(SimulationSession.fromReplay(s.toReplay()).matched,true);
 }
});
test('melee chase identity, inclusive sight resumption and target loss replay through paired Game phases',async()=>{
 const s=new SimulationSession(config('166000:1'));s.command('minion-target-pair');s.command('minion-ai-toggle');s.advance(7);
 assert.equal(receipt(s).ai.approachTargetId,receipt(s).targetId);assert.equal(receipt(s).attacks.accepted,0);
 s.advance(1);s.command('minion-target-boundary');assert.equal(receipt(s).ai.nextCandidateId,null);s.advance(1);
 assert.equal(receipt(s).ai.approachTargetId,receipt(s).targetId);
 s.command('minion-target-far');s.advance(1);assert.equal(receipt(s).ai.approachTargetId,receipt(s).targetId);assert.equal(receipt(s).ai.agent.treeStepped,false);
 s.advance(1);assert.equal(Object.hasOwn(receipt(s).ai,'approachTargetId'),false);assert.equal(receipt(s).attacks.accepted,0);
 s.command('minion-target-near');s.advance(15);assert.equal(receipt(s).attacks.accepted,1);assert.equal(receipt(s).attacks.appliedHurts,1);
 const recipe=s.toReplay();assert.equal((await replaySimulation(recipe,options())).matched,true);
 const timeline=new SimulationTimeline(s);await timeline.seek(9,options());assert.equal(receipt(timeline.session).ai.approachTargetId,receipt(timeline.session).targetId);
 await timeline.seek(26,options());assert.deepEqual(timeline.session.toReplay(),recipe);
});
test('real bot retargets the second living receiver after target death, while stopping AI preserves accepted flight',()=>{
 const s=new SimulationSession(config('166001:1'));s.command('minion-target-pair');s.command('minion-ai-toggle');s.advance(14);
 assert.equal(receipt(s).attacks.releases,1);s.command('minion-ai-toggle');s.advance(30);assert.equal(receipt(s).ai.enabled,false);assert.equal(receipt(s).attacks.appliedHurts,1);
 s.command('minion-target-die');s.command('minion-ai-toggle');s.advance(70);const r=receipt(s);
 assert.equal(r.targetDead,true);assert.equal(r.ai.nextCandidateId,r.ai.targets[1].id);assert.ok(r.ai.targets[1].health<10000);assert.ok(r.attacks.accepted>1);
 assert.equal(SimulationSession.fromReplay(s.toReplay()).matched,true);
});
test('AI controls reuse the rival, preserve manual recipes and keep siege selection qualification explicit',()=>{
 const s=new SimulationSession(config('166001:1'));assert.equal(Object.hasOwn(receipt(s),'ai'),false);
 for(let i=0;i<4;i++)s.command('minion-target-pair');assert.equal(s.game.units.length,3);
 s.command('minion-ai-toggle');s.command('minion-attack');assert.equal(receipt(s).ai.enabled,false);assert.equal(receipt(s).attackPending,true);
 s.command('minion-ai-toggle');assert.equal(receipt(s).attackPending,false);assert.equal(receipt(s).autoAttack,false);
 const siege=new SimulationSession(config('166002:1'));assert.match(siege.command('minion-target-boundary'),/provisional/);assert.equal(siege.game.units.length,2);
 siege.command('minion-target-pair');assert.equal(receipt(siege).ai.sightRaw,null);siege.command('minion-ai-toggle');siege.advance(1);
 assert.equal(receipt(siege).ai.activeTargetId,receipt(siege).ai.targets[1].id);assert.equal(SimulationSession.fromReplay(siege.toReplay()).matched,true);
});
test('two-target AI recipes replay, rewind and branch through the shared browser and CLI driver',async()=>{
 const s=new SimulationSession(config('166001:1'));s.command('minion-target-pair');s.command('minion-ai-toggle');s.advance(20);s.command('minion-target-boundary');s.advance(30);
 const recipe=s.toReplay();assert.equal((await replaySimulation(recipe,options())).matched,true);const timeline=new SimulationTimeline(s);
 await timeline.seek(0,options());assert.equal(receipt(timeline.session).ai.enabled,true);await timeline.seek(50,options());assert.deepEqual(timeline.session.toReplay(),recipe);
 await timeline.seek(20,options());timeline.command('minion-target-near');await timeline.seek(50,options());assert.ok(receipt(timeline.session).attacks.appliedHurts>receipt(s).attacks.appliedHurts);
 assert.equal(SimulationSession.fromReplay(timeline.session.toReplay()).matched,true);
 const bad=new SimulationSession({...config(),scenario:'world'}).inputReplay();bad.commands=[{frame:0,kind:'minion-ai-toggle'}];assert.throws(()=>validateReplay(bad),/does not belong/);
});
test('all31 lab units follow the authored red top route through the actual bot and two-stage waypoint getter',()=>{
 const profile=NATIVE_WAVE_PROFILE.red.top;
 for(const key of Object.keys(NATIVE_MINION_ATTACK_SLOTS)){
  const s=new SimulationSession(config(key));assert.equal(Object.hasOwn(receipt(s),'route'),false);s.command('minion-follow-route');let r=receipt(s);
  assert.deepEqual(s.minions.source.pos,sourceToSimulation(profile.spawnAnchor));assert.deepEqual(s.minions.source.routePoints,profile.routePoints.map(sourceToSimulation));
  assert.equal(r.route.attackRouteId,profile.routeId);assert.equal(r.route.waypointIndex,0);assert.equal(r.ai.enabled,true);assert.equal(r.ai.nextCandidateId,null);
  const actors=s.game.units.length,normal=[10010,10012,100121].includes(NATIVE_MINION_ATTACK_SLOTS[key]);
  if(normal){s.advance(6);assert.equal(receipt(s).route.waypointIndex,0);}
  s.advance(1);r=receipt(s);assert.equal(r.route.waypointIndex,1,key);assert.equal(r.attacks.accepted,0);
  if(normal)s.advance(7);
  s.command('minion-route-next');s.advance(1);assert.equal(receipt(s).route.waypointIndex,3,key);assert.equal(s.game.units.length,actors);
  assert.equal(SimulationSession.fromReplay(s.toReplay()).matched,true,key);
 }
});
test('authored-route controls park both receivers, preserve actors and stop movement when AI is released',()=>{
 const s=new SimulationSession(config('166001:1'));s.command('minion-target-pair');s.command('minion-follow-route');const count=s.game.units.length;
 assert.equal(count,3);assert.equal(receipt(s).ai.nextCandidateId,null);s.advance(20);assert.equal(receipt(s).attacks.accepted,0);
 s.command('minion-ai-toggle');const pos={...s.minions.source.pos},index=s.minions.source.pathIndex;s.advance(20);assert.deepEqual(s.minions.source.pos,pos);assert.equal(s.minions.source.pathIndex,index);
 s.command('minion-target-near');assert.equal(receipt(s).targetDistanceRaw,1000);s.command('minion-target-far');assert.equal(receipt(s).targetDistanceRaw,12000);
 s.command('minion-follow-route');assert.equal(s.game.units.length,count);assert.equal(receipt(s).route.waypointIndex,0);assert.equal(receipt(s).ai.nextCandidateId,null);
 assert.equal(SimulationSession.fromReplay(s.toReplay()).matched,true);
});
test('finite lab routes reach their final goal without attacks, wrapping or duplicate actors',()=>{
 const s=new SimulationSession(config('166001:1'));assert.match(s.command('minion-route-next'),/first/);assert.equal(Object.hasOwn(receipt(s),'route'),false);
 s.command('minion-follow-route');s.advance(1800);let r=receipt(s);assert.equal(r.route.waypointIndex,r.route.waypointCount-1);assert.equal(r.attacks.accepted,0);assert.equal(s.game.units.length,2);
 const pos={...s.minions.source.pos};assert.match(s.command('minion-route-next'),/final/);s.advance(20);assert.deepEqual(s.minions.source.pos,pos);
 assert.equal(SimulationSession.fromReplay(s.toReplay()).matched,true);
});
test('authored-route placement, ordered advancement and source death survive replay, rewind and branching',async()=>{
 const s=new SimulationSession(config('166001:1'));s.command('minion-follow-route');s.advance(1);s.command('minion-route-next');s.advance(20);const recipe=s.toReplay();
 assert.equal((await replaySimulation(recipe,options())).matched,true);const timeline=new SimulationTimeline(s);await timeline.seek(0,options());assert.equal(receipt(timeline.session).route.waypointIndex,0);
 await timeline.seek(21,options());assert.deepEqual(timeline.session.toReplay(),recipe);await timeline.seek(1,options());timeline.command('minion-source-die');await timeline.seek(21,options());
 assert.equal(receipt(timeline.session).sourceDead,true);assert.equal(SimulationSession.fromReplay(timeline.session.toReplay()).matched,true);
 const bad=new SimulationSession({...config(),scenario:'world'}).inputReplay();bad.commands=[{frame:0,kind:'minion-follow-route'}];assert.throws(()=>validateReplay(bad),/does not belong/);
});
test('priority setup reuses a real enemy lane actor and replays the sixth-check replacement and accepted attacks',async()=>{
 const s=new SimulationSession(config('166001:1'));s.command('minion-priority-target');let r=receipt(s);
 assert.equal(s.game.units.length,3);assert.deepEqual(r.ai.targets.map(t=>t.kind),['hero','minion']);
 const lane=r.ai.targets[1].id;assert.deepEqual(r.ai.targets.map(t=>t.distanceSquared),[6000**2,6500**2]);
 s.command('minion-ai-toggle');s.advance(46);r=receipt(s);assert.equal(r.ai.behavior.targetId,r.targetId);assert.equal(r.ai.behavior.chooseTargetCount,5);
 s.advance(1);r=receipt(s);assert.equal(r.ai.behavior.targetId,lane);assert.equal(r.ai.behavior.chooseTargetCount,0);assert.equal(r.ai.activeTargetId,r.targetId);assert.equal(r.attacks.cancelledRoots,0);
 s.advance(2);r=receipt(s);assert.equal(r.ai.activeTargetId,lane);
 const recipe=s.toReplay();assert.equal((await replaySimulation(recipe,options())).matched,true);const timeline=new SimulationTimeline(s);
 await timeline.seek(46,options());assert.equal(receipt(timeline.session).ai.behavior.targetId,r.targetId);await timeline.seek(49,options());assert.deepEqual(timeline.session.toReplay(),recipe);
 for(let i=0;i<3;i++)s.command('minion-priority-target');assert.equal(s.game.units.length,3);assert.equal(receipt(s).ai.targets[1].id,lane);
 s.command('minion-target-pair');assert.equal(s.game.units.length,4);assert.equal(receipt(s).ai.targets[2].id,lane);
 s.command('minion-follow-route');assert.equal(receipt(s).ai.nextCandidateId,null);assert.equal(s.game.units.length,4);
 const siege=new SimulationSession(config('166002:1'));assert.match(siege.command('minion-priority-target'),/provisional/);assert.equal(siege.game.units.length,2);
 assert.equal(SimulationSession.fromReplay(s.toReplay()).matched,true);
});
