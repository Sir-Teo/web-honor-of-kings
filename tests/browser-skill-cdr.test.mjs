import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
import {build} from 'esbuild';
const built=await build({stdin:{contents:"export{Game}from'./src/game';export{sourceToSimulation}from'./src/native-layout';export{BROWSER_SKILL_CDR_PROFILE as P}from'./src/browser-skill-cdr-profile';",resolveDir:process.cwd()},bundle:true,write:false,format:'esm',platform:'node'});
const {Game,sourceToSimulation,P}=await import('data:text/javascript;base64,'+Buffer.from(built.outputFiles[0].text).toString('base64'));
function fixture(hero='angela',index=0,rank=1,basis=0){
 const g=new Game(hero),p=g.player;g.updatePlayer=()=>{};g.updateBot=()=>{};g.units=[p];p.pos=sourceToSimulation({x:-20,z:-20});p.skillRanks[index]=rank;p.mana=p.maxMana=10000;p.haste=basis/10000;
 const target=g.createUnit('hero','red',sourceToSimulation({x:-19,z:-20}),{heroId:'arthur',hp:50000,maxHp:50000});
 return{g,p,target};
}
function cast(f,index){assert.equal(f.g.castSkillFor(f.p,index,f.target.pos),true);if(index===2&&f.p.heroId==='angela'){assert.equal(f.p.cooldowns[index],0);for(let i=0;i<51;i++){f.g.updateProjectiles(.066,66);f.g.advanceActors(.066,66,false);}return f.p.cooldowns[index]*1000;}if(index<2||(index===2&&(f.p.heroId==='arthur'||f.p.heroId==='hou-yi'))){assert.equal(f.p.cooldowns[index],0);f.g.updateProjectiles(.066,66);}return f.p.cooldowns[index]*1000;}
test('browser selected Map20011 cooldown profile authenticates policy, ordinary initialization and source arithmetic',()=>{
 for(const d of P.dependencies)assert.equal(createHash('sha256').update(readFileSync('public'+d.url)).digest('hex'),d.sha256,d.url);
 assert.deepEqual([P.mapId,P.policyId,P.propertyId,P.upper6c,P.lower70],[20011,0,19,4000,0]);
 assert.match(P.policies.storage,/exact basis-point/);assert.match(P.policies.modifiers,/other effect modifiers remain unported/);
});
test('all nine Game skill caches match their whole native owner-CD fixtures at the first recovered source cooldown request',()=>{
 const source=JSON.parse(readFileSync('public/reference/native-combat/skill-cdr.json'));
 const hero={142:'angela',166:'arthur',169:'hou-yi'};let checked=0;
 for(const r of source.fixtures){
  if(!hero[Math.trunc(r.skillId/100)]||r.extra54<0||r.extra54>4000||r.upper6c!==4000||r.lower70!==0||r.upperExtra74!==0||r.skillAdjustment30!==0||r.flat34!==0||!r.ownerValid||r.owner170Byte436!==0)continue;
  if(r.slotIndex!==r.skillId%100/10)continue;
  const f=fixture(hero[Math.trunc(r.skillId/100)],r.slotIndex-1,r.rank,r.extra54);
  assert.equal(Math.round(cast(f,r.slotIndex-1)),r.nativeCalculatedMs,JSON.stringify(r));checked++;
 }
 assert.equal(checked,37);
});
test('a fractional native cooldown truncates to integer milliseconds before the browser seconds bridge',()=>{
 const f=fixture('angela',0,1,3999);assert.equal(cast(f,0),3000);assert.equal(f.p.cooldowns[0],3);
 const rank=fixture('angela',0,2,3333);assert.equal(cast(rank,0),3200);
 const equipped=fixture('angela',2,2);equipped.p.gold=10000;assert.equal(equipped.g.buyItem('1214'),true);
 assert.equal(equipped.p.haste,.075);assert.equal(Math.round(cast(equipped,2)),20812);assert.equal(equipped.p.cooldowns[2],20.812);
});
test('ordinary raw equipment CDR accumulates per instance, caps at the selected4000 and refreshes on sale',()=>{
 const f=fixture();f.p.gold=10000;
 for(let i=0;i<3;i++)assert.equal(f.g.buyItem('1423'),true);
 assert.equal(f.p.inventory.length,3);assert.equal(f.p.haste,.4);assert.equal(cast(f,0),3000);
 assert.equal(f.g.sellItem(0),true);assert.equal(f.p.haste,.3);f.g.updateProjectiles(.351,351);f.p.cooldowns[0]=0;assert.equal(cast(f,0),3500);
 assert.equal(f.g.sellItem(0),true);assert.equal(f.p.haste,.15);f.g.updateProjectiles(.351,351);f.p.cooldowns[0]=0;assert.equal(cast(f,0),4250);
});
test('prepared Flash retains its configured120000 when only ordinary equipment property19 changes',()=>{
 const f=fixture();f.p.gold=10000;for(let i=0;i<3;i++)f.g.buyItem('1423');
 f.g.updatePlayer=()=>{};f.g.jungleCamps.advanceTo=()=>[];f.g.waveScheduler={update:()=>[],nextBatchSeconds:Infinity};
 assert.equal(f.g.flash(),true);f.g.updateNativeLogic(66);assert.equal(f.g.snapshot().flashCooldown,120);f.g.updateNativeActors(66);assert.equal(f.g.snapshot().flashCooldown,119.934);
});
