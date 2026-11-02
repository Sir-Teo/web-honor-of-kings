import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {createHash} from 'node:crypto';
import {compileSimulation} from '../scripts/simulation.mjs';
const {Game,sourceToSimulation,nativeBasicAttackAcceptReplacement}=await compileSimulation("export{Game}from'./game';export{sourceToSimulation}from'./native-layout';export{nativeBasicAttackAcceptReplacement}from'./native-basic-attack-cycle';");
const ids=[14200,14201,14202,16600,16601,16900,16901],hero=id=>id<16000?'angela':id<16900?'arthur':'hou-yi';
const point=x=>sourceToSimulation({x:-20+x/1000,z:-20});
const frame=(g,ms)=>g.updateProjectiles(ms/1000,ms);
function fixture(id=16600){
 const g=new Game(hero(id)),p=g.player;g.units=[p];p.pos=point(0);p.spawn=point(0);p.nativeElevation=0;p.hp=p.maxHp=10000;p.armor=0;p.attack=333;
 g.waveScheduler={update:()=>[],nextBatchSeconds:Infinity};g.jungleCamps.advanceTo=()=>[];g.updatePlayer=g.updateBot=g.advanceHeroRegeneration=g.deliverArthurPassive=g.advanceArthurPassiveActions=()=>{};
 const target=g.createUnit('hero','red',point(1500),{heroId:'angela',hp:10000,maxHp:10000,armor:0,magicArmor:0});
 const incoming=g.createUnit('hero','red',point(3000),{heroId:'arthur',hp:10000,maxHp:10000,armor:0});incoming.skillRanks[2]=1;
 if(![14200,16600,16900].includes(id))g.basicReplacements.set(p,nativeBasicAttackAcceptReplacement(id===14202?14201:id-1,{ordinaryBaseSkinAndUnchangedProgramAdmitted:true,sourceActor0AndSlot0Admitted:true,noDynamicChangeFieldOverridesOrAlternateSkillMapping:true,selectedChangeEventAccepted:true,slotChangeUnitEnabledAndNewConfigAvailable:true}));
 return{g,p,target,incoming};
}
function basic(f){f.g.basicAttack(f.p,f.target);const owner=f.g.heroBasicOwners.get(f.p);assert.ok(owner);owner.root.rate={numerator:1n,denominator:1n};return owner.root;}
function knock(f){const id=f.g.arthurKnockups.request(f.incoming.id,f.p.id,true);f.g.arthurKnockupRequests.set(f.p,{actionId:id,unavailableReported:false});f.g.registerArthurUltimateAction('knockup',id,0);}

test('seven source rows and Forbid windows join the same ordinary factory and executed stop consumers',async()=>{
 const p=JSON.parse(await readFile('public/reference/native-combat/hero-basic-interruption.json','utf8')),sha=b=>createHash('sha256').update(b).digest('hex');
 for(const d of p.dependencies)assert.equal(sha(await readFile('public'+d.url)),d.sha256,d.url);
 assert.deepEqual(p.rows.map(r=>r.skillId),ids);for(const row of p.rows){const b=Buffer.from(row.bytesHex,'hex');assert.equal(b.length,1088);assert.equal(sha(b),row.sha256);assert.equal(b.readInt32LE(),row.skillId);assert.equal(b[0x60],0);assert.equal(row.forbidEvent.startMs,0);assert.equal(row.forbidEvent.properties.forbidMove,true);assert.equal(row.forbidEvent.properties.delaySkillAbort,undefined);}
 assert.equal(p.factory.vtable,'0x473c798');
});

test('delivered knockup stops all seven unreleased basic roots once without resetting cooldown or installed replacement',()=>{
 for(const id of ids){const f=fixture(id),root=basic(f);frame(f.g,100);const cooldown={...f.g.basicCooldowns.get(f.p)},replacement=f.g.basicReplacements.get(f.p);knock(f);frame(f.g,7);
  assert.equal(root.ended,true,String(id));assert.equal(f.g.heroBasicOwners.has(f.p),false);assert.equal(f.g.renderState().ordinaryHeroBasics.interruptedRoots,1);assert.deepEqual(f.g.basicCooldowns.get(f.p),cooldown);assert.equal(f.g.basicReplacements.get(f.p),replacement);
  for(let i=0;i<25;i++)frame(f.g,66);assert.equal(f.target.hp,10000,String(id));assert.equal(f.g.renderState().ordinaryHeroBasics.interruptedRoots,1);assert.equal(f.g.projectiles.filter(p=>p.nativeBasic||p.nativeBasicPending).length,0);
 }
});

