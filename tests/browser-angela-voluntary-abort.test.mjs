import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {createHash} from 'node:crypto';
import {compileSimulation} from '../scripts/simulation.mjs';
const {Game,sourceToSimulation,createBrowserAngelaCastRoot,advanceBrowserAngelaCastRoot,requestBrowserAngelaCastRootStop,requestBrowserAngelaCastInput,NATIVE_ANGELA_VOLUNTARY_ABORT_SOURCE,SimulationSession}=await compileSimulation("export{Game}from'./game';export{sourceToSimulation}from'./native-layout';export*from'./browser-angela-cast-root';export{SimulationSession}from'../tools/interaction/simulation-session';");
const point=(x,z=0)=>sourceToSimulation({x:-20+x/1000,z:-20+z/1000});
function fixture(index=0){
 const g=new Game('angela'),p=g.player;g.units=[p];p.pos=point(0);p.nativeElevation=0;p.hp=p.maxHp=p.mana=p.maxMana=10000;p.power=0;p.attack=333;p.armor=0;p.skillRanks=[1,1,1];
 g.waveScheduler={update:()=>[],nextBatchSeconds:Infinity};g.jungleCamps.advanceTo=()=>[];g.updatePlayer=g.updateBot=g.advanceHeroRegeneration=g.advanceManaRegeneration=g.deliverArthurPassive=g.advanceArthurPassiveActions=()=>{};
 const target=g.createUnit('hero','red',point(10000),{heroId:'arthur',hp:50000,maxHp:50000,armor:0,magicArmor:0});
 assert.equal(g.castSkillFor(p,index,target.pos),true);
 return{g,p,target,root:()=>g.angelaCastBindings.get(p).cast.root,action:ms=>g.advanceActions(ms/1000,ms,false)};
}

test('original component/mask/SkillStop/controller fixtures bind voluntary denial and stop-before-readiness',async()=>{
 const raw=await readFile('public'+NATIVE_ANGELA_VOLUNTARY_ABORT_SOURCE.url),p=JSON.parse(raw),sha=b=>createHash('sha256').update(b).digest('hex');assert.equal(sha(raw),NATIVE_ANGELA_VOLUNTARY_ABORT_SOURCE.sha256);assert.equal(p.fixtures.length,18);
 assert.equal(sha(await readFile(p.generator.path)),p.generator.sha256);
 const context=JSON.parse(await readFile('public/reference/native-combat/angela-r-context-stop.json'));assert.equal(p.nativeImage.sha256,context.nativeImage.sha256);
 for(const d of p.dependencies)assert.equal(sha(await readFile('public'+d.url)),d.sha256,d.url);
 for(const c of p.code){const bytes=Buffer.from(c.bytesHex,'hex');assert.equal(bytes.length,c.length);assert.equal(sha(bytes),c.sha256);}
 for(const f of p.fixtures){
  const stops=f.calls.filter(c=>c.kind==='native-ActionStop');assert.equal(f.after.delayAD,true);assert.equal(f.after.pendingAC,false);
  if(f.input.phase==='forbid'||f.input.invalid){assert.deepEqual(stops,[]);assert.equal(f.after.queued,false);}
  else {assert.deepEqual(stops,[{kind:'native-ActionStop',forced:0,reason:0}]);assert.equal(f.after.skillActionHandle,0);assert.equal(f.after.queued,true);assert.ok(f.calls.some(c=>c.kind==='native-ChangeUnit-abort'&&c.incomingReason===f.input.incomingReason));}
  if(f.input.controllerBranch){const ready=f.calls.findIndex(c=>c.kind==='native-requested-slot-ready'),stop=f.calls.findIndex(c=>c.kind==='native-ActionStop');if(f.input.phase==='forbid')assert.equal(ready,-1);else{assert.ok(ready>stop);if(!f.input.requestedSlotReady)assert.equal(f.after.resultW0,0);}}
 }
});

test('both authored positive Forbid windows deny direct reasons through their exact endpoint',()=>{
 for(const [id,end]of [[14210,350],[14220,300]])for(const reason of [0,1,2,3,6]){
  const r=createBrowserAngelaCastRoot(id,{numerator:1n,denominator:1n});assert.equal(requestBrowserAngelaCastInput(r,reason),'unselected');assert.equal(r.stopQueued,false);advanceBrowserAngelaCastRoot(r,1);assert.equal(requestBrowserAngelaCastInput(r,reason),'denied');advanceBrowserAngelaCastRoot(r,end-1);assert.equal(requestBrowserAngelaCastInput(r,reason),'denied');assert.equal(r.pendingAC,false);advanceBrowserAngelaCastRoot(r,1);assert.equal(requestBrowserAngelaCastInput(r,reason),'requested');assert.equal(r.stopQueued,true);assert.equal(r.pendingAC,false);assert.equal(requestBrowserAngelaCastInput(r,reason),'unselected');
 }
 const r=createBrowserAngelaCastRoot(14210,{numerator:1n,denominator:1n});assert.throws(()=>requestBrowserAngelaCastInput(r,15),/reason/);
});

