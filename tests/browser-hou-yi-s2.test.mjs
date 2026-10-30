import test from 'node:test';
import assert from 'node:assert/strict';
import {build} from 'esbuild';
const bundle=await build({stdin:{contents:"export{Game}from'./src/game';export{sourceToSimulation}from'./src/native-layout';export{createBrowserHouYiS2Action,advanceBrowserHouYiS2Action}from'./src/browser-hou-yi-s2';",resolveDir:process.cwd()},bundle:true,write:false,platform:'node',format:'esm'});
const{Game,sourceToSimulation,createBrowserHouYiS2Action,advanceBrowserHouYiS2Action}=await import('data:text/javascript;base64,'+Buffer.from(bundle.outputFiles[0].text).toString('base64'));
const display=p=>sourceToSimulation({x:p.x/1000,z:p.z/1000});
function fixture(){const g=new Game('hou-yi');g.units=[g.player];g.player.pos={x:1000,y:800};g.player.skillRanks[1]=1;g.waveScheduler={update:()=>[],nextBatchSeconds:Infinity};return g;}
function target(g,offset={x:0,z:0},options={}){const p=g.movementRawPosition(g.player.pos);return g.createUnit('hero','red',display({x:p.x+offset.x,z:p.z+offset.z}),{heroId:'angela',hp:10000,maxHp:10000,magicArmor:0,speed:3500,...options});}
function cast(g,point=g.player.pos){g.skillEffect(g.player,'afterglow',point,99999);}
function frame(g,ms){g.updateAreas(ms/1000,ms);}
function firstHit(g){for(let i=0;i<30;i++)frame(g,25);return g.areas[0];}

