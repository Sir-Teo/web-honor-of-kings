import test from 'node:test';import assert from 'node:assert/strict';import {build} from 'esbuild';
const built=await build({stdin:{contents:"export{Game}from'./src/game';export{sourceToSimulation}from'./src/native-layout';",resolveDir:process.cwd()},bundle:true,write:false,platform:'node',format:'esm'});
const {Game,sourceToSimulation}=await import('data:text/javascript;base64,'+Buffer.from(built.outputFiles[0].text).toString('base64'));
function fixture(){const g=new Game('angela'),p=g.player;g.units=[p];p.pos=sourceToSimulation({x:-20,z:-20});p.skillRanks=[1,1,1];p.gold=100000;
 g.updatePlayer=()=>{};g.updateBot=()=>{};g.advanceHeroRegeneration=()=>{};g.advanceManaRegeneration=()=>{};g.deliverArthurPassive=()=>{};
 g.jungleCamps.advanceTo=()=>[];g.waveScheduler={update:()=>[],nextBatchSeconds:Infinity};
 const spawn=()=>g.createUnit('hero','red',sourceToSimulation({x:-17,z:-20}),{heroId:'arthur',hp:50000,maxHp:50000,magicArmor:0}),target=spawn();
 return{g,p,target,spawn,view:()=>g.renderState().angelaMovement.player,hit:(ms=66,t=target)=>g.applyAngelaSkillMark(p,t,14210,ms),action:ms=>g.updateProjectiles(ms/1000,ms)};
}
test('passive caster movement counts independently across target marks and is never produced by auxiliary14201',()=>{
 const f=fixture(),other=f.spawn();f.hit();f.hit(66,other);assert.equal(f.target.burns[f.p.id].count,1);assert.equal(other.burns[f.p.id].count,1);assert.equal(f.view().effect.ownLayers,2);assert.equal(f.view().percent64,400);
 f.target.burns[f.p.id]={count:0,elapsedMs:3000};assert.equal(f.view().effect.ownLayers,2);
 f.g.angelaAuxiliaryChildren.push({source:f.p.id,target:f.target.id,sourceLifeId:f.g.jungleLifeId(f.p),targetLifeId:f.g.jungleLifeId(f.target),requestedMs:0,entered:false});
 f.g.advanceAngelaAuxiliaryActions(66);assert.equal(f.target.auxiliaryBurns[f.p.id].count,1);assert.equal(f.view().applications,2);
});
test('ordinary gear and source slow share passive percentage before final speed calculation and own Leave',()=>{
 const f=fixture();assert.equal(f.p.speed,3600);assert.equal(f.g.buyItem('1411'),true);assert.equal(f.g.buyItem('11110'),true);
 assert.equal(f.g.moveSpeed(f.p),4095);f.hit();assert.equal(f.g.moveSpeed(f.p),4173,'3900*(10000+500+200)/10000, not4095*1.02');
 f.g.enterAfterglowSlow(f.p,f.p,169290,1);assert.equal(f.g.moveSpeed(f.p),3685,'shared -1250 slow and +200 passive');
 f.action(1000);f.action(1000);f.g.enterAfterglowSlow(f.p,f.p,169290,1);f.action(934);assert.equal(f.view().effect.currentMs,3000);assert.equal(f.g.moveSpeed(f.p),3685);
 f.action(1);assert.equal(f.view().effect,null);assert.equal(f.g.moveSpeed(f.p),3607,'own Leave preserves equipment and independent slow');
 assert.equal(f.g.sellItem(0),true);assert.equal(f.g.moveSpeed(f.p),3330);
});
test('actual walking consumes additive movement result before native integer travel truncation',()=>{
 const f=fixture();f.p.pos=sourceToSimulation({x:0,z:0});delete f.g.updatePlayer;
 f.g.buyItem('1411');f.g.buyItem('11110');f.hit(1);
 f.g.setInput({move:{x:1,y:0},aim:{x:1,y:0},pointerWorld:{x:0,y:0},attack:false});f.g.update(.04);
 const raw=f.g.movementRawPosition(f.p.pos);assert.equal(raw.x,166);assert.equal(raw.z,0);
 assert.equal(f.view().effect.currentMs,41,'existing movement child gets one Action delta');
});
test('movement uses Action expiry rather than mark Actor expiry, while pause freezes default delivery',()=>{
 const f=fixture();f.hit(66);f.g.advanceActors(3,3000,false);assert.equal(f.target.burns[f.p.id].count,0);assert.equal(f.view().effect.currentMs,66);assert.equal(f.view().percent64,200);
 f.g.setPaused(true);f.g.update(.04);assert.equal(f.g.updateNativeLogic(66),false);assert.equal(f.view().effect.currentMs,66);f.g.setPaused(false);
 f.action(1000);f.action(1000);f.action(934);assert.equal(f.view().percent64,200);f.action(1);assert.equal(f.view().percent64,0);
});
test('real S1 projectile and S2/S3 hurt producers pass their full frame once into fresh movement effect',()=>{
 const s1=fixture();s1.g.fireProjectile(s1.p,s1.target.pos,100,{kind:'skill',effect:'scorching-barrage',pos:{...s1.target.pos},velocity:{x:0,y:0}});s1.action(66);
 assert.equal(s1.view().effect.currentMs,66);assert.equal(s1.view().effect.ownLayers,1);s1.action(66);assert.equal(s1.view().effect.currentMs,132);
 const s2=fixture();s2.g.dealDamage(s2.p,s2.target,100,true,1,14220,66);assert.equal(s2.view().effect.currentMs,66);
 const s3=fixture();s3.g.setInput({move:{x:0,y:0},aim:{x:1,y:0},pointerWorld:s3.target.pos,attack:false});s3.g.skillEffect(s3.p,'blazing-brilliance',s3.target.pos,100);
 s3.action(264);s3.g.updateAreas(.264,264);assert.equal(s3.view(),null);s3.action(66);s3.g.updateAreas(.066,66);assert.equal(s3.view().effect.currentMs,66);
});
test('zero initial frame waits, capped reapplication refreshes and expired own effect restarts at1',()=>{
 const f=fixture();f.hit(0);assert.equal(f.view().percent64,0);f.action(1);assert.equal(f.view().percent64,200);
 for(let i=0;i<12;i++)f.hit(66);assert.equal(f.view().effect.ownLayers,10);assert.equal(f.view().percent64,2000);
 f.action(1000);f.action(1000);f.action(934);f.hit(66);assert.equal(f.view().effect.currentMs,66);assert.equal(f.view().effect.ownLayers,10);
 f.action(1000);f.action(1000);f.action(935);assert.equal(f.view().percent64,0);f.hit(66);assert.equal(f.view().effect.ownLayers,1);
});
test('selected source owner-loss policy removes old-life contribution before later reuse',()=>{
 const f=fixture();f.hit();assert.equal(f.g.moveSpeed(f.p),3672);f.g.jungleActorLives.set(f.p,2);assert.equal(f.g.moveSpeed(f.p),3600);
 f.action(1);assert.equal(f.view(),null);f.hit();assert.equal(f.view().ownerLifeId,f.g.jungleLifeId(f.p));assert.equal(f.view().effect.ownLayers,1);
 f.p.dead=true;f.action(1);assert.equal(f.view(),null);
});
