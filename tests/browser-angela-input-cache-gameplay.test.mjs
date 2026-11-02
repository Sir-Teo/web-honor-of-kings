import test from 'node:test';
import assert from 'node:assert/strict';
import {compileSimulation} from '../scripts/simulation.mjs';
const {Game,sourceToSimulation,SimulationSession}=await compileSimulation("export{Game}from'./game';export{sourceToSimulation}from'./native-layout';export{SimulationSession}from'../tools/interaction/simulation-session';");
const point=(x,z=0)=>sourceToSimulation({x:-20+x/1000,z:-20+z/1000});
function fixture(index=0,direct=false){
 const g=new Game('angela'),p=g.player;g.units=[p];p.pos=point(0);p.nativeElevation=0;p.hp=p.maxHp=p.mana=p.maxMana=10000;p.power=0;p.attack=333;p.armor=0;p.skillRanks=[1,1,1];
 g.waveScheduler={update:()=>[],nextBatchSeconds:Infinity};g.jungleCamps.advanceTo=()=>[];g.updatePlayer=g.updateBot=g.advanceHeroRegeneration=g.advanceManaRegeneration=g.deliverArthurPassive=g.advanceArthurPassiveActions=()=>{};
 const target=g.createUnit('hero','red',point(10000),{heroId:'arthur',hp:50000,maxHp:50000,armor:0,magicArmor:0});
 if(direct)assert.equal(g.castSkillFor(p,index,target.pos),true);else assert.equal(g.requestSkillFor(p,index,target.pos),'cast');
 return{g,p,target,root:()=>g.angelaCastBindings.get(p).cast.root,action:ms=>g.advanceActions(ms/1000,ms,false),request:i=>g.requestSkillFor(p,i,{...target.pos}),cache:()=>g.angelaInputCaches.get(p)?.cache,view:()=>g.renderState().angelaInput};
}

test('real player input buffers an early E without spending its cost or starting its CD',()=>{
 const f=fixture(0,true);f.g.setInput({move:{x:0,y:0},aim:{x:1,y:0},pointerWorld:{...f.target.pos},attack:false});f.action(66);const old=f.root(),mana=f.p.mana;assert.equal(f.view(),null);assert.equal(f.g.castSkill(1),true);assert.equal(f.cache().inspect().frames.length,1);assert.equal(f.cache().inspect().frames[0].slot,2);assert.equal(f.p.mana,mana);assert.equal(f.p.cooldowns[1],0);assert.equal(f.g.renderState().angelaS2Root.accepted,0);assert.equal(old.stopQueued,false);assert.equal(old.pendingAC,false);
 f.action(284);assert.equal(old.rootMs,350);assert.equal(f.g.renderState().angelaS2Root.accepted,0);f.action(1);assert.equal(old.ended,true);assert.equal(f.g.renderState().angelaS2Root.accepted,1);assert.equal(f.root().rootMs,0);assert.equal(f.p.cooldowns[1],0);assert.ok(f.p.mana<mana);f.action(66);assert.equal(f.root().rootMs,66);assert.equal(f.p.animationName,'Spell2');assert.equal(f.g.renderState().angelaS2Root.cooldownStarts,1);assert.equal(f.cache().inspect().accepted,1);
});

test('S1 buffers two distinct skill inputs and chains Q to E to R through authored cache Ticks',()=>{
 const f=fixture();f.action(66);const q=f.root(),mana=f.p.mana;assert.equal(f.request(1),'buffered');f.action(66);assert.equal(f.request(2),'buffered');assert.equal(f.request(0),'rejected');assert.equal(f.p.mana,mana);assert.deepEqual(f.cache().inspect().frames.map(f=>f.slot),[2,3]);assert.equal(f.cache().inspect().full,1);
 f.action(264);assert.equal(q.ended,true);assert.equal(f.g.renderState().angelaS2Root.accepted,1);assert.equal(f.g.renderState().angelaR.accepted,0);assert.deepEqual(f.cache().inspect().frames.map(f=>f.slot),[3]);const e=f.root();assert.equal(e.rootMs,0);assert.equal(f.g.angelaCasts.includes(f.g.angelaCastBindings.get(f.p).cast),true,'cache callback must not be lost by old-root filter');f.action(330);assert.equal(e.ended,true);assert.equal(f.g.renderState().angelaR.accepted,1);assert.equal(f.p.channel,1);assert.equal(f.p.animationName,'Spell3_1');assert.equal(f.cache().inspect().frames.length,0);assert.equal(f.cache().inspect().replayed,2);assert.equal(f.cache().inspect().accepted,2);
});

