import test from 'node:test';
import assert from 'node:assert/strict';
import{readFile}from'node:fs/promises';
import{compileSimulation}from'../scripts/simulation.mjs';
const{Game,sourceToSimulation,BrowserAngelaInputCache,SimulationSession}=await compileSimulation("export{Game}from'./game';export{sourceToSimulation}from'./native-layout';export*from'./browser-angela-input-cache';export{SimulationSession}from'../tools/interaction/simulation-session';");
const native=JSON.parse(await readFile('public/reference/native-combat/angela-common-cache.json','utf8'));
for(const f of native.fixtures)test(`common browser policy matches original trace: ${f.skillId} ${f.plan}`,()=>{
 const c=new BrowserAngelaInputCache(),frames=new Map([[7,{slot:2}],[8,{slot:3}],[9,{slot:2}]]);c.enter(f.skillId,66);
 const when={ 'before-ignore-boundary':415,'at-ignore-boundary':416,'after-ignore-boundary':417 }[f.plan]??132;
 const time=f.plan==='expiry-exact'?5066:f.plan==='expiry-cross'?5067:f.plan==='sticky-ignore'?566:Math.max(f.skillId===14210?396:330,when+66);
 let used=false;
 for(const s of f.trace){
  if(s.operation==='store skill2'){c.store(frames.get(7),used?198:100);}
  else if(s.operation==='store skill3')c.store(frames.get(8),110);
  else if(s.operation==='full list skill2 attempt')c.store(frames.get(9),198);
  else if(s.operation==='duplicate skill2 attempt')c.store(frames.get(7),198);
  else if(s.operation==='common1'){c.storeCommon(1,when);used=true;}
  else if(s.operation==='common2')c.storeCommon(2,f.plan==='sticky-ignore'?500:198);
  else if(s.operation.includes('leave'))c.leave();
  else c.consume(s.operation==='default Tick'?time:time+66,()=>f.plan!=='unready-skill-then-common',()=>true,()=>f.plan!=='common-rejected');
  const v=c.inspect();assert.deepEqual(v.frames.map(f=>f.slot),s.after.slots,s.operation);assert.equal(v.common?.targetId??null,s.after.commonPayload,s.operation);assert.equal(v.common?.ignored??false,s.after.ignoredEC,s.operation);assert.equal(v.commonAttackIgnoredUntil,s.after.commonAttackIgnoredUntil,s.operation);
 }
});
test('common cache keeps scalar intent, validates input and requires explicit execution',()=>{
 const c=new BrowserAngelaInputCache();assert.equal(c.storeCommon(1,0),'closed');assert.equal(c.used,false);c.enter(14220,66);
 for(const id of [-1,.5,NaN,0x100000000])assert.throws(()=>c.storeCommon(id,132),/actor ID/);assert.throws(()=>c.storeCommon(1,Infinity),/clock/);
 assert.equal(c.storeCommon(0xffffffff,132),'stored');assert.equal(c.inspect().common.targetId,0xffffffff);assert.throws(()=>c.consume(330,()=>true,()=>true),/callback/);
 assert.equal(c.consume(330,()=>true,()=>true,id=>id===0xffffffff),'common-accepted');assert.equal(c.inspect().common.targetId,null);
});
const point=(x,z=0)=>sourceToSimulation({x:-20+x/1000,z:-20+z/1000});
function fixture(index=0){
 const g=new Game('angela'),p=g.player;g.units=[p];p.pos=point(0);p.nativeElevation=0;p.hp=p.maxHp=p.mana=p.maxMana=10000;p.power=0;p.attack=333;p.armor=0;p.skillRanks=[1,1,1];g.playerNavigation.reset();
 g.waveScheduler={update:()=>[],nextBatchSeconds:Infinity};g.jungleCamps.advanceTo=()=>[];g.updateBot=g.advanceHeroRegeneration=g.advanceManaRegeneration=g.deliverArthurPassive=g.advanceArthurPassiveActions=()=>{};
 const target=g.createUnit('hero','red',point(3000),{heroId:'arthur',hp:50000,maxHp:50000,armor:0,magicArmor:0});
 assert.equal(g.castSkillFor(p,index,target.pos),true);g.setInput({move:{x:0,y:0},aim:{x:1,y:0},pointerWorld:{...target.pos},attack:false});
 return{g,p,target,root:()=>g.angelaCastBindings.get(p).cast.root,action:ms=>g.advanceActions(ms/1000,ms,false),paired:()=>{g.updateNativeLogic(66);g.updateNativeActors(66);},input:()=>g.basicAttack(p,target),cache:()=>g.angelaInputCaches.get(p)?.cache.inspect(),unready:()=>{const cd=g.basicCooldowns.get(p);cd.ready=false;cd.remainingMs=cd.totalMs=10000;}};
}
for(const [index,end]of [[0,350],[1,300]])test(`buffered attack follows slot${index+1} Tick, keeps accepted children and waits for its next Action pass`,()=>{
 const f=fixture(index),root=f.root();f.action(66);const mana=f.p.mana;f.input();assert.equal(f.g.ordinaryBasicCasts.length,0);assert.equal(root.stopQueued,false);assert.equal(f.cache().common.targetId,f.target.id);
 f.action(end-66);assert.equal(f.g.ordinaryBasicCasts.length,0);f.action(1);assert.equal(root.ended,true);assert.equal(f.g.ordinaryBasicCasts.length,1);const basic=f.g.ordinaryBasicCasts[0];assert.equal(basic.rootMs,0);assert.equal(basic.target,f.target.id);assert.equal(f.p.mana,mana);assert.equal(f.cache().common.accepted,1);
 if(index===0)assert.equal(f.g.projectiles.filter(p=>p.nativeMotion).length,5);
 else{assert.ok(f.g.areas.some(a=>a.kind==='cinder'&&a.source===f.p.id));assert.ok(f.target.hp<f.target.maxHp);}
 f.action(66);assert.ok(basic.rootMs>0);assert.equal(f.g.heroBasicOwners.get(f.p).root,basic);assert.equal(f.g.renderState().angelaS1Root.cooldownStarts+f.g.renderState().angelaS2Root.cooldownStarts,1);
});
for(const index of [0,1])test(`slot${index+1} attack/skill priority follows native input order`,()=>{
 const f=fixture(index);f.action(66);const requested=index===0?1:0;assert.equal(f.g.castSkill(requested),true);f.input();f.action(index===0?285:235);
 if(index===0){assert.equal(f.g.renderState().angelaS2Root.accepted,1);assert.equal(f.g.ordinaryBasicCasts.length,0);assert.equal(f.cache().common.targetId,f.target.id);assert.equal(f.cache().common.uses,0);f.action(301);assert.equal(f.cache().common.accepted,1);}
 else{assert.equal(f.g.renderState().angelaS1Root.accepted,0);assert.equal(f.g.ordinaryBasicCasts.length,1);assert.equal(f.cache().frames.length,0);assert.equal(f.cache().common.accepted,1);}
 const later=fixture(index);later.action(66);later.input();assert.equal(later.g.castSkill(requested),true);assert.equal(later.cache().common.targetId,null);later.action(index===0?285:235);assert.equal(later.g.ordinaryBasicCasts.length,0);assert.equal(later.cache().common.clearedBySkill,1);
});
test('unready attack input buffers without aborting, and a still-unready Tick consumes it without an attack or idle retry',()=>{
 const f=fixture(1);f.action(66);f.unready();f.input();const old=f.root();assert.equal(old.stopQueued,false);assert.equal(f.cache().common.stored,1);f.action(235);assert.equal(old.ended,false);assert.equal(f.g.ordinaryBasicCasts.length,0);assert.equal(f.cache().common.rejected,1);assert.equal(f.cache().common.targetId,null);
 f.g.basicCooldowns.get(f.p).ready=true;for(let i=0;i<12;i++)f.action(66);assert.equal(f.g.ordinaryBasicCasts.length,0);assert.equal(f.g.renderState().angelaS2Root.interrupted,0);
});
test('a buffered unready attack can execute once its actual basic cooldown is ready at the Tick',()=>{
 const f=fixture();f.action(66);f.unready();f.input();f.g.basicCooldowns.get(f.p).ready=true;f.action(285);assert.equal(f.cache().common.accepted,1);assert.equal(f.g.ordinaryBasicCasts.length,1);assert.equal(f.g.ordinaryBasicCasts[0].rootMs,0);
});
test('target eligibility is checked at replay and cannot move the retained intent to a different enemy',()=>{
 for(const cause of ['dead','removed','out-of-range']){
  const f=fixture();f.action(66);f.input();const other=f.g.createUnit('hero','red',point(2000),{heroId:'arthur',hp:50000,maxHp:50000});
  if(cause==='dead')f.target.dead=true;else if(cause==='removed')f.g.units=f.g.units.filter(u=>u!==f.target);else f.target.pos=point(30000);
  f.action(285);assert.equal(f.cache().common.rejected,1);assert.equal(f.g.ordinaryBasicCasts.length,0);assert.equal(f.root().ended,true);assert.equal(other.hp,other.maxHp);
 }
});
test('held player input during an unready ordinary cast stores common intent; release preserves it and prevents duplicate execution',()=>{
 const f=fixture(1),start={...f.p.pos};f.unready();f.g.setInput({move:{x:0,y:0},aim:{x:1,y:0},pointerWorld:{...f.target.pos},attack:true});f.paired();assert.equal(f.cache().common.stored,1);f.g.setInput({move:{x:0,y:0},aim:{x:1,y:0},pointerWorld:{...f.target.pos},attack:false});f.g.basicCooldowns.get(f.p).ready=true;for(let i=0;i<4;i++)f.paired();assert.equal(f.cache().common.accepted,1);assert.equal(f.g.ordinaryBasicCasts.length,1);assert.deepEqual(f.p.pos,start);
});
test('common selection suppresses the stored movement visit and generation reset drops retained intent',()=>{
 const f=fixture(1);for(let i=0;i<4;i++){f.g.setInput({move:{x:1,y:0},aim:{x:1,y:0},pointerWorld:{...f.target.pos},attack:false});f.paired();}f.input();f.g.setInput({move:{x:0,y:0},aim:{x:1,y:0},pointerWorld:{...f.target.pos},attack:false});f.paired();assert.equal(f.cache().common.accepted,1);assert.equal(f.cache().movement.suppressed,1);assert.equal(f.cache().movement.attempts,0);
 const reset=fixture();reset.action(66);reset.input();reset.g.resetAngelaCastGeneration(reset.p);assert.equal(reset.g.angelaInputCaches.has(reset.p),false);reset.action(400);assert.equal(reset.g.ordinaryBasicCasts.length,0);
});
test('lab basic-input recipe replays the source attack/skill priority for Q and E',()=>{
 for(const command of ['cast-s1','cast-s2']){
  const s=new SimulationSession({scenario:'angela-s2',hero:'arthur',seed:42,rank:1,spinTarget:'hero'});s.command(command);s.advance(1);s.command(command==='cast-s1'?'buffer-s2':'buffer-s1');assert.equal(s.command('buffer-basic'),'Basic input requested');s.advance(command==='cast-s1'?5:4);
  const r=s.report();if(command==='cast-s1'){assert.equal(r.angelaS2Root.accepted,1);assert.notEqual(r.angelaInput.actors[0].common.targetId,null);}else{assert.equal(r.angelaS1Root,undefined);assert.equal(r.angelaInput.actors[0].common.accepted,1);}assert.equal(SimulationSession.fromReplay(s.toReplay()).matched,true);
 }
 assert.throws(()=>new SimulationSession({scenario:'hou-yi-s2',hero:'arthur',seed:42,rank:1,spinTarget:'hero'}).command('buffer-basic'),/belong/);
 const idle=new SimulationSession({scenario:'angela-s2',hero:'arthur',seed:42,rank:1,spinTarget:'hero'});assert.equal(idle.command('buffer-basic'),'Basic input requested');assert.equal(idle.command('buffer-basic'),'Basic input not accepted');assert.equal(SimulationSession.fromReplay(idle.toReplay()).matched,true);
});
