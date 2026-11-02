import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {createHash} from 'node:crypto';
import {compileSimulation} from '../scripts/simulation.mjs';
const {Game,sourceToSimulation,createBrowserAngelaCastRoot,advanceBrowserAngelaCastRoot,requestBrowserAngelaCastInput,NATIVE_ANGELA_MOVE_ABORT_SOURCE,SimulationSession}=await compileSimulation("export{Game}from'./game';export{sourceToSimulation}from'./native-layout';export*from'./browser-angela-cast-root';export{SimulationSession}from'../tools/interaction/simulation-session';");
const raw=await readFile('public'+NATIVE_ANGELA_MOVE_ABORT_SOURCE.url),proof=JSON.parse(raw);
test('movement reason14 binds complete original controller/query/storage and shared stop bodies',async()=>{
 const sha=b=>createHash('sha256').update(b).digest('hex');assert.equal(sha(raw),NATIVE_ANGELA_MOVE_ABORT_SOURCE.sha256);assert.equal(proof.fixtures.length,8);
 for(const f of [proof.generator,proof.harness])assert.equal(sha(await readFile(f.path)),f.sha256);
 for(const d of proof.dependencies)assert.equal(sha(await readFile('public'+d.url)),d.sha256,d.url);
 for(const c of proof.code){const b=Buffer.from(c.bytesHex,'hex');assert.equal(b.length,c.length);assert.equal(sha(b),c.sha256);}
 assert.equal(proof.pointerJoins['0x4b2a2b0'],'0x3589b8c');assert.equal(proof.pointerJoins['0x4ac7478'],'0x2c6000c');
});
for(const f of proof.fixtures)test(`native movement callback ${f.phase} counter${Number(f.cacheOpen)} remaining${Number(f.remainingBlocked)}`,()=>{
 assert.deepEqual(f.calls[0],{kind:'mask-query',reason:14});assert.equal(f.after.queued,f.phase==='left');assert.equal(f.after.actionHandleCleared,f.phase==='left');assert.equal(f.after.cachedFrame,f.cacheOpen&&(f.phase==='forbid'||f.remainingBlocked));assert.equal(f.after.result,Number(f.phase==='forbid'||f.remainingBlocked));
 if(f.phase==='forbid')assert.deepEqual(f.calls.map(c=>c.kind),['mask-query','native-move-cache-store']);
 else{assert.deepEqual(f.calls[1],{kind:'ActionStop',forced:0,reason:0});assert.deepEqual(f.calls[3],{kind:'ChangeUnit-abort',incomingReason:14});assert.deepEqual(f.calls[5],{kind:'remaining-move-query-endpoint',result:Number(f.remainingBlocked)});assert.equal(f.calls.at(-1).kind,f.remainingBlocked?'native-move-cache-store':'remaining-move-query-endpoint');}
});

const point=(x,z=0)=>sourceToSimulation({x:-20+x/1000,z:-20+z/1000});
function fixture(index=0){
 const g=new Game('angela'),p=g.player;g.units=[p];p.pos=point(0);p.nativeElevation=0;p.hp=p.maxHp=p.mana=p.maxMana=10000;p.power=0;p.attack=333;p.armor=0;p.skillRanks=[1,1,1];g.playerNavigation.reset();
 g.waveScheduler={update:()=>[],nextBatchSeconds:Infinity};g.jungleCamps.advanceTo=()=>[];g.updateBot=g.advanceHeroRegeneration=g.advanceManaRegeneration=g.deliverArthurPassive=g.advanceArthurPassiveActions=()=>{};
 const target=g.createUnit('hero','red',point(10000),{heroId:'arthur',hp:50000,maxHp:50000,armor:0,magicArmor:0});assert.equal(g.castSkillFor(p,index,target.pos),true);
 const input=(move={x:1,y:0})=>g.setInput({move,aim:{x:1,y:0},pointerWorld:{...target.pos},attack:false});input();
 return{g,p,target,input,root:()=>g.angelaCastBindings.get(p).cast.root,action:ms=>g.advanceActions(ms/1000,ms,false),move:()=>g.updatePlayer(.066,66),paired:()=>{assert.equal(g.updateNativeLogic(66),true);assert.equal(g.updateNativeActors(66),true);}};
}

