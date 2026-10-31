import test from 'node:test';
import assert from 'node:assert/strict';
import {build} from 'esbuild';
const built=await build({stdin:{contents:"export{Game}from'./src/game';export{sourceToSimulation}from'./src/native-layout';",resolveDir:process.cwd()},bundle:true,write:false,format:'esm',platform:'node'});
const{Game,sourceToSimulation}=await import('data:text/javascript;base64,'+Buffer.from(built.outputFiles[0].text).toString('base64'));
function fixture(hero='angela',ordinaryRegen=false){
 const g=new Game(hero),p=g.player;g.units=[p];p.pos=sourceToSimulation({x:-20,z:-20});p.hp=1000;p.mana=hero==='arthur'?0:100;
 g.updatePlayer=()=>{};g.updateBot=()=>{};g.updateStructure=()=>{};g.waveScheduler={update:()=>[],nextBatchSeconds:Infinity};g.jungleCamps.advanceTo=()=>[];
 g.advanceArthurPassiveActions=()=>{};g.deliverArthurPassive=()=>{};
 if(!ordinaryRegen){g.advanceHeroRegeneration=()=>{};g.advanceManaRegeneration=()=>{};}
 return{g,p,tick:(ms=66)=>{g.updateNativeLogic(ms);g.updateNativeActors(ms);},view:()=>g.renderState().recovery};
}
test('normal Game command defers healing, starts source60s cooldown and delivers five discrete106/32 packets',()=>{
 const f=fixture();assert.equal(f.g.recover(),true);assert.equal(f.g.recover(),false);assert.equal(f.p.hp,1000);assert.equal(f.g.snapshot().recoveryCooldown,0);
 f.tick();assert.equal(f.p.hp,1000);assert.equal(f.p.mana,100);assert.equal(f.view().cooldownStarts,1);assert.equal(f.g.snapshot().recoveryCooldown,59.934);
 f.tick();assert.equal(f.p.hp,1106);assert.equal(f.p.mana,132);for(let i=0;i<14;i++)f.tick();assert.equal(f.p.hp,1106);
 f.tick();assert.equal(f.p.hp,1212);assert.equal(f.p.mana,164);
 for(let i=0;i<61;i++)f.tick();assert.equal(f.p.hp,1530);assert.equal(f.p.mana,260);assert.equal(f.view().effectMs,null);assert.equal(f.view().healthRequests,5);assert.equal(f.view().manaRequests,5);
});
test('Arthur receives source HP packets and no Magic mana request',()=>{
 const f=fixture('arthur');f.g.recover();for(let i=0;i<78;i++)f.tick();assert.equal(f.p.hp,1530);assert.equal(f.p.mana,0);assert.equal(f.view().manaRequests,0);
});
test('pause freezes root, periodic clocks, cooldown and both pools',()=>{
 const f=fixture();f.g.recover();f.tick();f.tick();const before=f.view(),hp=f.p.hp,mana=f.p.mana;f.g.setPaused(true);
 for(let i=0;i<80;i++)f.tick();assert.deepEqual(f.view(),before);assert.equal(f.p.hp,hp);assert.equal(f.p.mana,mana);
 f.g.setPaused(false);for(let i=0;i<15;i++)f.tick();assert.equal(f.p.hp,1212);assert.equal(f.p.mana,164);
});
test('dead actors cannot cast and old-life Recovery actions cannot heal a respawned replacement',()=>{
 const f=fixture();f.g.recover();f.tick();f.tick();const hp=f.p.hp;f.p.dead=true;f.p.respawn=0;f.tick();assert.equal(f.p.dead,false);
 f.p.pos=sourceToSimulation({x:-20,z:-20});f.p.hp=hp;f.p.mana=100;for(let i=0;i<80;i++)f.tick();assert.equal(f.p.hp,hp);assert.equal(f.p.mana,100);assert.equal(f.view().effectMs,null);assert.ok(f.view().cooldownMs>0);
 f.p.dead=true;assert.equal(f.g.recover(),false);
});
test('integer receiver caps both pools without suppressing the separate source request clocks',()=>{
 const f=fixture();f.p.hp=f.p.maxHp-1.75;f.p.mana=f.p.maxMana-1.75;f.g.recover();f.tick();f.tick();assert.equal(f.p.hp,Math.trunc(f.p.maxHp));assert.equal(f.p.mana,Math.trunc(f.p.maxMana));
 for(let i=0;i<76;i++)f.tick();assert.equal(f.view().healthRequests,5);assert.equal(f.view().manaRequests,5);
});
test('ordinary regeneration composes independently with utility packets',()=>{
 const f=fixture('angela',true);f.g.recover();for(let i=0;i<78;i++)f.tick();assert.equal(f.p.hp,1000+530+47);assert.equal(f.p.mana,100+160+18);assert.equal(f.g.renderState().heroRegeneration.requests,1);assert.equal(f.g.renderState().manaRegeneration.requests,6);
});
test('cooldown continues beyond effect cleanup and permits recast at exact source timer expiry',()=>{
 const f=fixture();f.g.recover();for(let i=0;i<78;i++)f.tick();assert.equal(f.g.recover(),false);
 while(f.view().cooldownMs>1000)f.tick(1000);const remaining=f.view().cooldownMs;f.tick(remaining-1);assert.equal(f.g.recover(),false);f.tick(1);assert.equal(f.view().cooldownMs,0);assert.equal(f.g.recover(),true);
});
test('accepted non-monster damage clears only Recovery effect before shield and HP processing',()=>{
 for(const kind of ['hero','tower','base']){
  const f=fixture();f.g.recover();f.tick();f.tick();const source=f.g.createUnit(kind,'red',{...f.p.pos});
  f.p.shield=100;const hp=f.p.hp;f.g.applyDamageAmount(source,f.p,100);assert.equal(f.p.hp,hp);assert.equal(f.p.shield,0);assert.equal(f.view().effectMs,null);assert.equal(f.view().damageInterrupts,1);assert.equal(f.view().rootMs,132);assert.ok(f.view().cooldownMs>0);
  for(let i=0;i<80;i++)f.tick();assert.equal(f.p.hp,hp);assert.equal(f.p.mana,132);assert.equal(f.view().healthRequests,1);
 }
});
test('jungle and lane-minion damage preserve Recovery while accepted zero-output hero hurt can clear it',()=>{
 for(const kind of ['monster','minion']){
  const f=fixture();f.g.recover();f.tick();f.tick();const monster=f.g.createUnit(kind,'red',{...f.p.pos});f.g.applyDamageAmount(monster,f.p,100);
  for(let i=0;i<15;i++)f.tick();assert.equal(f.p.hp,1112);assert.equal(f.p.mana,164);assert.equal(f.view().damageInterrupts,0);
  const hero=f.g.createUnit('hero','red',{...f.p.pos});f.g.applyDamageAmount(hero,f.p,0);assert.equal(f.view().effectMs,null);assert.equal(f.view().damageInterrupts,1);
 }
});
test('friendly rejected damage cannot interrupt Recovery',()=>{
 const f=fixture();f.g.recover();f.tick();f.tick();const ally=f.g.createUnit('hero','blue',{...f.p.pos});f.g.applyDamageAmount(ally,f.p,100);
 assert.notEqual(f.view().effectMs,null);assert.equal(f.view().damageInterrupts,0);
});