test('voluntary mask rejection preserves delayed reactions and never borrows AD as permission',()=>{
 const r=createBrowserAngelaCastRoot(14210,{numerator:1n,denominator:1n});advanceBrowserAngelaCastRoot(r,66);assert.equal(requestBrowserAngelaCastInput(r,2),'denied');assert.equal(r.pendingAC,false);assert.equal(requestBrowserAngelaCastRootStop(r,true),'deferred');assert.equal(requestBrowserAngelaCastInput(r,3),'denied');assert.equal(r.pendingAC,true);advanceBrowserAngelaCastRoot(r,285);assert.equal(r.stopQueued,true);assert.equal(r.pendingAC,false);
 const left=createBrowserAngelaCastRoot(14220,{numerator:1n,denominator:1n});advanceBrowserAngelaCastRoot(left,301);left.delayAD=true;assert.equal(requestBrowserAngelaCastInput(left,1),'requested');assert.equal(left.pendingAC,false);
});

test('real S1 startup rejects Q/E/R, basic and Flash without cost, cooldown or current-context mutation',()=>{
 const f=fixture();f.action(66);const r=f.root(),mana=f.p.mana,sequence=f.p.animationSequence,target={...f.target.pos};
 for(const index of [0,1,2])assert.equal(f.g.castSkillFor(f.p,index,target),false);f.g.basicAttack(f.p,f.target);assert.equal(f.g.flash(),false);
 assert.equal(f.p.mana,mana);assert.equal(f.p.animationSequence,sequence);assert.equal(f.g.angelaCastBindings.get(f.p).current,true);assert.equal(f.root(),r);assert.equal(r.pendingAC,false);assert.equal(r.stopQueued,false);assert.equal(f.g.ordinaryBasicCasts.length,0);assert.equal(f.g.renderState().angelaS2Root.accepted,0);assert.equal(f.g.renderState().angelaR.accepted,0);assert.equal(f.g.renderState().flash.accepted,0);assert.deepEqual(f.g.heroCooldownManager(f.p).inspect().pendingOwners,[null,null,null]);assert.equal(f.g.renderState().angelaS1Root.children.length,5);
});

test('S1 exact350 still rejects; after350 accepted E queues parent stop and preserves all five shots',()=>{
 const f=fixture();f.action(350);const old=f.root();assert.equal(f.g.castSkillFor(f.p,1,f.target.pos),false);assert.equal(old.stopQueued,false);f.action(1);assert.equal(f.g.projectiles.filter(p=>p.nativeMotion).length,5);const shots=f.g.projectiles.filter(p=>p.nativeMotion);assert.equal(f.g.castSkillFor(f.p,1,f.target.pos),true);assert.equal(old.stopQueued,true);assert.equal(old.ended,false);assert.notEqual(f.root(),old);assert.equal(f.root().rootMs,0);f.action(66);assert.equal(old.ended,true);assert.equal(f.root().rootMs,66);assert.equal(f.p.animationName,'Spell2');assert.deepEqual(shots.map(p=>p.nativeMotion.requestedTimeMs),[67,67,67,67,67]);assert.equal(f.g.renderState().angelaS1Root.interrupted,1);assert.equal(f.g.renderState().angelaS1Root.cooldownStarts,1);
});

test('S2 exact300 rejects; after300 Q stops only its parent and retains the immediate missile',()=>{
 const f=fixture(1);f.action(300);const old=f.root(),child=f.g.projectiles.find(p=>p.nativeCinder);assert.ok(child);assert.equal(f.g.castSkillFor(f.p,0,f.target.pos),false);assert.equal(f.g.flash(),false);f.action(1);assert.equal(f.g.castSkillFor(f.p,0,f.target.pos),true);assert.equal(old.stopQueued,true);f.g.flushTargetActionStops('post');assert.equal(old.ended,true);assert.equal(f.g.projectiles.includes(child),true);assert.equal(f.g.renderState().angelaS2Root.cooldownStarts,1);assert.equal(f.g.renderState().angelaS1Root.cooldownStarts,0);f.action(66);assert.equal(f.g.renderState().angelaS1Root.children.length,5);assert.equal(f.p.animationName,'Spell1');
});

test('after the lock a not-ready same-slot request stops the parent before readiness without another cost/CD',()=>{
 const f=fixture();f.action(351);const old=f.root(),mana=f.p.mana,cooldown=f.p.cooldowns[0];assert.equal(f.g.heroCooldownReady(f.p,0),false);assert.equal(f.g.castSkillFor(f.p,0,f.target.pos),false);assert.equal(old.stopQueued,true);assert.equal(f.g.angelaCastBindings.get(f.p).current,false);assert.equal(f.p.mana,mana);assert.equal(f.p.cooldowns[0],cooldown);assert.equal(f.g.renderState().angelaS1Root.accepted,1);f.g.flushTargetActionStops('post');assert.equal(old.ended,true);assert.equal(f.p.animationName,'');assert.equal(f.g.renderState().angelaS1Root.children.length,5);f.action(1);assert.equal(f.g.projectiles.filter(p=>p.nativeMotion).length,5);assert.equal(f.g.renderState().angelaS1Root.cooldownStarts,1);
});