test('held movement uses the authored strict Forbid endpoint for both ordinary roots',()=>{
 for(const [id,end]of [[14210,350],[14220,300]]){
  const r=createBrowserAngelaCastRoot(id,{numerator:1n,denominator:1n});assert.equal(requestBrowserAngelaCastInput(r,14),'unselected');advanceBrowserAngelaCastRoot(r,1);assert.equal(requestBrowserAngelaCastInput(r,14),'denied');advanceBrowserAngelaCastRoot(r,end-1);assert.equal(requestBrowserAngelaCastInput(r,14),'denied');assert.equal(r.pendingAC,false);advanceBrowserAngelaCastRoot(r,1);assert.equal(requestBrowserAngelaCastInput(r,14),'requested');assert.equal(r.stopQueued,true);assert.equal(r.pendingAC,false);
 }
});

for(const [index,end]of [[0,350],[1,300]])test(`player held move stops slot${index+1} parent only after exact${end}`,()=>{
 const f=fixture(index),start={...f.p.pos},root=f.root();f.action(66);const mana=f.p.mana;f.move();assert.deepEqual(f.p.pos,start);assert.equal(root.stopQueued,false);
 f.action(end-66);f.move();assert.deepEqual(f.p.pos,start);assert.equal(root.rootMs,end);assert.equal(root.ended,false);
 f.action(1);const children=f.g.projectiles.length;assert.ok(children>0);assert.equal(root.ended,true,'stored movement stops the parent in its cache Tick');
 f.move();assert.notDeepEqual(f.p.pos,start);assert.equal(f.g.angelaCastBindings.get(f.p).current,false);assert.equal(f.p.mana,mana);assert.equal(f.g.projectiles.length,children);
 const d=f.g.renderState();assert.equal((index===0?d.angelaS1Root:d.angelaS2Root).interrupted,1);assert.equal((index===0?d.angelaS1Root:d.angelaS2Root).cooldownStarts,1);assert.equal(d.angelaInput.actors[0].movement.attempts,1);
});

for(const [index,blockedFrames]of [[0,5],[1,4]])test(`paired native phases hand slot${index+1} to held movement at its first allowed Actor phase`,()=>{
 const f=fixture(index),root=f.root(),start={...f.p.pos};for(let i=0;i<blockedFrames;i++)f.paired();assert.deepEqual(f.p.pos,start);assert.equal(root.ended,false);
 assert.equal(f.g.updateNativeLogic(66),true);assert.equal(root.ended,true);assert.deepEqual(f.p.pos,start,'Action-phase stop cannot displace the player');
 assert.equal(f.g.updateNativeActors(66),true);assert.notDeepEqual(f.p.pos,start);assert.equal(f.g.renderState().frame.logicFrames,blockedFrames+1);
});

test('later movement prohibition cannot undo an admitted old-parent stop',()=>{
 const f=fixture(),start={...f.p.pos};f.action(351);f.p.forbidMove=1;f.move();assert.deepEqual(f.p.pos,start);assert.equal(f.root().stopQueued,true);f.g.flushTargetActionStops('post');assert.equal(f.root().ended,true);assert.equal(f.p.forbidMove,1);
});

test('idle/dead-zone and actor control admission do not request a movement stop',()=>{
 for(const guard of ['dead','stun','channel','root']){const f=fixture();f.action(351);f.p[guard]=guard==='dead'?true:1;f.move();assert.equal(f.root().stopQueued,false,guard);assert.equal(f.g.angelaCastBindings.get(f.p).current,true);}
 for(const move of [{x:0,y:0},{x:.05,y:0}]){const f=fixture();f.action(351);f.input(move);f.move();assert.equal(f.root().stopQueued,false);}
 const paused=fixture();paused.action(351);paused.g.paused=true;assert.equal(paused.g.updateNativeLogic(66),false);assert.equal(paused.root().stopQueued,false);
});

