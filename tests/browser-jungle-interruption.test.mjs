import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {createHash} from 'node:crypto';
import {compileSimulation} from '../scripts/simulation.mjs';
const {Game,BrowserJungleCamps,sourceToSimulation}=await compileSimulation("export{Game}from'./game';export{BrowserJungleCamps}from'./browser-jungle-camps';export{sourceToSimulation}from'./native-layout';");
const camps=new BrowserJungleCamps();camps.advanceTo(100000);const spawns=camps.advanceTo(104000);
const view=g=>g.renderState().jungleAttacks;
const point=x=>sourceToSimulation({x:-20+x/1000,z:-20});
function fixture(key='266008:1',spawn=spawns.find(s=>s.plan.member.configuredKey===key)){
 const g=new Game('arthur');g.units=[g.player];g.waveScheduler={update:()=>[],nextBatchSeconds:Infinity};g.jungleCamps.advanceTo=()=>[];
 g.updatePlayer=g.updateBot=g.advanceHeroRegeneration=g.deliverArthurPassive=g.advanceArthurPassiveActions=()=>{};
 g.spawnBrowserJungleMonster(spawn);const m=g.units.find(u=>u.nativeJungleSpawnId===spawn.id);m.pos=point(0);m.nativeElevation=0;
 g.player.pos=point(1000);g.player.hp=g.player.maxHp=1e6;g.player.armor=0;g.player.skillRanks[2]=1;
 return{g,m};
}
function step(g,n=1){for(let i=0;i<n;i++){g.updateNativeLogic(66);g.updateNativeActors(66);}}
function knock(g,m){const id=g.arthurKnockups.request(g.player.id,m.id,true);g.arthurKnockupRequests.set(m,{actionId:id,unavailableReported:false});g.registerArthurUltimateAction('knockup',id,0);return id;}

test('all14 exact row kinds select the retained ordinary factory and omit external delayed-abort contributions',async()=>{
 const proof=JSON.parse(await readFile('public/reference/native-jungle-combat/interruption.json','utf8')),sha=b=>createHash('sha256').update(b).digest('hex');
 for(const d of proof.dependencies)assert.equal(sha(await readFile('public'+d.url)),d.sha256,d.url);
 assert.equal(proof.rows.length,14);assert.equal(proof.rootForbids.length,14);
 for(const row of proof.rows){const b=Buffer.from(row.bytesHex,'hex');assert.equal(b.length,1088);assert.equal(sha(b),row.sha256);assert.equal(b.readInt32LE(),row.skillId);assert.equal(b[0x60],0);assert.equal((row.byteOffset-152)%1088,0);}
 for(const root of proof.rootForbids){assert.equal(root.fields.forbidSkillAbort,true);assert.equal(root.fields.delaySkillAbort,undefined);}
 const end=JSON.parse(await readFile('public/reference/native-jungle-combat/ai-action-end.json','utf8')),factory=end.code.find(c=>c.label==='ordinarySkillFactory').instructions;
 const at=factory.findIndex(i=>i.rva==='0x372871c');assert.deepEqual(factory.slice(at,at+3).map(i=>[i.op,i.args]),[['ldrb','w8, [x8, #0x60]'],['cmp','w8, #1'],['b.ne','#0x3728794']]);
 const reaction=JSON.parse(await readFile('public/reference/native-minion-behavior/reaction-stop.json','utf8')),stop=end.code.find(c=>c.label==='commonExplicitStop');assert.ok(reaction.code.find(c=>c.rva===stop.rva).bytesHex.startsWith(stop.bytesHex));
 assert.equal(proof.factory.vtable,'0x473c798');assert.equal(proof.stopTrack.events[0].startMs,6);
});

test('positive knockup delivery interrupts every configured ordinary camp member without a later attack release',()=>{
 assert.equal(spawns.length,20);
 for(const spawn of spawns){
  const {g,m}=fixture(spawn.plan.member.configuredKey,spawn);g.basicAttack(m,g.player);step(g);assert.equal(view(g).roots.length,1);
  knock(g,m);step(g);assert.equal(view(g).interruptedRoots,1,spawn.id);assert.equal(view(g).roots.length,0,spawn.id);assert.equal(g.jungleRootPoses.size,0,spawn.id);assert.equal(m.animationName,'Stun',spawn.id);
  assert.equal(g.basicCooldownReady(m),false,spawn.id);step(g,10);assert.equal(view(g).interruptedRoots,1,spawn.id);assert.equal(view(g).projectileBirths,0,spawn.id);assert.equal(view(g).damageRequests,0,spawn.id);
 }
});

