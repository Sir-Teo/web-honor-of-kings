import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
import {spawnSync} from 'node:child_process';
import {build} from 'esbuild';
const built=await build({stdin:{contents:"export{Game}from'./src/game';export{BrowserAngelaSelfEffect}from'./src/browser-angela-self-effect';export*from'./src/browser-angela-self-effect-profile';",resolveDir:process.cwd()},bundle:true,write:false,format:'esm',platform:'node'});
const {Game,BrowserAngelaSelfEffect:Effect,BROWSER_ANGELA_SELF_EFFECT_SOURCE:source,BROWSER_ANGELA_CONTROL_ROWS:rows}=await import('data:text/javascript;base64,'+Buffer.from(built.outputFiles[0].text).toString('base64'));
function fixture(){const g=new Game('angela'),p=g.player;g.units=[p];p.skillRanks=[1,1,1];p.level=15;p.power=0;p.mana=p.maxMana=10000;
 const enemy=g.createUnit('hero','red',{x:p.pos.x+100,y:p.pos.y},{heroId:'arthur',hp:50000,maxHp:50000});
 g.updatePlayer=()=>{};g.updateBot=()=>{};g.advanceHeroRegeneration=()=>{};g.advanceManaRegeneration=()=>{};g.advanceArthurPassiveActions=()=>{};g.deliverArthurPassive=()=>{};g.jungleCamps.advanceTo=()=>[];g.waveScheduler={update:()=>[],nextBatchSeconds:Infinity};
 g.setInput({move:{x:0,y:0},aim:{x:1,y:0},pointerWorld:enemy.pos,attack:false});
 return{g,p,enemy,action(ms){g.advanceActions(ms/1000,ms,false);},effect(){return g.renderState().angelaR.selfEffect;}};
}
test('selected composition reproduces profile without altering preceding source dependencies',()=>{
 const sha=b=>createHash('sha256').update(b).digest('hex');for(const d of [...source.dependencies,source.generator])assert.equal(sha(readFileSync(d.path)),d.sha256);
 assert.equal(Object.keys(rows).length,20);assert.equal(rows[206001].effectType,2);
 const before=readFileSync('src/browser-angela-self-effect-profile.ts');const r=spawnSync('python3',[source.generator.path],{encoding:'utf8'});assert.equal(r.status,0,r.stderr);assert.deepEqual(readFileSync('src/browser-angela-self-effect-profile.ts'),before);
});
test('Game R has no self effect on acceptance or zero Action, then samples rank/AP once at actual self-hit entry',()=>{
 const f=fixture();assert.equal(f.g.castSkill(2),true);assert.equal(f.p.shield,0);assert.equal(f.p.immune,0);assert.equal(f.effect(),null);
 f.action(0);assert.equal(f.effect(),null);f.g.advanceActors(.066,66,false);assert.equal(f.effect(),null);
 f.p.skillRanks[2]=2;f.p.power=100;f.action(66);assert.equal(f.p.shield,1388);assert.equal(f.effect().amountRank,2);assert.equal(f.effect().effectiveApSnapshot,100);assert.equal(f.effect().remainingActionMs,3234);
 assert.equal(f.g.renderState().angelaR.player.change.remainingMs,3300);assert.equal(f.effect().kind3Count,1);assert.equal(f.p.immune,0);
 f.p.skillRanks[2]=3;f.p.power=1000;f.action(66);assert.equal(f.p.shield,1388);assert.equal(f.effect().remainingActionMs,3168);
});
test('a born child with zero initial interval waits for positive entry and a current amount provider',()=>{
 const e=new Effect({ownerLifeId:'test@1',freshRootCurrentMs:66,fullFrameDeltaMs:0,rank:1,effectiveAp:0});assert.equal(e.inspect().entered,false);assert.equal(e.blocksControl(142291),false);
 assert.throws(()=>e.advanceAction(66),RangeError);assert.equal(e.inspect().requestedActionMs,0);
 e.advanceAction(66,{rank:2,effectiveAp:100});assert.equal(e.inspect().remainingShield,1388);assert.equal(e.inspect().kind3Count,1);
});
test('Game fresh child receives one immediate update and keeps exact3300 events active until post-drain past end',()=>{
 const f=fixture();f.g.castSkill(2);f.action(66);for(const ms of [1000,1000,1000,234])f.action(ms);
 assert.equal(f.effect().requestedActionMs,3300);assert.equal(f.effect().remainingActionMs,0);assert.equal(f.p.shield,850);assert.equal(f.g.angelaRBlocksCombine(f.p,142291),true);
 f.p.immune=2;f.action(1);assert.equal(f.effect(),null);assert.equal(f.p.shield,0);assert.equal(f.p.immune,2,'own kind3 Leave must preserve unrelated generic status');assert.equal(f.g.renderState().angelaR.selfEffectPostDrains,1);
});
test('partial absorption, equality and overshoot follow the independent shield depletion queue before next Action pre-drain',()=>{
 for(const incoming of [849,850,851]){const f=fixture();f.g.castSkill(2);f.action(66);const hp=f.p.hp;
  f.g.applyDamageAmount(f.enemy,f.p,incoming);assert.equal(f.p.shield,Math.max(0,850-incoming));assert.equal(f.p.hp,hp-Math.max(0,incoming-850));
  assert.equal(f.effect().stopQueued,incoming>=850);assert.equal(f.effect().kind3Count,1);f.g.advanceActors(.066,66,false);assert.equal(f.effect().kind3Count,1);
  f.action(0);assert.equal(f.effect()===null,incoming>=850);assert.equal(f.g.renderState().angelaR.player.root.stopped,false);assert.equal(f.p.cooldowns[2],0);
 }
});
test('damage during selected Action traversal retains kind3 until the same-pass post drain and leaves beam/root running',()=>{
 const f=fixture();f.g.castSkill(2);f.action(66);let during;
 f.g.updateAreas=()=>{f.g.applyDamageAmount(f.enemy,f.p,850);during=f.effect();f.g.enterCinderControl(f.enemy,f.p,66);};f.action(66);
 assert.equal(during.stopQueued,true);assert.equal(during.kind3Count,1);assert.equal(f.effect(),null);assert.equal(f.g.isStunned(f.p),false);
 assert.equal(f.g.renderState().angelaR.selfEffectDepletions,1);assert.equal(f.g.renderState().angelaR.selfEffectPostDrains,1);assert.equal(f.p.channel,1);assert.ok(f.g.areas.some(a=>a.kind==='beam'&&a.duration>0));assert.equal(f.p.cooldowns[2],0);
 f.g.updateAreas=()=>{};f.g.enterCinderControl(f.enemy,f.p,66);assert.equal(f.g.isStunned(f.p),true);
});
test('kind3 rejects source control combines while preserving damage and already-admitted control contexts',()=>{
 const f=fixture();f.g.enterAfterglowSlow(f.p,f.p,169290,1);assert.ok(f.g.afterglowSlows.get(f.p));f.g.castSkill(2);f.action(66);
 assert.ok(f.g.afterglowSlows.get(f.p),'adding kind3 does not purge existing controls');
 f.g.enterCinderControl(f.enemy,f.p,66);assert.equal(f.g.isStunned(f.p),false);const old=f.g.afterglowSlows.get(f.p).model.inspect().effects.length;f.g.enterAfterglowSlow(f.p,f.p,169291,1);assert.equal(f.g.afterglowSlows.get(f.p).model.inspect().effects.length,old);
 for(const row of [142291,166190,166390,169390,169396,206001])assert.equal(f.g.angelaRBlocksCombine(f.p,row),true);
 for(const row of [142200,142300,142310,169200])assert.equal(f.g.angelaRBlocksCombine(f.p,row),false);
 const hp=f.p.hp;f.g.applyDamageAmount(f.enemy,f.p,900);assert.equal(f.p.hp,hp-50);assert.equal(f.p.immune,0);
});
test('R cancellation keeps its child, while depletion cannot restart cooldown or remove an unrelated generic immunity status',()=>{
 const f=fixture();f.g.castSkill(2);f.action(501);assert.equal(f.g.castSkill(2),false);const cd=f.p.cooldowns[2];f.action(0);
 assert.ok(f.effect());assert.equal(f.p.shield,850);assert.equal(f.p.channel,0);f.p.immune=4;
 f.g.applyDamageAmount(f.enemy,f.p,850);f.action(0);assert.equal(f.effect(),null);assert.equal(f.p.immune,4);assert.equal(f.p.cooldowns[2],cd);assert.equal(f.g.renderState().angelaR.player.cooldownRequests,2);
});
test('owner life loss removes the old child without admitting a stale shield or kind3 contribution',()=>{
 const f=fixture();f.g.castSkill(2);f.action(66);f.g.jungleActorLives.set(f.p,2);assert.equal(f.g.angelaRBlocksCombine(f.p,142291),false);
 const hp=f.p.hp;f.g.applyDamageAmount(f.enemy,f.p,1);assert.equal(f.effect(),null);assert.equal(f.p.shield,0);assert.equal(f.p.hp,hp-1);f.action(66);assert.equal(f.effect(),null);
});
test('Game screens Arthur, Hou Yi and jungle control requests before their managers while permitting the separate hurt request',()=>{
 const f=fixture();f.g.castSkill(2);f.action(66);const calls=[];
 f.g.arthurKnockups.request=()=>{calls.push('knockup');return 1;};f.g.arthurSilence.request=()=>calls.push('silence');f.g.arthurUltimateHurts.request=()=>{calls.push('hurt');return 2;};f.g.registerArthurUltimateAction=()=>{};
 for(const combineId of [166390,166190,166300])f.g.arthurPendingRootCommands.push({source:f.enemy.id,target:f.p.id,combineId,route:'ultimate-field'});
 f.g.advanceArthurChargedPrimary(66);assert.deepEqual(calls,['hurt']);
 f.g.acceptJungleProjectileSlow(f.g.jungleLifeId(f.enemy),f.g.jungleLifeId(f.p));assert.equal(f.g.jungleProjectileSlows.size,0);
 f.g.houYiUltimate.requestReceiver=()=>calls.push('receiver');f.g.applyHouYiUltimateResult({id:99,sourceId:f.enemy.id},{status:'ok',diagnostics:[],dispatches:[{route:'burst',combineId:169390,targetIdentity:String(f.p.id)}]},66);assert.deepEqual(calls,['hurt']);
});