test('movement abort cleanup preserves a newer accepted E cooldown gate and another caster',()=>{
 const f=fixture();f.action(351);const old=f.root();f.move();assert.equal(f.g.castSkillFor(f.p,1,f.target.pos),true);const next=f.root();assert.notEqual(next,old);assert.equal(next.rootMs,0);f.action(66);assert.equal(old.ended,true);assert.equal(next.rootMs,66);assert.equal(f.g.renderState().angelaS2Root.cooldownStarts,1);
 const ally=f.g.createUnit('hero','blue',point(0,-4000),{heroId:'angela',hp:10000,maxHp:10000,mana:10000,maxMana:10000,skillRanks:[1,1,1]});assert.equal(f.g.castSkillFor(ally,0,f.target.pos),true);f.action(351);const other=f.g.angelaCastBindings.get(ally).cast.root;f.move();assert.equal(other.stopQueued,false);assert.equal(f.g.angelaCastBindings.get(ally).current,true);
});

test('lab held/released caster commands reproduce Q and E movement handoff and portable replay',()=>{
 for(const [kind,frames]of [['cast-s1',5],['cast-s2',4]]){
  const s=new SimulationSession({scenario:'angela-s2',hero:'arthur',seed:42,rank:1,spinTarget:'hero'});s.command(kind);assert.equal(s.command('hold-caster-move'),'Caster movement held');const initial=s.report().casterMove.position;s.advance(frames);assert.deepEqual(s.report().casterMove.position,initial);s.advance(1);assert.notDeepEqual(s.report().casterMove.position,initial);const final={...s.report().casterMove.position};assert.equal(s.command('release-caster-move'),'Caster movement released');s.advance(1);assert.deepEqual(s.report().casterMove.position,final);assert.equal(s.report().casterMove.held,false);assert.equal((kind==='cast-s1'?s.report().angelaS1Root:s.report().angelaS2Root).interrupted,1);assert.equal(SimulationSession.fromReplay(s.toReplay()).matched,true);
 }
 assert.throws(()=>new SimulationSession({scenario:'hou-yi-s2',hero:'arthur',seed:42,rank:1,spinTarget:'hero'}).command('hold-caster-move'),/belong/);
});

test('released player movement stays stationary while late cached input stops both parents',()=>{
 for(const index of [0,1]){
  const f=fixture(index),start={...f.p.pos};for(let i=0;i<4;i++)f.paired();assert.deepEqual(f.p.pos,start);
  f.input({x:0,y:0});for(let i=0;i<20;i++)f.paired();assert.deepEqual(f.p.pos,start);assert.equal(f.root().ended,true);
  const d=f.g.renderState(),cast=index===0?d.angelaS1Root:d.angelaS2Root;assert.equal(cast.interrupted,1);assert.equal(cast.cooldownStarts,1);
 }
});

test('player release preserves a queued E and spends its cost only at its cache Tick',()=>{
 const f=fixture(),start={...f.p.pos};f.action(66);const mana=f.p.mana;assert.equal(f.g.castSkill(1),true);assert.equal(f.p.mana,mana);
 f.input({x:0,y:0});f.action(285);assert.equal(f.g.renderState().angelaS2Root.accepted,1);assert.ok(f.p.mana<mana);assert.deepEqual(f.p.pos,start);
 f.action(66);f.move();assert.deepEqual(f.p.pos,start);assert.equal(f.g.renderState().angelaS2Root.cooldownStarts,1);assert.equal(f.root().stopQueued,false);
});

test('release also stops a pending Actor phase while paused in the held-input profile',()=>{
 const f=fixture(),start={...f.p.pos};f.action(351);assert.equal(f.g.updateNativeLogic(66),true);f.input({x:0,y:0});f.g.paused=true;
 assert.equal(f.g.updateNativeActors(66),true);assert.deepEqual(f.p.pos,start);assert.equal(f.root().stopQueued,false);assert.equal(f.g.updateNativeLogic(66),false);
 f.g.paused=false;f.paired();assert.deepEqual(f.p.pos,start);
});

test('release before either movement window leaves the parent on its normal lifetime',()=>{
 for(const index of [0,1]){
  const f=fixture(index),start={...f.p.pos};for(let i=0;i<3;i++)f.paired();f.input({x:0,y:0});for(let i=0;i<20;i++)f.paired();
  const d=f.g.renderState();assert.deepEqual(f.p.pos,start);assert.equal((index===0?d.angelaS1Root:d.angelaS2Root).interrupted,0);assert.equal(d.angelaInput,null);
 }
});