test('later ordinary mana/readiness rejection cannot undo an already admitted old-parent stop',()=>{
 const f=fixture();f.action(351);const old=f.root();f.p.mana=0;assert.equal(f.g.castSkillFor(f.p,1,f.target.pos),false);assert.equal(old.stopQueued,true);assert.equal(f.p.mana,0);assert.equal(f.g.heroCooldownReady(f.p,1),true);assert.equal(f.g.renderState().angelaS2Root.accepted,0);
 const flash=fixture();flash.action(351);const r=flash.root();flash.g.flashAction={canCast:false};assert.equal(flash.g.flash(),false);assert.equal(r.stopQueued,true);
});

test('old parent cleanup after a same-slot cooldown reset preserves the newer pending CD Tick',()=>{
 for(const index of [0,1]){
  const f=fixture(index);f.action(351);const old=f.root(),mana=f.p.mana;f.p.cooldowns[index]=0;assert.equal(f.g.castSkillFor(f.p,index,f.target.pos),true);const next=f.root();assert.notEqual(next,old);assert.equal(old.stopQueued,true);assert.ok(f.p.mana<mana);assert.equal(f.g.heroCooldownManager(f.p).inspect().pendingOwners[index],f.g.jungleLifeId(f.p));f.action(66);assert.equal(old.ended,true);assert.equal(next.entered,true);assert.ok(f.p.cooldowns[index]>0);assert.equal(f.g.heroCooldownManager(f.p).inspect().pendingOwners[index],null);assert.equal((index===0?f.g.renderState().angelaS1Root:f.g.renderState().angelaS2Root).cooldownStarts,2);
 }
});

test('basic and prepared Flash become eligible after the window and queue ordinary parent stops',()=>{
 const basic=fixture();basic.action(350);basic.g.basicAttack(basic.p,basic.target);assert.equal(basic.g.ordinaryBasicCasts.length,0);basic.action(1);const old=basic.root();basic.g.basicAttack(basic.p,basic.target);assert.equal(basic.g.ordinaryBasicCasts.length,1);assert.equal(old.stopQueued,true);assert.equal(basic.g.heroBasicOwners.has(basic.p),true);basic.g.flushTargetActionStops('post');assert.equal(old.ended,true);assert.equal(basic.g.heroBasicOwners.has(basic.p),true);
 const flash=fixture();flash.action(350);assert.equal(flash.g.flash(),false);flash.action(1);const r=flash.root(),position={...flash.p.pos};assert.equal(flash.g.flash(),true);assert.equal(r.stopQueued,true);flash.action(66);assert.equal(r.ended,true);assert.notDeepEqual(flash.p.pos,position);assert.equal(flash.g.renderState().flash.accepted,1);assert.equal(flash.g.renderState().angelaS1Root.cooldownStarts,1);
});

test('another caster keeps its independent mask and input acceptance does not clear unrelated control',()=>{
 const f=fixture();f.action(351);const ally=f.g.createUnit('hero','blue',point(0,-4000),{heroId:'angela',hp:10000,maxHp:10000,mana:10000,maxMana:10000,skillRanks:[1,1,1]});assert.equal(f.g.castSkillFor(ally,1,f.target.pos),true);f.action(66);const allyRoot=f.g.angelaCastBindings.get(ally).cast.root;assert.equal(f.g.castSkillFor(ally,0,f.target.pos),false);assert.equal(allyRoot.stopQueued,false);const old=f.root();f.p.forbidMove=1;assert.equal(f.g.castSkillFor(f.p,1,f.target.pos),true);assert.equal(old.stopQueued,true);f.g.flushTargetActionStops('post');assert.equal(f.p.forbidMove,1);assert.equal(allyRoot.ended,false);
});

test('direct-command lab recipe records denial and later acceptance through rewind/replay state',()=>{
 const s=new SimulationSession({scenario:'angela-s2',hero:'arthur',seed:42,rank:1,spinTarget:'hero'});assert.match(s.command('cast-s1'),/accepted/);s.advance(1);assert.match(s.command('cast-s2'),/not accepted/);assert.equal(s.report().angelaS2Root,undefined);s.advance(5);assert.match(s.command('cast-s2'),/accepted/);s.advance(1);const report=s.report();assert.equal(report.angelaS1Root.interrupted,1);assert.equal(report.angelaS2Root.accepted,1);assert.equal(report.angelaS2Root.cooldownStarts,1);assert.equal(SimulationSession.fromReplay(s.toReplay()).matched,true);
});
