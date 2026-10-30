import test from'node:test';import assert from'node:assert/strict';import{build}from'esbuild';
const b=await build({stdin:{contents:"export{Game}from'./src/game';export{sourceToSimulation}from'./src/native-layout';",resolveDir:process.cwd()},bundle:true,write:false,platform:'node',format:'esm'});
const{Game,sourceToSimulation}=await import('data:text/javascript;base64,'+Buffer.from(b.outputFiles[0].text+'\n//# sourceURL=virtual:arthur-charge-state\n').toString('base64'));
function fixture(){const g=new Game('arthur');g.units=[g.player];g.player.pos={x:1000,y:800};g.waveScheduler={update:()=>[],nextBatchSeconds:Infinity};const p=g.movementRawPosition(g.player.pos),t=g.createUnit('hero','red',sourceToSimulation({x:(p.x+4500)/1000,z:p.z/1000}),{heroId:'angela',hp:10000,maxHp:10000,armor:0});return{g,t};}
test('accepted S1 overwrites the ordinary cycle with the native16603 replacement',()=>{
 const{g,t}=fixture();g.basicAttack(g.player,t);assert.equal(g.basicReplacements.get(g.player).selectedSkillId,16601);assert.equal(g.castSkill(0),true);
 assert.equal(g.basicReplacements.has(g.player),false);assert.deepEqual(g.arthurChargeReplacements.get(g.player),{selectedSkillId:16603,recoverySkillId:16600,remainingMs:3000,comboMs:3000,comboDurationMs:3000,active:true});assert.equal(g.basicSearchRangeRaw(g.player),6000);
});
test('source selection remains charged at exact3000 even when the old movement timer iszero',()=>{
 const{g,t}=fixture();g.castSkill(0);g.player.charge=0;g.advanceBasicReplacement(g.player,3000);
 assert.equal(g.chargedBasicSelected(g.player),true);assert.equal(g.basicSearchContains(g.player,t),true);assert.equal(g.arthurChargeReplacements.get(g.player).remainingMs,0);
 g.basicAttack(g.player,t);assert.equal(g.chargedBasicSelected(g.player),false);assert.equal(g.basicCooldowns.get(g.player).totalMs,1000);assert.equal(g.arthurChargeReplacements.get(g.player).remainingMs,65);
});
test('strictcrossing recovers ordinary16600 and removes enlarged search independently of positive old proxytimer',()=>{
 const{g,t}=fixture();g.castSkill(0);g.advanceBasicReplacement(g.player,3001);assert.equal(g.player.charge,3);
 assert.equal(g.chargedBasicSelected(g.player),false);assert.equal(g.basicSearchRangeRaw(g.player),2800);assert.equal(g.basicSearchContains(g.player,t),false);
 g.basicAttack(g.player,t);assert.equal(g.player.animationName,'Atk1');assert.equal(g.basicReplacements.get(g.player).selectedSkillId,16601);assert.equal(g.arthurChargeReplacements.has(g.player),false);
});
test('accepted A4 preserves S1 combo clock but normal cycle overwrite wins over its65ms recovery',()=>{
 const{g,t}=fixture();g.castSkill(0);g.advanceBasicReplacement(g.player,400);g.basicAttack(g.player,t);
 assert.deepEqual(g.arthurChargeReplacements.get(g.player),{selectedSkillId:16600,recoverySkillId:16600,remainingMs:65,comboMs:2600,comboDurationMs:3000,active:true});
 g.advanceBasicReplacement(g.player,65);assert.equal(g.arthurChargeReplacements.get(g.player).active,true);g.basicAttack(g.player,t);
 assert.equal(g.arthurChargeReplacements.has(g.player),false);assert.equal(g.basicReplacements.get(g.player).selectedSkillId,16601);g.advanceBasicReplacement(g.player,1);assert.equal(g.basicReplacements.get(g.player).selectedSkillId,16601);
});
test('pause freezes replacement and integer Game clock preserves exactendpoint then strictcrossing',()=>{
 const{g}=fixture();g.units=[g.player];g.castSkill(0);g.paused=true;g.update(.04);assert.equal(g.arthurChargeReplacements.get(g.player).remainingMs,3000);
 g.paused=false;g.advanceBasicReplacement(g.player,2999);g.update(.0005);g.update(.0005);assert.equal(g.arthurChargeReplacements.get(g.player).remainingMs,0);assert.equal(g.chargedBasicSelected(g.player),true);g.update(.001);assert.equal(g.chargedBasicSelected(g.player),false);
});
test('stun-rejected attacks do not consume source selection and browser respawn clears it',()=>{
 const{g,t}=fixture();g.castSkill(0);g.player.stun=1;g.basicAttack(g.player,t);assert.equal(g.arthurChargeReplacements.get(g.player).remainingMs,3000);
 g.player.dead=true;g.player.respawn=0;g.update(.001);assert.equal(g.arthurChargeReplacements.has(g.player),false);assert.equal(g.chargedBasicSelected(g.player),false);assert.equal(g.basicSearchRangeRaw(g.player),2800);
});