test('released late movement stops each parent at its Action Tick without an Actor-phase step',()=>{
 for(const [index,frames]of [[0,2],[1,1]]){
  const f=fixture(index),root=f.root(),start={...f.p.pos};for(let i=0;i<4;i++)f.paired();const mana=f.p.mana;f.input({x:0,y:0});
  for(let i=0;i<frames;i++){assert.equal(f.g.updateNativeLogic(66),true);assert.deepEqual(f.p.pos,start);if(i===frames-1)assert.equal(root.ended,true);assert.equal(f.g.updateNativeActors(66),true);assert.deepEqual(f.p.pos,start);}
  const state=f.g.renderState();assert.equal(f.p.mana,mana);assert.equal((index===0?state.angelaS1Root:state.angelaS2Root).interrupted,1);assert.equal(state.angelaInput.actors[0].movement.attempts,1);
  assert.ok(f.g.projectiles.length>0,'accepted children survive the parent stop');
 }
});

test('an unready queued skill consumes the movement visit and release prevents a later move retry',()=>{
 const f=fixture(),root=f.root(),start={...f.p.pos};f.paired();assert.equal(f.g.castSkill(1),true);for(let i=0;i<3;i++)f.paired();
 f.p.cooldowns[1]=5;f.input({x:0,y:0});f.paired();f.paired();let d=f.g.renderState();assert.equal(root.ended,false);assert.equal(d.angelaS1Root.interrupted,0);
 assert.equal(d.angelaInput.actors[0].unready,1);assert.deepEqual(d.angelaInput.actors[0].movement,{stored:1,visited:true,attempts:0,suppressed:1});
 for(let i=0;i<16;i++)f.paired();d=f.g.renderState();assert.equal(root.ended,true);assert.equal(d.angelaS1Root.interrupted,0);assert.deepEqual(f.p.pos,start);assert.equal(d.angelaInput.actors[0].movement.attempts,0);
});

test('lab late-release recipe preserves position, native stop timing and deterministic replay',()=>{
 for(const command of ['cast-s1','cast-s2']){
  const s=new SimulationSession({scenario:'angela-s2',hero:'arthur',seed:42,rank:1,spinTarget:'hero'});s.command(command);s.command('hold-caster-move');s.advance(4);
  const position=s.report().casterMove.position;s.command('release-caster-move');s.advance(command==='cast-s1'?2:1);const r=s.report();
  assert.deepEqual(r.casterMove.position,position);assert.equal((command==='cast-s1'?r.angelaS1Root:r.angelaS2Root).interrupted,1);assert.equal(r.angelaInput.actors[0].movement.attempts,1);assert.equal(SimulationSession.fromReplay(s.toReplay()).matched,true);
 }
});

test('ready E replay takes priority over a late released movement marker',()=>{
 const f=fixture(),old=f.root(),start={...f.p.pos};f.paired();assert.equal(f.g.castSkill(1),true);for(let i=0;i<3;i++)f.paired();f.input({x:0,y:0});f.paired();f.paired();
 const next=f.root(),d=f.g.renderState();assert.notEqual(next,old);assert.equal(old.ended,true);assert.equal(next.rootMs,0);assert.equal(next.ended,false);assert.deepEqual(f.p.pos,start);
 assert.equal(d.angelaS2Root.accepted,1);assert.equal(d.angelaInput.actors[0].movement.attempts,0);assert.equal(d.angelaInput.actors[0].movement.suppressed,1);
 f.paired();assert.equal(next.rootMs,66);assert.equal(next.ended,false);assert.equal(f.g.renderState().angelaS2Root.cooldownStarts,1);
});

test('generation reset drops a retained movement visit before the next root',()=>{
 const f=fixture();for(let i=0;i<4;i++)f.paired();assert.equal(f.g.renderState().angelaInput.actors[0].movement.visited,false);
 f.g.resetAngelaCastGeneration(f.p);assert.equal(f.g.angelaInputCaches.has(f.p),false);f.input({x:0,y:0});assert.equal(f.g.castSkillFor(f.p,1,f.target.pos),true);
 for(let i=0;i<6;i++)f.paired();assert.equal(f.g.renderState().angelaS2Root.interrupted,0);assert.equal(f.g.renderState().angelaInput.actors.length,0);
});
