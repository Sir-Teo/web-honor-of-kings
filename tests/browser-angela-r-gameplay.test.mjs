import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
import {spawnSync} from 'node:child_process';
import {build} from 'esbuild';
const built=await build({stdin:{contents:"export{Game}from'./src/game';export{sourceToSimulation}from'./src/native-layout';",resolveDir:process.cwd()},bundle:true,write:false,format:'esm',platform:'node'});
const {Game,sourceToSimulation}=await import('data:text/javascript;base64,'+Buffer.from(built.outputFiles[0].text).toString('base64'));
function fixture(){const g=new Game('angela'),p=g.player;g.units=[p];p.pos=sourceToSimulation({x:-20,z:-20});p.skillRanks=[1,1,1];p.level=15;p.mana=p.maxMana=10000;p.gold=100000;
 const target=g.createUnit('hero','red',sourceToSimulation({x:-17,z:-20}),{heroId:'arthur',hp:50000,maxHp:50000});
 g.updatePlayer=()=>{};g.updateBot=()=>{};g.jungleCamps.advanceTo=()=>[];g.waveScheduler={update:()=>[],nextBatchSeconds:Infinity};
 g.setInput({move:{x:0,y:0},aim:{x:1,y:0},pointerWorld:target.pos,attack:false});
 return{g,p,target,frame(ms=66){g.updateNativeLogic(ms);g.updateNativeActors(ms);},action(ms){g.updateProjectiles(ms/1000,ms);}};
}
const view=f=>f.g.renderState().angelaR;
const cd=f=>f.g.renderState().heroCooldowns.player.slots[2];
test('historical R proxy policy remains reproducible after its explicit gameplay successor',()=>{
 const text=readFileSync('src/browser-angela-r-self-effect-policy.ts','utf8'),parts=text.split('export const BROWSER_ANGELA_R_SELF_EFFECT_POLICY = '),policy=JSON.parse(parts[1].replace(/ as const;\n$/,''));
 const source=JSON.parse(parts[0].split('export const BROWSER_ANGELA_R_SELF_EFFECT_SOURCE = ')[1].replace(/ as const;\n$/,''));
 const sha=b=>createHash('sha256').update(b).digest('hex');assert.equal(sha(readFileSync('public'+source.proofUrl)),source.proofSha256);assert.equal(sha(readFileSync(source.retainedBrowserGame.path)),source.retainedBrowserGame.sha256);
 assert.equal(policy.effectDurationActionMs,3300);assert.equal(policy.strictPastEnd,true);assert.equal(policy.rootStopClearsProxy,false);assert.deepEqual([policy.shieldCalibration.flat,policy.shieldCalibration.perSoulLevel],[380,15]);assert.match(policy.shieldCalibration.authority,/not-native/);
 const run=spawnSync('python3',['tools/reference/build_angela_r_self_effect_policy.py'],{encoding:'utf8'});assert.equal(run.status,0,run.stderr);assert.equal(readFileSync('src/browser-angela-r-self-effect-policy.ts','utf8'),text);
});
test('Game R does not start CD at acceptance and rejects a second press through exact500 without another energy cost',()=>{
 const f=fixture();assert.equal(f.g.castSkill(2),true);const energy=f.p.mana;
 assert.equal(f.p.cooldowns[2],0);assert.equal(view(f).player.activations,0);assert.equal(f.g.castSkill(2),false);assert.equal(f.p.mana,energy);
 f.action(0);assert.equal(view(f).player.activations,0);f.action(500);
 assert.equal(view(f).player.change.preferredSkillId,14231);assert.equal(view(f).player.root.currentMs,500);assert.equal(f.g.castSkill(2),false);
 assert.equal(view(f).deniedCancels,2);assert.equal(view(f).cancels,0);assert.equal(cd(f).ready,true);assert.equal(f.p.mana,energy);
});
test('Game paired66 phases recover R CD after strict-negative3300 and restart it in same-pass natural stop',()=>{
 const f=fixture();f.g.castSkill(2);for(let i=0;i<50;i++)f.frame();
 assert.equal(view(f).player.root.currentMs,3300);assert.equal(view(f).player.change.remainingMs,0);assert.equal(view(f).player.change.active,true);assert.equal(cd(f).remainingMs,0);
 assert.equal(f.p.channel>0,true);assert.equal(f.g.moveSpeed(f.p),0);assert.equal(view(f).selfEffect.remainingActionMs,0);assert.ok(f.p.shield>0);
 f.frame();assert.equal(cd(f).remainingMs,25000);assert.equal(view(f).player.change.active,false);assert.equal(f.p.channel,0);assert.equal(view(f).selfEffect,null);assert.equal(f.p.shield,0);
 for(let i=0;i<5;i++)f.frame();assert.equal(view(f).player.root.currentMs,3696);assert.equal(cd(f).remainingMs,24670);
 f.g.updateNativeLogic(66);assert.equal(view(f).player.root.stopped,true);assert.equal(view(f).player.cooldownRequests,2);assert.equal(cd(f).remainingMs,25000);f.g.updateNativeActors(66);assert.equal(cd(f).remainingMs,24934);
});
test('Game cancel at501 queues beam cleanup, starts CD before ready rejection and preserves separate self effect',()=>{
 const f=fixture();f.g.castSkill(2);const mana=f.p.mana;f.action(500);f.action(1);const shield=f.p.shield;
 assert.equal(f.g.previewSkill(2),true);assert.equal(f.g.castSkill(2),false);assert.equal(f.p.mana,mana);assert.equal(view(f).cancels,1);
 assert.equal(view(f).player.root.stopQueued,true);assert.equal(view(f).player.root.stopped,false);assert.equal(cd(f).remainingMs,25000);assert.equal(f.p.channel>0,true);
 f.action(1);assert.equal(view(f).player.root.stopped,true);assert.equal(view(f).player.cooldownRequests,2);assert.equal(f.p.channel,0);assert.equal(f.p.forbidMove,0);assert.ok(f.g.moveSpeed(f.p)>0);
 assert.equal(f.g.areas.some(a=>a.kind==='beam'&&a.duration>0),false);assert.equal(f.p.shield,shield);assert.equal(f.p.immune,0);assert.equal(view(f).selfEffect.kind3Count,1);assert.equal(view(f).selfEffect.remainingActionMs,2798);
 for(const ms of [1000,1000,798])f.action(ms);assert.equal(view(f).selfEffect.remainingActionMs,0);assert.equal(f.p.shield,shield);
 f.action(1);assert.equal(view(f).selfEffect,null);assert.equal(f.p.shield,0);assert.equal(f.p.immune,0);assert.equal(cd(f).remainingMs,25000,'Action-only passes do not tick shared Actor CD');
});
test('Game R requests use the current gear and rank cache while already-running fields stay independent',()=>{
 const f=fixture();f.g.castSkill(2);for(let i=0;i<50;i++)f.frame();assert.equal(f.g.buyItem('1214'),true);assert.equal(cd(f).cachedCalculatedMs,23125);
 f.frame();assert.equal(cd(f).remainingMs,23125);f.p.skillPoints=1;assert.equal(f.g.upgradeSkill(2),true);assert.equal(cd(f).cachedCalculatedMs,20812);assert.equal(cd(f).remainingMs,23125);
 for(let i=0;i<5;i++)f.frame();assert.equal(cd(f).remainingMs,22795);f.g.updateNativeLogic(66);assert.equal(cd(f).remainingMs,20812);assert.equal(cd(f).totalMs,20812);f.g.updateNativeActors(66);assert.equal(cd(f).remainingMs,20746);
});
test('Game R root and replacement remain independent when Action and Actor clocks advance separately',()=>{
 const f=fixture();f.g.castSkill(2);for(const ms of [1000,1000,1000,750])f.action(ms);
 assert.equal(view(f).player.root.currentMs,3750);assert.equal(view(f).player.root.stopped,false);assert.equal(view(f).player.change.remainingMs,3300);
 f.action(1);assert.equal(view(f).player.root.stopped,true);assert.equal(cd(f).remainingMs,25000);assert.equal(view(f).player.change.active,true);
 f.g.advanceActors(3.301,3301,false);assert.equal(view(f).player.change.remainingMs,-1);assert.equal(view(f).player.change.active,false);assert.equal(cd(f).remainingMs,25000,'late unit recovery follows and replaces the earlier Actor tick');
});
test('R owns its Action movement/channel window rather than a generic Actor countdown',()=>{
 const f=fixture();f.g.castSkill(2);f.g.advanceActors(1,1000,false);assert.equal(f.p.channel>0,true);assert.equal(cd(f).remainingMs,0);assert.equal(f.g.castSkillFor(f.p,0,f.target.pos),false);assert.equal(f.g.moveSpeed(f.p),0);
 for(const ms of [1000,1000,1000,300])f.action(ms);assert.equal(view(f).player.root.currentMs,3300);assert.equal(f.p.channel>0,true);assert.equal(f.g.moveSpeed(f.p),0);
 f.action(1);assert.equal(f.p.channel,0);assert.ok(f.g.moveSpeed(f.p)>0);assert.equal(f.g.castSkillFor(f.p,0,f.target.pos),true);
});
test('browser death/life policy suppresses root-stop CD but preserves admitted unit recovery and rejects stale-life CD requests',()=>{
 const f=fixture();f.g.castSkill(2);f.frame();f.p.dead=true;f.p.respawn=100;f.action(66);
 assert.equal(view(f).player.root.stopped,true);assert.equal(view(f).player.root.allowStopTracks,false);assert.equal(view(f).ownerLossStops,1);assert.equal(cd(f).remainingMs,0);assert.equal(f.p.shield,0);
 f.g.advanceActors(3.3,3300,false);assert.equal(cd(f).remainingMs,25000);assert.equal(f.p.dead,true);
 const stale=fixture();stale.g.castSkill(2);stale.frame();stale.g.jungleActorLives.set(stale.p,2);stale.action(1);stale.g.advanceActors(3.3,3300,false);
 assert.equal(view(stale).staleCooldownRequests,1);assert.equal(cd(stale).remainingMs,0);
});
test('normal R can be accepted again after its shared cooldown expires without promoting U11',()=>{
 const f=fixture();f.g.castSkill(2);for(let i=0;i<57;i++)f.frame();f.g.advanceHeroCooldownActor(f.p,25000);assert.equal(cd(f).ready,true);
 assert.equal(f.g.castSkill(2),true);assert.equal(view(f).accepted,2);assert.equal(view(f).player.root.currentMs,0);assert.equal(cd(f).remainingMs,0);assert.equal(view(f).unsupportedExecution,0);
});
