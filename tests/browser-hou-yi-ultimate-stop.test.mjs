import test from 'node:test';
import assert from 'node:assert/strict';
import {compileSimulation} from '../scripts/simulation.mjs';
const {Game,sourceToSimulation,nativeBasicAttackAcceptReplacement,SimulationSession,NATIVE_MINION_ATTACK_SLOTS}=await compileSimulation("export{Game}from'./game';export{sourceToSimulation}from'./native-layout';export{nativeBasicAttackAcceptReplacement}from'./native-basic-attack-cycle';export{SimulationSession}from'../tools/interaction/simulation-session';export{NATIVE_MINION_ATTACK_SLOTS}from'./native-minion-attack-profile';");
const roots=[14200,14201,14202,16600,16601,16900,16901],point=x=>sourceToSimulation({x:-20+x/1000,z:-20});
function fixture(id=16600){
 const g=new Game(id<16000?'angela':id<16900?'arthur':'hou-yi'),p=g.player;g.units=[p];p.pos=point(0);p.nativeElevation=0;p.hp=p.maxHp=10000;p.armor=0;p.attack=333;
 g.waveScheduler={update:()=>[],nextBatchSeconds:Infinity};g.jungleCamps.advanceTo=()=>[];g.updatePlayer=g.updateBot=g.advanceHeroRegeneration=g.deliverArthurPassive=g.advanceArthurPassiveActions=()=>{};
 const victim=g.createUnit('hero','red',point(1500),{heroId:'angela',hp:10000,maxHp:10000,armor:0,magicArmor:0});
 const incoming=g.createUnit('hero','red',point(3000),{heroId:'hou-yi',hp:10000,maxHp:10000});incoming.skillRanks[2]=1;
 if(![14200,16600,16900].includes(id))g.basicReplacements.set(p,nativeBasicAttackAcceptReplacement(id===14202?14201:id-1,{ordinaryBaseSkinAndUnchangedProgramAdmitted:true,sourceActor0AndSlot0Admitted:true,noDynamicChangeFieldOverridesOrAlternateSkillMapping:true,selectedChangeEventAccepted:true,slotChangeUnitEnabledAndNewConfigAvailable:true}));
 return{g,p,victim,incoming};
}
const basic=f=>{f.g.basicAttack(f.p,f.victim);const root=f.g.heroBasicOwners.get(f.p).root;root.rate={numerator:1n,denominator:1n};return root;};
const frame=(g,ms)=>g.updateProjectiles(ms/1000,ms);
const receiver=(g,source,target,combineId=169390,delta=66)=>g.houYiUltimate.requestReceiver({sourceId:source.id,targetId:target.id,combineId,currentFrameDeltaMs:delta},g.houYiUltimateHost(delta));

test('all seven ultimate control bins stop each ordinary hero root on positive receiver entry before installing Stun',()=>{
 for(const id of roots)for(let combine=169390;combine<=169396;combine++){
  const f=fixture(id),root=basic(f);frame(f.g,100);const cooldown={...f.g.basicCooldowns.get(f.p)},replacement=f.g.basicReplacements.get(f.p);
  receiver(f.g,f.incoming,f.p,combine,0);assert.equal(root.ended,false);frame(f.g,1);
  assert.equal(root.ended,true);assert.equal(f.g.renderState().ordinaryHeroBasics.interruptedRoots,1);assert.equal(f.g.renderState().houYiUltimate.rootPolicyRequests,1);assert.equal(f.p.animationName,'Stun');assert.equal(f.g.isStunned(f.p),true);
  assert.deepEqual(f.g.basicCooldowns.get(f.p),cooldown);assert.equal(f.g.basicReplacements.get(f.p),replacement);
  for(let i=0;i<25;i++)frame(f.g,66);assert.equal(f.victim.hp,10000);assert.equal(f.g.renderState().ordinaryHeroBasics.interruptedRoots,1);
 }
});

test('Hou Yi delayed stop preserves already accepted children for all seven hero roots',()=>{
 for(const id of roots){const f=fixture(id),root=basic(f);frame(f.g,201);receiver(f.g,f.incoming,f.p);assert.equal(root.ended,true);assert.equal(f.p.animationName,'Stun');for(let i=0;i<30;i++)frame(f.g,66);assert.equal(f.victim.hp,9667);assert.equal(f.g.renderState().ordinaryHeroBasics.interruptedRoots,1);}
});

test('immune and dead receivers do not stop a current root or replace its pose',()=>{
 for(const state of ['immune','dead']){const f=fixture(),root=basic(f);frame(f.g,100);const sequence=f.p.animationSequence;if(state==='immune')f.p.immune=10;else f.p.dead=true;receiver(f.g,f.incoming,f.p);assert.equal(root.ended,false);assert.equal(f.p.animationSequence,sequence);assert.equal(f.g.renderState().ordinaryHeroBasics.interruptedRoots,0);}
});

test('delivered ultimate control stops all31 configured minion roots without waiting for their release',()=>{
 for(const key of Object.keys(NATIVE_MINION_ATTACK_SLOTS)){
  const s=new SimulationSession({scenario:'minion-basic',hero:'hou-yi',seed:42,rank:1,spinTarget:'hero',minionKey:key}),g=s.game,m=s.minions.source;
  s.command('minion-attack');s.advance(1);const root=g.minionRoots.get(m);assert.ok(root,key);receiver(g,g.player,m);assert.equal(root.action.ended,true,key);assert.equal(s.report().minions.attacks.cancelledRoots,1,key);assert.equal(m.animationName,'Stun');s.advance(5);assert.equal(s.report().minions.attacks.releases,0,key);
 }
});

test('advanced jungle category rejects the ultimate control rather than inheriting ordinary-minion interruption',()=>{
 const s=new SimulationSession({scenario:'jungle-attack',hero:'hou-yi',seed:42,rank:1,spinTarget:'hero',jungleKey:'266023:1'}),g=s.game;
 s.command('jungle-attack');s.advance(1);const before=s.report().jungle;const source=g.units.find(u=>u.nativeJungleSpawnId);assert.ok(source);receiver(g,g.player,source);const after=s.report().jungle;assert.equal(after.interruptedRoots,0);assert.deepEqual(after.roots,before.roots);assert.equal(g.isStunned(source),false);
});

test('actual incoming Hou Yi ultimate interrupts each hero wind-up before release',()=>{
 for(const id of [16600,14200,16900]){const f=fixture(id);assert.equal(f.g.castSkillFor(f.incoming,2,f.p.pos),true);const step=()=>{f.g.updateNativeLogic(66);f.g.updateNativeActors(66);};for(let i=0;i<5;i++)step();basic(f);for(let i=0;i<3;i++)step();assert.equal(f.g.renderState().ordinaryHeroBasics.interruptedRoots,1,String(id));assert.equal(f.p.animationName,'Stun');assert.equal(f.g.isStunned(f.p),true);for(let i=0;i<20;i++)step();assert.equal(f.victim.hp,10000,String(id));}
});