test('exact6 control entry does not stop a jungle root; Tick7 preserves the newer stun animation',()=>{
 const {g,m}=fixture();g.basicAttack(m,g.player);step(g);knock(g,m);
 g.advanceArthurUltimateHurts(6);assert.equal(view(g).roots.length,1);assert.equal(m.animationName,'Stun');const sequence=m.animationSequence;
 assert.equal(g.renderState().arthurUltimate.physicalFlightUnavailable,1,'own root ForbidMove is outside the tracked flight admission until its stop');
 g.advanceArthurUltimateHurts(1);assert.equal(view(g).roots.length,0);assert.equal(view(g).interruptedRoots,1);assert.equal(m.animationName,'Stun');assert.equal(m.animationSequence,sequence);
});

test('immunity rejects the stop and an ordinary older attack cleanup cannot erase a newer pose',()=>{
 const immune=fixture();immune.g.basicAttack(immune.m,immune.g.player);step(immune.g);immune.m.immune=10;knock(immune.g,immune.m);step(immune.g);
 assert.equal(view(immune.g).interruptedRoots,0);assert.equal(view(immune.g).roots.length,1);assert.equal(immune.g.arthurUltimateControls.has(immune.m.id),false);
 const {g,m}=fixture();g.basicAttack(m,g.player);step(g);m.animationName='Newer pose';m.animationSequence++;const sequence=m.animationSequence;
 step(g,23);assert.equal(view(g).roots.length,0);assert.equal(m.animationName,'Newer pose');assert.equal(m.animationSequence,sequence);
});

test('a released Lizard projectile retains its target, source credit and later damage after interruption',()=>{
 const {g,m}=fixture('266023:1');g.player.pos=point(5000);g.basicAttack(m,g.player);step(g,5);assert.equal(view(g).projectileBirths,1);
 const victim=g.player.id,source=m.id;knock(g,m);step(g);assert.equal(view(g).interruptedRoots,1);assert.equal(view(g).roots.length,0);assert.equal(view(g).projectiles.length,1);
 step(g,12);assert.equal(view(g).damageRequests,1);assert.equal(view(g).latestDamage.targetId,victim);assert.equal(view(g).latestDamage.sourceId,source);assert.equal(g.player.hp,1e6-m.attack);
});

test('a late Jaguar stop preserves its installed next slot and that timer continues through the reaction',()=>{
 const {g,m}=fixture();g.basicAttack(m,g.player);step(g,20);const before=view(g).slots[0];assert.equal(before.selectedSkill,20631);
 knock(g,m);step(g);assert.equal(view(g).interruptedRoots,1);assert.equal(view(g).roots.length,0);assert.equal(view(g).slots[0].selectedSkill,20631);assert.equal(view(g).slots[0].remainingMs,before.remainingMs-66);
 step(g,9);assert.equal(g.basicCooldownReady(m),true);g.basicAttack(m,g.player);assert.equal(view(g).roots[0].skillId,20631);
});

test('an actual Arthur ultimate field stops a nearby configured jungle attack before release and installs ordinary flight',()=>{
 const {g,m}=fixture('266023:1'),enemy=g.createUnit('hero','red',point(3000),{heroId:'angela',hp:10000,maxHp:10000,armor:0,magicArmor:0});
 g.setInput({move:{x:0,y:0},aim:{x:1,y:0},pointerWorld:enemy.pos,attack:false});assert.equal(g.castSkill(2),true);
 step(g,5);g.basicAttack(m,g.player);step(g,2);assert.equal(view(g).acceptedRoots,1);assert.equal(view(g).interruptedRoots,0);
 step(g);assert.equal(view(g).interruptedRoots,1);assert.equal(view(g).roots.length,0);assert.equal(view(g).projectileBirths,0);assert.equal(m.animationName,'Stun');assert.equal(Math.round(m.nativeElevation*1000),495);
 const controls=[...g.arthurUltimateControls.get(m.id)];assert.equal(controls.length,1);assert.ok(controls[0].startsWith('knock:'),'advanced monster damage does not invent the ordinary-minion hurt restriction');
});