test('browser child startup policy has a250ms root release and independent500ms child hit gate',()=>{
 const g=fixture(),u=target(g);cast(g);frame(g,249);assert.equal(g.areas.length,0);assert.equal(u.hp,10000);
 frame(g,1);const area=g.areas[0];assert.equal(area.nativeAfterglow.requestedChildMs,0,'fresh child is absent from the current manager snapshot');
 frame(g,499);assert.equal(u.hp,10000);frame(g,1);assert.equal(u.hp,9520);
 assert.equal(area.nativeAfterglow.tracks[0].clock.previousChildMs,500);
});
test('center receives two independent source magical amounts; outer ring receives one',()=>{
 const g=fixture(),center=target(g),outer=target(g,{x:2300,z:0}),far=target(g,{x:3500,z:0});cast(g);const area=firstHit(g);
 assert.equal(center.hp,9520);assert.equal(outer.hp,9760);assert.equal(far.hp,10000);
 for(let i=0;i<10;i++)frame(g,25);assert.equal(center.hp,9520);assert.equal(outer.hp,9760);
 assert.equal(area.nativeAfterglow.tracks[0].history.get(center.id).acceptedCount,1);
 assert.equal(area.nativeAfterglow.tracks[1].history.get(center.id).acceptedCount,1);
 assert.equal(g.afterglowSlows.get(center).percent64,-2500);assert.equal(g.afterglowSlows.get(outer).percent64,-1250);
});
test('damage uses rank and bonus physical attack, then integer magical mitigation',()=>{
 const g=fixture(),u=target(g,{x:2300,z:0},{armor:0,magicArmor:600});g.player.attack+=101;g.player.power=9999;g.player.skillRanks[1]=3;
 cast(g);firstHit(g);assert.equal(u.hp,9805,'(240+96+trunc101*.55)/2 truncates to195');
});
test('configured sphere radius ignores legacy radius and rejects strict radial/vertical tangencies',()=>{
 for(const[x,options,hit]of[[3399,{},true],[3400,{},false],[3399,{heroId:'arthur'},true],[3400,{heroId:'arthur'},false],[0,{nativeElevation:5.399},true],[0,{nativeElevation:5.4},false]]){
  const g=fixture(),u=target(g,{x,z:0},{radius:99999,...options});cast(g);firstHit(g);assert.equal(u.hp<10000,hit,JSON.stringify({x,options}));
 }
});
test('each track budgets32 geometric candidates and excludes organs',()=>{
 const g=fixture(),targets=Array.from({length:35},()=>target(g));const organ=g.createUnit('tower','red',{...g.player.pos},{hp:10000,maxHp:10000});cast(g);firstHit(g);
 assert.equal(targets.filter(u=>u.hp===9520).length,32);assert.equal(targets.filter(u=>u.hp===10000).length,3);assert.equal(organ.hp,10000);
});
test('spawn takes source facing at child release while the browser target packet stays fixed',()=>{
 const g=fixture(),p=g.movementRawPosition(g.player.pos),point=display({x:p.x+5000,z:p.z});cast(g,point);g.player.heading=Math.PI/2;frame(g,250);
 const action=g.areas[0].nativeAfterglow;assert.deepEqual(action.positionRaw,g.movementRawPosition(point));assert.ok(action.forwardRaw.z< -990);assert.equal(action.forwardRaw.x,0);
});
test('source10m preview and cast clamp use source metric along both map axes',()=>{
 for(const direction of[{x:1,y:0},{x:0,y:1}]){
  const g=fixture();assert.equal(g.previewSkill(1,direction),true);assert.deepEqual(g.skillPreview.effectRadiiWorld,[3,1.5]);assert.equal(g.skillPreview.guideRadiusWorld,10);
  const origin=g.movementRawPosition(g.player.pos),end=g.movementRawPosition(g.skillPreview.target);assert.ok(Math.abs(Math.hypot(end.x-origin.x,end.z-origin.z)-10000)<=1);
  assert.equal(g.castSkill(1),true);assert.deepEqual(g.afterglowCasts[0].targetRaw,end);
 }
});
test('same-ID slow replaces the old saved contribution; distinct IDs stack and expire strictly after2000ms',()=>{
 const g=fixture(),u=target(g);const before=g.moveSpeed(u);g.enterAfterglowSlow(u,169291,1);g.advanceAfterglowSlows(u,1700);g.enterAfterglowSlow(u,169291,3);
 assert.equal(g.afterglowSlows.get(u).percent64,-1750);assert.equal(g.afterglowSlows.get(u).contexts.length,1);
 g.enterAfterglowSlow(u,169290,1);assert.equal(g.afterglowSlows.get(u).percent64,-3000);assert.ok(g.moveSpeed(u)<before);
 u.itemMoveSpeedBasisRaw=2000;g.advanceAfterglowSlows(u,2000);assert.equal(g.afterglowSlows.get(u).percent64,-3000);
 g.advanceAfterglowSlows(u,1);assert.equal(g.afterglowSlows.has(u),false);assert.equal(u.itemMoveSpeedBasisRaw,2000);assert.ok(g.moveSpeed(u)>before);
});
test('pause freezes action/slow clocks and the adapter cancels children when their source dies',()=>{
 const g=fixture(),u=target(g);cast(g);frame(g,250);g.enterAfterglowSlow(u,169291,1);g.paused=true;g.update(.04);
 assert.equal(g.areas[0].nativeAfterglow.requestedChildMs,0);assert.equal(g.afterglowSlows.get(u).contexts[0].elapsedMs,0);
 g.player.dead=true;frame(g,25);assert.equal(g.areas.length,0);assert.equal(u.hp,10000);
});
test('crossing700ms adds no final query and1000ms remains a separate whole-action endpoint',()=>{
 const a=createBrowserHouYiS2Action({x:0,y:0,z:0},{x:1000,y:0,z:0});assert.equal(advanceBrowserHouYiS2Action(a,499).length,0);
 assert.equal(advanceBrowserHouYiS2Action(a,1).length,2);assert.equal(advanceBrowserHouYiS2Action(a,201).length,0);
 assert.equal(advanceBrowserHouYiS2Action(a,299).length,0);assert.equal(a.ended,false);assert.equal(advanceBrowserHouYiS2Action(a,1).length,0);assert.equal(a.ended,true);
});
