import test from 'node:test';
import assert from 'node:assert/strict';
import {build} from 'esbuild';
const built=await build({stdin:{contents:"export{Game}from'./src/game';export{sourceToSimulation}from'./src/native-layout';",resolveDir:process.cwd()},bundle:true,write:false,format:'esm',platform:'node'});
const {Game,sourceToSimulation}=await import('data:text/javascript;base64,'+Buffer.from(built.outputFiles[0].text).toString('base64'));
function fixture(){
 const g=new Game('angela'),p=g.player;g.units=[p];p.pos=sourceToSimulation({x:-20,z:-20});p.skillRanks=[1,1,1];
 g.updatePlayer=()=>{};g.updateBot=()=>{};g.advanceHeroRegeneration=()=>{};g.advanceManaRegeneration=()=>{};g.deliverArthurPassive=()=>{};
 g.jungleCamps.advanceTo=()=>[];g.waveScheduler={update:()=>[],nextBatchSeconds:Infinity};
 const spawn=(kind='hero',options={})=>g.createUnit(kind,kind==='monster'?'neutral':'red',sourceToSimulation({x:-17,z:-20}),{heroId:kind==='hero'?'arthur':undefined,hp:50000,maxHp:50000,magicArmor:0,...options});
 const target=spawn();g.setInput({move:{x:0,y:0},aim:{x:1,y:0},pointerWorld:target.pos,attack:false});
 const step=ms=>{g.updateProjectiles(ms/1000,ms);g.updateAreas(ms/1000,ms);};
 assert.equal(g.skillEffect(p,'blazing-brilliance',target.pos,100),true);
 return{g,p,target,spawn,step,beam:()=>g.renderState().angelaR.beam};
}
test('Game R defers auxiliary14201 entry, never adds a second damaging14200 mark or HP packet',()=>{
 const f=fixture();f.step(300);assert.equal(f.target.burns[f.p.id].count,1);assert.deepEqual(f.target.auxiliaryBurns,{});
 assert.equal(f.beam().auxiliaryRequests,1);const hp=f.target.hp;
 f.step(0);assert.deepEqual(f.target.auxiliaryBurns,{});
 f.step(1);assert.deepEqual(f.target.auxiliaryBurns[f.p.id],{count:1,elapsedMs:0});assert.equal(f.target.hp,hp);assert.equal(f.target.burns[f.p.id].count,1);
 assert.equal(f.beam().auxiliaryEntries,1);
});
test('Game R processes over32 configured candidates and excludes monsters only from auxiliary track',()=>{
 const f=fixture();const targets=[f.target,...Array.from({length:64},()=>f.spawn())];
 const monster=f.spawn('monster',{nativeJungleKey:'266008:1'}),organ=f.spawn('tower');
 f.step(300);assert.equal(f.beam().damageDispatches,66);assert.equal(f.beam().auxiliaryRequests,65);
 assert.ok(monster.hp<50000);assert.equal(organ.hp,50000);f.step(1);
 assert.ok(targets.every(t=>t.burns[f.p.id].count===1&&t.auxiliaryBurns[f.p.id].count===1));assert.deepEqual(monster.auxiliaryBurns,{});
});
test('Game beam backlog can dispatch at unchanged root time but raw-ID history rejects repeat acceptance',()=>{
 const f=fixture();f.step(300);f.step(1000);const hp=f.target.hp,requests=f.beam().auxiliaryRequests;
 f.g.updateAreas(0,0);f.g.updateAreas(0,0);f.g.updateAreas(0,0);
 assert.equal(f.target.hp,hp);assert.equal(f.beam().auxiliaryRequests,requests);
 const query=f.beam().queries[0];assert.ok(query.tracks.every(t=>t.accumulatorMs===0));
 assert.deepEqual(query.tracks.map(t=>t.accepted.map(a=>a.actorId)),[[f.target.id],[f.target.id]]);
});
test('Game ordinary zero-maximum auxiliary children coexist and each enters once later',()=>{
 const f=fixture();f.step(300);f.g.advanceAngelaRActions(250);f.g.updateAngelaBeam(f.g.areas[0],.25);
 assert.equal(f.beam().children.length,2);assert.ok(f.beam().children.every(c=>!c.entered));
 f.g.advanceAngelaAuxiliaryActions(1);assert.equal(f.target.auxiliaryBurns[f.p.id].count,2);const hp=f.target.hp;
 f.g.advanceAngelaAuxiliaryActions(2999);assert.equal(f.beam().children.length,2);
 f.g.advanceAngelaAuxiliaryActions(1);assert.equal(f.beam().children.length,0);assert.equal(f.target.auxiliaryBurns[f.p.id].count,2);assert.equal(f.target.hp,hp);
});
test('auxiliary Action expiry and inclusive Actor mark TTL remain independent, with refresh at cap',()=>{
 const f=fixture();f.step(300);f.step(1);f.g.areas=[];
 f.g.advanceActors(2.999,2999,false);assert.deepEqual(f.target.auxiliaryBurns[f.p.id],{count:1,elapsedMs:2999});
 f.g.advanceActors(.001,1,false);assert.deepEqual(f.target.auxiliaryBurns[f.p.id],{count:0,elapsedMs:3000});
 assert.equal(f.beam().children.length,1,'Actor does not expire child Action');
 for(let i=0;i<12;i++)f.g.angelaAuxiliaryChildren.push({source:f.p.id,target:f.target.id,sourceLifeId:f.g.jungleLifeId(f.p),targetLifeId:f.g.jungleLifeId(f.target),requestedMs:0,entered:false});
 f.g.advanceAngelaAuxiliaryActions(3001);assert.deepEqual(f.target.auxiliaryBurns[f.p.id],{count:10,elapsedMs:0});assert.equal(f.beam().children.length,0);
});
test('Game chosen owner-loss cleanup prevents stale pending child entry after respawn',()=>{
 const f=fixture();f.step(300);f.g.jungleActorLives.set(f.target,2);f.step(1);
 assert.deepEqual(f.target.auxiliaryBurns,{});assert.equal(f.beam().children.length,0);assert.equal(f.beam().auxiliaryOwnerLoss,1);
 f.g.jungleActorLives.set(f.p,2);const hp=f.target.hp;f.step(250);assert.equal(f.target.hp,hp);assert.equal(f.g.areas.length,0);
});
