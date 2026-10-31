import test from 'node:test';
import assert from 'node:assert/strict';
import {build} from 'esbuild';
import {readFile} from 'node:fs/promises';
import {createHash} from 'node:crypto';
const built=await build({stdin:{contents:"export{BrowserRecall}from'./src/browser-recall';export{BROWSER_RECALL_PROFILE}from'./src/browser-recall-profile';export{Game}from'./src/game';export{sourceToSimulation}from'./src/native-layout';",resolveDir:process.cwd()},bundle:true,write:false,format:'esm',platform:'node'});
const{BrowserRecall,BROWSER_RECALL_PROFILE:P,Game,sourceToSimulation}=await import('data:text/javascript;base64,'+Buffer.from(built.outputFiles[0].text).toString('base64'));
test('prepared Recall profile authenticates its source boundaries and map speed choice',async()=>{
 for(const d of P.dependencies)assert.equal(createHash('sha256').update(await readFile('public'+d.url)).digest('hex'),d.sha256);
 assert.equal(P.channelMs,7000);assert.equal(P.moveEventDurationMs,200);assert.equal(P.rootDurationMs,9000);
 assert.deepEqual([P.mapId,P.skillId,P.logicSlot],[20011,90005,7]);
 assert.match(P.policies.lifecycle,/native trailing Action\/slot lifecycle unmodeled/);
});
test('strict source event start preserves equality7000 then issues one synchronous return',()=>{
 const r=new BrowserRecall();assert.equal(r.accept(),true);assert.equal(r.accept(),false);
 assert.equal(r.advanceActions(0),false);assert.equal(r.advanceActions(6996),false);
 assert.equal(r.advanceActions(4),false);assert.equal(r.active,true);assert.equal(r.remainingMs,1);
 assert.equal(r.advanceActions(1),true);assert.equal(r.active,false);assert.equal(r.advanceActions(200),false);assert.equal(r.inspect().returned,1);
});
test('66ms Action clock returns on pass107 at7062ms, while a coarse first pass still enters',()=>{
 const r=new BrowserRecall();r.accept();for(let i=0;i<106;i++)assert.equal(r.advanceActions(66),false);
 assert.equal(r.inspect().actionMs,6996);assert.equal(r.advanceActions(66),true);
 r.accept();assert.equal(r.advanceActions(10000),true);assert.equal(r.inspect().returned,2);
 for(const bad of [-1,.5,NaN,Infinity,2147483648])assert.throws(()=>r.advanceActions(bad),RangeError);
});
test('browser cancellation discards the pending request and recast starts a fresh channel',()=>{
 const r=new BrowserRecall();r.accept();r.advanceActions(6996);assert.equal(r.cancel(),true);assert.equal(r.cancel(),false);
 assert.equal(r.advanceActions(66),false);assert.equal(r.accept(),true);assert.equal(r.inspect().actionMs,0);assert.equal(r.remainingMs,7000);
});
function fixture(hero='angela'){
 const g=new Game(hero),p=g.player;g.units=[p];p.pos=sourceToSimulation({x:-20,z:-20});
 g.updatePlayer=()=>{};g.updateBot=()=>{};g.updateStructure=()=>{};g.waveScheduler={update:()=>[],nextBatchSeconds:Infinity};g.jungleCamps.advanceTo=()=>[];
 g.advanceArthurPassiveActions=()=>{};g.deliverArthurPassive=()=>{};g.advanceHeroRegeneration=()=>{};g.advanceManaRegeneration=()=>{};
 return{g,p,tick:(ms=66)=>{g.updateNativeLogic(ms);g.updateNativeActors(ms);},view:()=>g.renderState().recallChannel};
}
test('Game runs Recall in Action phase and resets destination/navigation only after7000 source milliseconds',()=>{
 for(const hero of ['arthur','angela','hou-yi']){
  const f=fixture(hero),start={...f.p.pos};assert.equal(f.g.recall(),true);assert.equal(f.g.snapshot().recallDuration,7);
  for(let i=0;i<106;i++)f.tick();assert.deepEqual(f.p.pos,start);assert.equal(f.view().actionMs,6996);
  f.g.updateNativeLogic(66);assert.deepEqual(f.p.pos,f.p.spawn);assert.equal(f.view().returned,1);assert.equal(f.g.snapshot().recall,0);
  f.g.updateNativeActors(66);assert.equal(f.view().returned,1);assert.equal(f.p.nativeElevation,0);
 }
});
test('pause freezes the channel and second press retains the explicit browser cancellation policy',()=>{
 const f=fixture();f.g.recall();f.tick();const before=f.view();f.g.setPaused(true);for(let i=0;i<120;i++)f.tick();assert.deepEqual(f.view(),before);
 assert.equal(f.g.recall(),false);f.g.setPaused(false);assert.equal(f.g.recall(),true);assert.equal(f.view().active,false);f.tick(1000);assert.equal(f.view().returned,0);
 f.g.recall();assert.equal(f.view().actionMs,0);
});
test('accepted hero, lane minion and jungle damage interrupt Recall before shield absorption; friendly rejection preserves it',()=>{
 for(const kind of ['hero','minion','monster','tower']){
  const f=fixture();f.g.recall();f.tick();f.p.shield=100;const hp=f.p.hp,source=f.g.createUnit(kind,'red',{...f.p.pos});
  f.g.applyDamageAmount(source,f.p,100);assert.equal(f.p.hp,hp);assert.equal(f.view().active,false);
  for(let i=0;i<110;i++)f.tick();assert.equal(f.view().returned,0);
 }
 const f=fixture();f.g.recall();const ally=f.g.createUnit('hero','blue',{...f.p.pos});f.g.applyDamageAmount(ally,f.p,100);assert.equal(f.view().active,true);
});
test('old-life channel cannot return a dead or respawned owner',()=>{
 const f=fixture();f.g.recall();f.tick();f.p.dead=true;f.p.respawn=0;assert.equal(f.g.recall(),false);f.tick();assert.equal(f.p.dead,false);
 f.p.pos=sourceToSimulation({x:-20,z:-20});const pos={...f.p.pos};for(let i=0;i<110;i++)f.tick();assert.deepEqual(f.p.pos,pos);assert.equal(f.view().returned,0);
});