test('released projectiles and accepted Arthur hurts survive their stopped parent without another query or shot',()=>{
 for(const id of ids){const f=fixture(id),root=basic(f);frame(f.g,201);assert.ok(f.g.projectiles.some(p=>p.nativeBasicPending)||f.g.arthurBasicHurts.presentation().pendingHurts>0,String(id));
  knock(f);frame(f.g,7);assert.equal(root.ended,true);for(let i=0;i<30;i++)frame(f.g,66);assert.equal(f.target.hp,9667,String(id));assert.equal(f.g.renderState().ordinaryHeroBasics.interruptedRoots,1);
 }
});

test('ranged parents retain declared clamped lifetime after one release, including inclusive movement-lock end',()=>{
 for(const id of ids.filter(id=>hero(id)!=='arthur')){const f=fixture(id),root=basic(f);let releases=0;const fire=f.g.fireProjectile.bind(f.g);f.g.fireProjectile=(source,target,amount,options)=>{if(options?.nativeBasicPending)releases++;return fire(source,target,amount,options);};
  frame(f.g,350);assert.equal(root.released,true);assert.equal(root.ended,false);assert.equal(f.g.moveSpeed(f.p),0);frame(f.g,1);assert.ok(f.g.moveSpeed(f.p)>0);
  frame(f.g,root.durationMs-root.rootMs);assert.equal(root.rootMs,root.durationMs);assert.equal(root.ended,false);assert.equal(f.g.heroBasicOwners.get(f.p).root,root);
  frame(f.g,0);assert.equal(root.ended,false);frame(f.g,1);assert.equal(root.ended,true);assert.equal(f.g.heroBasicOwners.has(f.p),false);assert.equal(releases,1);
 }
});

test('older completion cannot erase a newer root owner and a stop never sweeps all older source roots',()=>{
 const f=fixture(),old=basic(f);old.rate={numerator:2n,denominator:1n};frame(f.g,250);const next=basic(f);frame(f.g,201);frame(f.g,300);
 assert.equal(old.ended,true);assert.equal(f.g.heroBasicOwners.get(f.p).root,next);knock(f);frame(f.g,7);assert.equal(next.ended,true);assert.equal(f.g.heroBasicOwners.has(f.p),false);
 const g=fixture(),first=basic(g);frame(g.g,201);const latest=basic(g);knock(g);frame(g.g,7);assert.equal(first.ended,false);assert.equal(latest.ended,true);assert.equal(g.g.renderState().ordinaryHeroBasics.interruptedRoots,1);
});

test('rejected skill keeps current ownership, while an accepted nonbasic skill invalidates that prepared producer',()=>{
 const rejected=fixture(),root=basic(rejected);assert.equal(rejected.g.castSkill(1),false);assert.equal(rejected.g.heroBasicOwners.get(rejected.p).root,root);
 const f=fixture(),older=basic(f);f.p.skillRanks[1]=1;assert.equal(f.g.castSkill(1),true);assert.equal(f.g.heroBasicOwners.has(f.p),false);knock(f);frame(f.g,7);assert.equal(older.ended,false);assert.equal(f.g.renderState().ordinaryHeroBasics.interruptedRoots,0);
});

test('immunity rejects interruption and death marks every old parent before a possible immediate revival',()=>{
 const immune=fixture(),root=basic(immune);immune.p.immune=10;knock(immune);frame(immune.g,7);assert.equal(root.ended,false);assert.equal(immune.g.renderState().ordinaryHeroBasics.interruptedRoots,0);
 for(const id of [16600,14200]){const f=fixture(id),old=basic(f);f.g.killUnit(f.incoming,f.p);assert.equal(old.ended,true);assert.equal(f.g.heroBasicOwners.has(f.p),false);f.p.dead=false;f.p.hp=10000;frame(f.g,300);assert.equal(f.target.hp,10000);}
});

test('actual incoming Arthur ultimate stops each hero wind-up before it can release and installs normal flight',()=>{
 for(const id of [16600,14200,16900]){const f=fixture(id);assert.equal(f.g.castSkillFor(f.incoming,2,f.p.pos),true);
  const step=()=>{f.g.updateNativeLogic(66);f.g.updateNativeActors(66);};for(let i=0;i<5;i++)step();basic(f);for(let i=0;i<3;i++)step();
  assert.equal(f.g.renderState().ordinaryHeroBasics.interruptedRoots,1,String(id));assert.equal(f.g.heroBasicOwners.has(f.p),false);assert.equal(Math.round(f.p.nativeElevation*1000),495);assert.equal(f.p.animationName,'Stun');
  for(let i=0;i<20;i++)step();assert.equal(f.target.hp,10000,String(id));
 }
});