test('S1 exact list-start boundary replaces, crossing appends and a full list preserves its earlier aims',()=>{
 const f=fixture();f.action(66);assert.equal(f.request(1),'buffered');f.action(10);assert.equal(f.request(2),'buffered');assert.deepEqual(f.cache().inspect().frames.map(f=>f.slot),[3]);f.action(1);assert.equal(f.request(1),'buffered');const stored=f.cache().inspect().frames;assert.equal(f.request(0),'rejected');assert.deepEqual(f.cache().inspect().frames,stored);assert.deepEqual(stored.map(f=>f.slot),[3,2]);
});

test('S2 keeps its default single latest command and replays only after exact300',()=>{
 const f=fixture(1);f.action(66);const old=f.root();assert.equal(f.request(0),'buffered');f.action(66);assert.equal(f.request(2),'buffered');assert.deepEqual(f.cache().inspect().frames.map(f=>f.slot),[3]);f.action(168);assert.equal(old.rootMs,300);assert.equal(f.g.renderState().angelaR.accepted,0);f.action(1);assert.equal(old.ended,true);assert.equal(f.g.renderState().angelaR.accepted,1);assert.equal(f.cache().inspect().accepted,1);assert.equal(f.g.renderState().angelaS1Root.accepted,0);
});

test('replayed point aim stays at input snapshot across caster, target and pointer movement',()=>{
 const f=fixture();f.action(66);const aim={...point(8000,2000)};assert.equal(f.g.requestSkillFor(f.p,1,aim),'buffered');aim.x+=123;f.target.pos=point(20000);f.p.pos=point(1000,3000);f.g.setInput({move:{x:0,y:0},aim:{x:0,y:-1},pointerWorld:point(-8000),attack:false});const stored={...f.cache().inspect().frames[0].target};f.action(285);assert.deepEqual(f.g.angelaCastBindings.get(f.p).cast.target,stored);assert.equal(f.root().rootMs,0);
});

test('not-ready cache entry is removed without cancelling its parent or falling through to another input',()=>{
 const f=fixture();f.action(66);assert.equal(f.request(1),'buffered');f.action(66);assert.equal(f.request(2),'buffered');const old=f.root(),mana=f.p.mana;f.p.cooldowns[1]=1;f.action(264);assert.equal(old.ended,false);assert.equal(old.stopQueued,false);assert.equal(f.g.renderState().angelaS2Root.accepted,0);assert.equal(f.g.renderState().angelaR.accepted,0);assert.equal(f.p.mana,mana);assert.equal(f.cache().inspect().unready,1);assert.deepEqual(f.cache().inspect().frames.map(f=>f.slot),[3]);f.action(1);assert.equal(f.g.renderState().angelaR.accepted,0);
 f.p.cooldowns[1]=0;assert.equal(f.request(1),'cast');f.action(301);assert.equal(f.g.renderState().angelaR.accepted,1);assert.equal(f.cache().inspect().frames.length,0);
});

test('a ready replay that fails its mana gate still consumes one frame and preserves accepted projectiles',()=>{
 const f=fixture();f.action(66);assert.equal(f.request(1),'buffered');f.p.mana=0;const old=f.root();f.action(285);assert.equal(old.ended,true);assert.equal(f.cache().inspect().rejected,1);assert.equal(f.cache().inspect().frames.length,0);assert.equal(f.g.renderState().angelaS2Root.accepted,0);assert.equal(f.p.cooldowns[1],0);assert.equal(f.p.mana,0);assert.equal(f.g.projectiles.filter(p=>p.nativeMotion).length,5);
});

