import test from'node:test';import assert from'node:assert/strict';import{build}from'esbuild';
const b=await build({stdin:{contents:"export*from'./src/browser-creep-income';export{Game}from'./src/game';export{sourceToSimulation}from'./src/native-layout';",resolveDir:process.cwd()},bundle:true,write:false,format:'esm',platform:'node'});
const api=await import('data:text/javascript;base64,'+Buffer.from(b.outputFiles[0].text+'\n//# sourceURL=virtual:creep-income-tests\n').toString('base64'));
const hero=(id,x=0,alive=true)=>({id,team:'blue',alive,positionRaw:{x,z:0}});
const request={configuredKey:'266010:1',kind:'jungle',managerMilliseconds:31020,attackerType:4,camp:'blue',creditedHeroId:1,rangeOriginRaw:{x:0,z:0},heroes:[hero(1)]};
function isolated(){const g=new api.Game('arthur');g.units=[g.player];g.player.pos=api.sourceToSimulation({x:0,z:0});return g;}
function creep(g,kind='monster',key='266010:1'){return g.createUnit(kind,'neutral',api.sourceToSimulation({x:1,z:0}),{hp:100,maxHp:100,...(kind==='monster'?{nativeJungleKey:key}:{nativeUnitKey:key})});}

test('one credited hero receives separate source range and last-hit shares for jungle and lane creeps',()=>{
 const r=api.planBrowserCreepIncome(request);assert.deepEqual(r.awards,[{heroId:1,gold:106,experience:180}]);
 assert.equal(r.getters.goldGetter,71);assert.equal(r.getters.experienceGetter,150);
 assert.deepEqual(r.distributions.map(d=>d.attackRuleIndex),[3,3,3,3]);
 const lane=api.planBrowserCreepIncome({...request,configuredKey:'1660000:1',kind:'lane'});assert.deepEqual(lane.awards,[{heroId:1,gold:46,experience:51}]);
 const jag=api.planBrowserCreepIncome({...request,configuredKey:'266008:1'});assert.deepEqual(jag.awards,[{heroId:1,gold:34,experience:49}]);
});
test('two heroes use exact count-stage rounding and a separate last-hit recipient count',()=>{
 const r=api.planBrowserCreepIncome({...request,heroes:[hero(1),hero(2,9000)]});
 assert.deepEqual(r.awards,[{heroId:1,gold:91,experience:105},{heroId:2,gold:56,experience:75}]);
 const ranged=api.planBrowserCreepIncome({...request,heroes:[hero(1,30000),hero(2,10000)]});assert.deepEqual(ranged.awards,[{heroId:1,gold:106,experience:180}]);
 assert.ok(r.distributions.filter(d=>d.memberIndex===1).every(d=>d.recipientIds.length===1));
});
test('minion and structure last hits do not invent hero kill credit; jungle structure XP zero survives',()=>{
 const minion=api.planBrowserCreepIncome({...request,attackerType:3,creditedHeroId:null});assert.deepEqual(minion.awards,[{heroId:1,gold:71,experience:150}]);
 assert.ok(minion.distributions.every(d=>d.attackRuleIndex===2));
 const tower=api.planBrowserCreepIncome({...request,attackerType:2,creditedHeroId:null});assert.deepEqual(tower.awards,[{heroId:1,gold:71,experience:0}]);
 assert.ok(tower.distributions.every(d=>d.attackRuleIndex===1));
});
test('reward growth uses strict native row boundaries, exact configured families and explicit unfinished policies',()=>{
 const a=api.planBrowserCreepIncome({...request,managerMilliseconds:90000}),b=api.planBrowserCreepIncome({...request,managerMilliseconds:90001});
 assert.ok(b.getters.experienceGetter>a.getters.experienceGetter);assert.equal(b.allocationGroupPolicy,4);
 for(const field of['nativeRecipientCallbacksComplete','equipmentAndHunterPoliciesInstalled','outerIncomeModifiersInstalled','nativeFinalCommitComplete'])assert.equal(b[field],false);
 assert.equal(api.planBrowserCreepIncome({...request,configuredKey:'unknown'}),null);assert.throws(()=>api.planBrowserCreepIncome({...request,kind:'lane'}),/family/);
});
test('Game commits configured kill income once and feeds exact experience into existing level progression',()=>{
 const g=isolated(),target=creep(g),gold=g.player.gold;
 g.applyDamageAmount(g.player,target,1000);assert.equal(target.dead,true);assert.equal(g.player.gold-gold,106);assert.equal(g.player.level,2);assert.equal(g.player.xp,20);
 const first=g.renderState().creepIncome;assert.equal(first.kills,1);assert.equal(first.experienceAwarded,180);
 g.killUnit(g.player,target);g.applyDamageAmount(g.player,target,1000);assert.equal(g.player.gold-gold,106);assert.equal(g.renderState().creepIncome.kills,1);
});
test('Game uses raw ten-metre sharing and credited-hero preappend rather than the old650 simulation radius',()=>{
 const g=isolated(),target=creep(g,'minion','1660000:1');target.team='red';
 g.player.pos=api.sourceToSimulation({x:30,z:0});
 const friend=g.createUnit('hero','blue',api.sourceToSimulation({x:10,z:0}),{heroId:'angela'}),edge=g.createUnit('hero','blue',api.sourceToSimulation({x:11,z:0}),{heroId:'hou-yi'});
 const before=[g.player.gold,friend.gold,edge.gold];g.applyDamageAmount(g.player,target,1000);
 assert.deepEqual([g.player.gold-before[0],friend.gold-before[1],edge.gold-before[2]],[39,24,0]);
 assert.equal(g.renderState().creepIncome.latest.getters.goldGetter,31);assert.equal(g.renderState().creepIncome.unsupported,0);
});
