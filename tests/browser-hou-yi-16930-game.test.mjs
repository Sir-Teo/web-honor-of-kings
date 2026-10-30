import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {build} from 'esbuild';
const built=await build({stdin:{contents:"export{Game}from'./src/game';export{sourceToSimulation}from'./src/native-layout';export{getHeroLevelBaseline}from'./src/heroes';",resolveDir:process.cwd()},bundle:true,write:false,format:'esm',platform:'node'});
const{Game,sourceToSimulation,getHeroLevelBaseline}=await import('data:text/javascript;base64,'+Buffer.from(built.outputFiles[0].text).toString('base64'));
function fixture({distance=6000,rank=1,extraAD=0,bystander=false}={}){
 const g=new Game('hou-yi'),p=g.player;g.units=[p];p.pos=sourceToSimulation({x:-20,z:-20});p.skillRanks=[1,1,rank];p.mana=p.maxMana=10000;p.attack=getHeroLevelBaseline('hou-yi',p.level).attack+extraAD;
 g.updatePlayer=()=>{};g.updateBot=()=>{};g.waveScheduler={update:()=>[],nextBatchSeconds:Infinity};
 const point=(x,z=0)=>sourceToSimulation({x:-20+x/1000,z:-20+z/1000});
 const t=g.createUnit('hero','red',point(distance),{heroId:'angela',hp:10000,maxHp:10000,armor:0,magicArmor:0,spawn:sourceToSimulation({x:30,z:30})});
 const other=bystander?g.createUnit('hero','red',point(distance,2000),{heroId:'arthur',hp:10000,maxHp:10000,armor:0,magicArmor:0,spawn:sourceToSimulation({x:30,z:30})}):undefined;
 g.setInput({move:{x:0,y:0},aim:{x:t.pos.x-p.pos.x,y:t.pos.y-p.pos.y},pointerWorld:t.pos,attack:false});assert.equal(g.castSkill(2),true);
 const logic=()=>g.updateNativeLogic(66),actors=()=>g.updateNativeActors(66),tick=()=>{logic();actors();};
 return{g,p,t,other,point,logic,actors,tick,state:()=>g.renderState().houYiUltimate};
}
test('Game waits strict300 release, queues its child, starts CD at positive root11 and births/moves only on the next Action snapshot',()=>{
 const f=fixture();assert.equal(f.p.cooldowns[2],0);assert.equal(f.g.renderState().projectiles.length,0);
 f.logic();assert.equal(f.p.cooldowns[2],45);assert.equal(f.p.animationName,'Spell3');assert.equal(f.p.basicAnimation.legacy,true);assert.equal(f.p.basicAnimation.speed,1.3333333730697632);f.actors();
 for(let i=0;i<3;i++)f.tick();assert.equal(f.state().snapshots[0].rootMs,264);assert.equal(f.state().releases,0);
 f.tick();assert.equal(f.state().releases,1);assert.equal(f.state().snapshots[0].childMs,0);assert.equal(f.g.renderState().projectiles.length,0);
 f.tick();const child=f.state().snapshots[0];assert.equal(child.childMs,66);assert.deepEqual(child.actors[0].positionRaw,{x:-18345,y:0,z:-20000});assert.equal(f.state().motionSteps,1);assert.equal(f.state().flightQueries,1);assert.equal(f.t.hp,10000);
});
test('source-heading is resolved at child movement entry instead of reusing the cast target vector',()=>{
 const f=fixture({distance:30000});for(let i=0;i<5;i++)f.tick();f.p.heading=-Math.PI/2;f.tick();
 const actor=f.state().snapshots[0].actors[0];assert.deepEqual(actor.forwardRaw,{x:0,y:0,z:1000});assert.deepEqual(actor.positionRaw,{x:-20000,y:0,z:-18345});
});
test('flight bin gives1000ms control and immediate rank/extraAD physical burst while slow waits for its own later pass',()=>{
 const f=fixture({extraAD:100,bystander:true});for(let i=0;i<8;i++)f.tick();assert.equal(f.t.hp,10000);assert.equal(f.state().appliedHurts,0);
 f.logic();assert.equal(f.t.hp,9080);assert.equal(f.other.hp,9080);assert.equal(f.state().flightRequests,2);assert.equal(f.state().burstRequests,4);assert.equal(f.state().appliedHurts,2);
 assert.equal(f.g.isStunned(f.t),true);assert.equal(f.g.isStunned(f.other),false);assert.equal(f.state().slowEntries,0);assert.equal(f.state().cameraRequests,1);
 const graph=f.state().snapshots[0];assert.equal(graph.childMs,264);assert.equal(graph.burstLocalMs,66);assert.deepEqual(graph.actors.find(a=>a.actorId===3).positionRaw,{x:-14880,y:1200,z:-20000});
 assert.equal(graph.actors.find(a=>a.actorId===2).removalRequested,true);assert.equal(graph.actors.find(a=>a.actorId===2).removed,false);assert.equal(f.g.renderState().projectiles.length,1);
 f.actors();assert.equal(f.g.renderState().projectiles.length,0);assert.equal(f.state().removals,1);assert.equal(f.g.renderState().areas.filter(a=>a.nativeSunArrow).length,1);
 f.tick();assert.equal(f.state().slowEntries,2);assert.equal(f.state().slowContributions.find(s=>s.targetId===f.other.id).percent64,-3000);assert.equal(f.state().secondaryAdds,2);assert.equal(f.state().particleEnters,0);
 f.tick();assert.equal(f.state().particleEnters,2);assert.equal(f.state().auxiliaryActions,2);
});
test('saved slow undo and source visibility contributions leave independently of the direct control and child actor lifetime',()=>{
 const f=fixture({bystander:true});for(let i=0;i<9;i++)f.tick();assert.equal(f.state().visionContributions.find(v=>v.targetId===f.t.id).camp1Kind1,1);
 for(let i=0;i<14;i++)f.tick();assert.equal(f.g.isStunned(f.t),true);f.tick();assert.equal(f.g.isStunned(f.t),false);assert.equal(f.state().slowContributions.length,2);
 // Current source rank/resistance changes cannot change the saved contribution being undone.
 f.p.skillRanks[2]=3;f.tick();assert.equal(f.state().slowContributions.length,0);assert.equal(f.state().secondaryRemoves,2);assert.equal(f.state().particleLeaves,2);assert.equal(f.state().auxiliaryActions,0);
 for(let i=0;i<14;i++)f.tick();assert.equal(f.state().visionContributions.find(v=>v.targetId===f.t.id).camp1Kind1,0);assert.equal(f.state().receivers.pendingActions,0);
 assert.equal(f.g.renderState().areas.filter(a=>a.nativeSunArrow).length,1);
 for(let i=0;i<7;i++)f.tick();assert.equal(f.g.renderState().areas.filter(a=>a.nativeSunArrow).length,0);assert.equal(f.state().removals,2);assert.equal(f.state().appliedHurts,2);
});
test('normal child ends only after its12500 final forward and its separate stop/removal drains',()=>{
 const f=fixture({distance:300000});for(let i=0;i<194;i++)f.tick();assert.equal(f.state().snapshots[0].childMs,12474);assert.equal(f.state().casts,1);assert.equal(f.state().actionStops,0);
 f.tick();assert.equal(f.state().casts,0);assert.equal(f.state().actionStops,1);assert.equal(f.state().removals,1);assert.equal(f.state().appliedHurts,0);assert.equal(f.g.renderState().projectiles.length,0);
});
test('Game reproduces the captured diagonal birth/first66 and two subsequent66 motion endpoints with supplied native world pose/forward',()=>{
 const observed=JSON.parse(readFileSync(new URL('../public/reference/native-combat/hou-yi-16930-native-observation.json',import.meta.url))),[a,b]=observed.motionSamples;
 const f=fixture({distance:30000});f.p.pos=sourceToSimulation({x:a.sourcePosition.x/1000,z:a.sourcePosition.z/1000});
 f.t.pos=sourceToSimulation({x:(a.sourcePosition.x+a.sourceForward.x*10)/1000,z:(a.sourcePosition.z+a.sourceForward.z*10)/1000});
 f.p.heading=Math.atan2(f.t.pos.y-f.p.pos.y,f.t.pos.x-f.p.pos.x);
 for(let i=0;i<6;i++)f.tick();let actor=f.state().snapshots[0].actors[0];assert.deepEqual(actor.forwardRaw,a.sourceForward);assert.deepEqual(actor.positionRaw,a.position);
 f.tick();f.tick();actor=f.state().snapshots[0].actors[0];assert.deepEqual(actor.positionRaw,b.position);assert.equal(f.state().snapshots[0].childMs,198);
});
test('generation reset undoes own effects and source death only cancels an unreleased root',()=>{
 const f=fixture();f.p.dead=true;f.p.respawn=100;f.tick();assert.equal(f.state().casts,0);assert.equal(f.state().births,0);
 const active=fixture({bystander:true});for(let i=0;i<11;i++)active.tick();active.p.dead=true;active.p.respawn=100;active.tick();assert.ok(active.state().casts>0);assert.ok(active.state().receivers.pendingActions>0);
 active.g.resetHouYiUltimateGeneration(active.p);assert.equal(active.state().casts,0);assert.equal(active.state().receivers.pendingActions,0);assert.equal(active.state().auxiliaryActions,0);assert.equal(active.state().slowContributions.length,0);assert.equal(active.g.isStunned(active.t),false);
});
test('rank3 uses the configured1600 base and6000 slow without reapplying burst damage',()=>{
 const f=fixture({rank:3});for(let i=0;i<10;i++)f.tick();assert.equal(f.t.hp,8400);assert.equal(f.state().slowContributions[0].percent64,-6000);
 for(let i=0;i<20;i++)f.tick();assert.equal(f.state().appliedHurts,1);assert.equal(f.state().slowContributions.length,0);assert.equal(f.t.hp,8400);
});
test('a known lane minion cannot stop flight but receives burst damage while organs remain excluded',()=>{
 const f=fixture();const m=f.g.createUnit('minion','red',f.point(5000,1000),{nativeUnitKey:'166003:1',hp:50000,maxHp:50000,armor:0,magicArmor:0,attack:0,speed:0});
 const tower=f.g.createUnit('tower','red',f.point(5000),{hp:50000,maxHp:50000,armor:0,magicArmor:0});
 for(let i=0;i<8;i++)f.tick();const minionBefore=m.hp;f.logic();assert.equal(f.state().flightRequests,2);assert.equal(f.g.isStunned(m),false);assert.equal(f.t.hp,9200);assert.ok(m.hp<minionBefore);assert.equal(tower.hp,50000);assert.equal(f.state().appliedHurts,2);
});
test('flight collision uses current physical Y rather than flattening an elevated target into the arrow',()=>{
 const f=fixture({distance:6000});f.t.nativeElevation=100000;
 for(let i=0;i<14;i++)f.tick();assert.equal(f.state().flightRequests,0);assert.equal(f.state().births,1);assert.equal(f.t.hp,10000);assert.equal(f.state().appliedHurts,0);
});
test('the declared uninterrupted browser policy prevents basic/flash interruption until the700ms input window ends',()=>{
 const f=fixture();f.tick();const sequence=f.p.animationSequence,position={...f.p.pos};
 f.g.basicAttack(f.p,f.t);assert.equal(f.p.animationSequence,sequence);assert.equal(f.g.flash(),false);assert.deepEqual(f.p.pos,position);
 for(let i=0;i<10;i++)f.tick();f.g.basicAttack(f.p,f.t);assert.equal(f.p.animationSequence,sequence+1);assert.equal(f.g.flash(),true);
});
test('unbound jungle geometry is disclosed outside the prepared candidate subset instead of a native nohit claim',()=>{
 const f=fixture(),monster=f.g.createUnit('monster','neutral',f.point(5000),{hp:10000,maxHp:10000});
 assert.equal(f.state().candidateSubset,'known-heroes-configured-lane-and-jungle');assert.deepEqual(f.state().outsideCandidateSubsetIds,[monster.id]);
});
test('exact jungle identity passes flight, receives physical burst and separate slow, and uses its own target height',()=>{
 const f=fixture(),m=f.g.createUnit('monster','neutral',f.point(5000,1000),{nativeJungleKey:'266010:1',nativeConfigId:266010,hp:6300,maxHp:6300});
 assert.deepEqual(f.g.basicTargetInputs(m),{collisionSizeXRaw:500,bulletHeightRaw:1600});
 assert.equal(f.g.arthurMarkActor(m.id).category,'advanced-monster');
 for(let i=0;i<9;i++)f.tick();assert.equal(f.state().appliedHurts,2);assert.equal(m.hp,5708);assert.equal(f.g.isStunned(m),false);assert.equal(f.state().controlEntries,1);
 assert.deepEqual(f.state().outsideCandidateSubsetIds,[]);assert.deepEqual(f.state().configuredJungleKeys,[{id:m.id,key:'266010:1'}]);
 f.tick();assert.equal(f.state().slowContributions.find(s=>s.targetId===m.id).percent64,-3000);assert.equal(f.g.movementPropertyRaw(m),2100);
 for(let i=0;i<15;i++)f.tick();assert.equal(f.state().slowContributions.length,0);assert.equal(f.g.movementPropertyRaw(m),3000);assert.equal(m.hp,5708);
});
test('a configured jungle target alone never triggers hero-only arrow impact',()=>{
 const f=fixture();f.t.dead=true;f.t.respawn=100;
 const boss=f.g.createUnit('monster','neutral',f.point(5000),{nativeJungleKey:'1660221:1',nativeConfigId:1660221,hp:39200,maxHp:39200});
 for(let i=0;i<20;i++)f.tick();assert.equal(f.state().flightRequests,0);assert.equal(f.state().births,1);assert.equal(boss.hp,39200);assert.equal(f.state().appliedHurts,0);assert.equal(boss.armor,400);
 assert.deepEqual(f.g.basicTargetInputs(boss),{collisionSizeXRaw:500,bulletHeightRaw:1900});
});
test('known jungle stat growth uses the selected logical clock and leaves current damaged HP independent',()=>{
 const f=fixture({distance:300000}),m=f.g.createUnit('monster','neutral',f.point(20000),{nativeJungleKey:'266010:1',hp:2000,maxHp:6000});
 f.tick();assert.equal(m.maxHp,6300);assert.equal(m.hp,2000);
 f.g.logicalElapsedMs=90000;f.tick();assert.equal(m.maxHp,7476);assert.equal(m.hp,2000);assert.equal(m.armor,210);
});