test('an unready skill attempt never starts a synthetic idle retry after the parent completes',()=>{
 const f=fixture();f.action(66);assert.equal(f.request(1),'buffered');f.action(66);assert.equal(f.request(2),'buffered');f.p.cooldowns[1]=5;f.action(264);
 assert.equal(f.cache().inspect().unready,1);assert.deepEqual(f.cache().inspect().frames.map(f=>f.slot),[3]);
 for(let i=0;i<12;i++)f.action(66);
 assert.equal(f.root().ended,true);assert.equal(f.g.renderState().angelaR.accepted,0);assert.equal(f.cache().inspect().uses,1);assert.deepEqual(f.cache().inspect().frames.map(f=>f.slot),[3]);
});

test('parent stop preserves cached skills for a later cache Tick; generation reset drops its own cache',()=>{
 const f=fixture();f.action(66);assert.equal(f.request(2),'buffered');f.g.interruptCurrentSkill(f.p);f.g.flushTargetActionStops('post');assert.equal(f.cache().inspect().enabled,false);assert.equal(f.cache().inspect().frames.length,1);f.action(400);assert.equal(f.g.renderState().angelaR.accepted,0);assert.equal(f.request(1),'cast');f.action(301);assert.equal(f.g.renderState().angelaR.accepted,1);
 const reset=fixture();reset.action(66);assert.equal(reset.request(1),'buffered');reset.g.resetAngelaCastGeneration(reset.p);assert.equal(reset.g.angelaInputCaches.has(reset.p),false);assert.equal(reset.view().actors.length,0);assert.equal(reset.g.renderState().angelaS2Root.accepted,0);
});

test('direct casts stay inspectable, while late input-profile setup uses the original enter timestamp',()=>{
 const f=fixture(0,true);f.action(66);f.action(66);assert.equal(f.g.castSkillFor(f.p,1,f.target.pos),false);assert.equal(f.g.angelaInputCaches.has(f.p),false);assert.equal(f.request(1),'buffered');assert.equal(f.cache().inspect().enteredAt,66);assert.equal(f.cache().inspect().listStartsAt,76);assert.equal(f.request(2),'buffered');assert.deepEqual(f.cache().inspect().frames.map(f=>f.slot),[2,3]);
});

test('pause and unrelated rejection do not enqueue commands; another caster owns a separate cache',()=>{
 const f=fixture();f.action(66);f.g.paused=true;assert.equal(f.g.castSkill(1),false);assert.equal(f.request(1),'rejected');assert.equal(f.g.updateNativeLogic(66),false);assert.equal(f.cache().inspect().frames.length,0);f.g.paused=false;assert.equal(f.request(1),'buffered');
 const ally=f.g.createUnit('hero','blue',point(0,-4000),{heroId:'angela',hp:10000,maxHp:10000,mana:10000,maxMana:10000,skillRanks:[1,1,1]});assert.equal(f.g.requestSkillFor(ally,0,f.target.pos),'cast');f.action(66);assert.equal(f.g.requestSkillFor(ally,2,f.target.pos),'buffered');assert.deepEqual(f.cache().inspect().frames.map(f=>f.slot),[2]);assert.deepEqual(f.g.angelaInputCaches.get(ally).cache.inspect().frames.map(f=>f.slot),[3]);
 const late=fixture();late.action(351);assert.equal(late.request(0),'rejected');assert.equal(late.cache().inspect().frames.length,0);assert.equal(late.view(),null);assert.equal(late.g.requestSkillFor(late.p,9,late.target.pos),'rejected');
});

test('portable buffered lab commands replay the command list and automatic Q/E/R sequence',()=>{
 const s=new SimulationSession({scenario:'angela-s2',hero:'arthur',seed:42,rank:1,spinTarget:'hero'});assert.equal(s.command('buffer-s1'),'S1 accepted');s.advance(1);assert.equal(s.command('buffer-s2'),'S2 buffered');s.advance(1);assert.equal(s.command('buffer-r'),'R buffered');assert.equal(s.report().angelaInput.actors[0].frames.length,2);s.advance(4);assert.equal(s.report().angelaS2Root.accepted,1);assert.equal(s.report().angelaS2Root.cooldownStarts,0);s.advance(5);assert.equal(s.game.renderState().angelaR.accepted,1);assert.equal(s.report().angelaInput.actors[0].frames.length,0);assert.equal(SimulationSession.fromReplay(s.toReplay()).matched,true);assert.throws(()=>new SimulationSession({...s.config,scenario:'hou-yi-s2'}).command('buffer-s2'),/belong/);
});
