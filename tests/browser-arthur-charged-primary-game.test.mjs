import test from 'node:test';
import assert from 'node:assert/strict';
import {build} from 'esbuild';
const b=await build({stdin:{contents:"export{Game}from'./src/game';export{sourceToSimulation}from'./src/native-layout';export{getHeroLevelBaseline}from'./src/heroes';",resolveDir:process.cwd()},bundle:true,write:false,platform:'node',format:'esm'});
const {Game,sourceToSimulation,getHeroLevelBaseline}=await import('data:text/javascript;base64,'+Buffer.from(b.outputFiles[0].text+'\n//# sourceURL=virtual:arthur-charged-primary-game\n').toString('base64'));
function fixture(){
 const g=new Game('arthur'),p=g.player;g.units=[p];p.pos=sourceToSimulation({x:-20,z:-20});p.nativeElevation=0;p.attack=getHeroLevelBaseline('arthur',1).attack+99;
 g.waveScheduler={update:()=>[],nextBatchSeconds:Infinity};
 const raw=g.movementRawPosition(p.pos),point=(x,z=0)=>sourceToSimulation({x:(raw.x+x)/1000,z:(raw.z+z)/1000});
 const t=g.createUnit('hero','red',point(1400),{heroId:'angela',hp:50000,maxHp:50000,armor:0,magicArmor:0});return{g,p,t,point};
}
const frame=(g,ms)=>g.updateProjectiles(ms/1000,ms);
function charge(q){q.p.cooldowns[0]=0;assert.equal(q.g.castSkill(0),true);q.g.basicAttack(q.p,q.t);}

test('completed source Move12 dispatches bonus and extra-AD as separate physical requests on the chosen producer pass',()=>{
 const q=fixture();charge(q);assert.equal(q.t.hp,50000);assert.equal(q.g.renderState().arthurCharged.pendingRoots,1);assert.equal(q.g.renderState().arthurCharged.pendingDirectRequests,0);
 frame(q.g,66);assert.equal(q.t.hp,50000-325-99);assert.deepEqual(q.g.arthurChargedPrimary.inspect().map(a=>[a.combineId,a.actionMs]),[[166101,66],[166100,66]]);
 const d=q.g.renderState().arthurCharged;assert.equal(d.appliedBaseRequests,1);assert.equal(d.appliedBonusRequests,1);assert.equal(d.unknownTargetFallbacks,0);
 frame(q.g,66);assert.equal(q.t.hp,50000-424,'one tick per primary, no repeated multiplier hit');
});

test('far selected target advances frozen Move12 in raw steps before offset completion admits direct packets',()=>{
 const q=fixture();q.t.pos=q.point(6000);const before=q.g.movementRawPosition(q.p.pos);charge(q);
 frame(q.g,16);const first=q.g.movementRawPosition(q.p.pos);assert.equal(first.x-before.x,480);assert.equal(first.z,before.z);assert.equal(q.t.hp,50000,'unfinished Move12 cannot dispatch direct packets');assert.equal(q.g.renderState().arthurCharged.appliedBonusRequests,0);
 for(let i=1;i<10;i++)frame(q.g,16);const end=q.g.movementRawPosition(q.p.pos);assert.equal(end.x-before.x,4500);assert.equal(end.z,before.z);assert.equal(q.t.hp,50000-325-99);assert.equal(q.g.renderState().arthurCharged.appliedBonusRequests,1);assert.equal(q.g.renderState().arthurCharged.appliedBaseRequests,1);
});

test('prepared source attack speed scales Move12 root time while immediate primary clocks use the full frame delta',()=>{
 const q=fixture();q.p.itemAttackSpeedRaw=1400;q.t.pos=q.point(6000);const before=q.g.movementRawPosition(q.p.pos);charge(q);
 frame(q.g,66);assert.equal(q.g.renderState().arthurCharged.playerRootMs,75);assert.equal(q.g.movementRawPosition(q.p.pos).x-before.x,2250);assert.equal(q.t.hp,50000);
 frame(q.g,66);assert.equal(q.g.renderState().arthurCharged.playerRootMs,150);assert.equal(q.g.movementRawPosition(q.p.pos).x-before.x,4500);assert.equal(q.t.hp,50000-325-99);assert.deepEqual(q.g.arthurChargedPrimary.inspect().map(a=>a.actionMs),[66,66]);
});

test('zero initial primary delta waits; amount and slot rank are read on the later positive tick',()=>{
 const q=fixture();charge(q);frame(q.g,0);frame(q.g,0);assert.equal(q.t.hp,50000);
 q.p.skillRanks[0]=3;q.p.attack=getHeroLevelBaseline('arthur',1).attack+201;frame(q.g,1);
 assert.equal(q.t.hp,50000-455-201);assert.deepEqual(q.g.arthurChargedPrimary.inspect().map(a=>a.actionMs),[1,1]);
});

test('bonus uses source skill1 rank independently of soul level; base subtracts the chosen level baseline',()=>{
 const q=fixture();q.p.level=15;q.p.attack=getHeroLevelBaseline('arthur',15).attack+99;q.p.skillRanks[0]=1;charge(q);frame(q.g,1);assert.equal(q.t.hp,50000-325-99);
 const r=fixture();r.p.skillRanks[0]=4;charge(r);frame(r.g,1);assert.equal(r.t.hp,50000-520-99);
});

test('each packet takes its own integer physical-armor stage, preserving separate rounding',()=>{
 const q=fixture();q.t.armor=600;q.t.magicArmor=9999;charge(q);frame(q.g,1);assert.equal(q.t.hp,50000-162-49);
 assert.notEqual(q.t.hp,50000-Math.trunc((325+99)/2),'packets cannot be combined before armor truncation');
});

test('signed nonpositive base output cannot become shield gain in the prepared HP adapter',()=>{
 const q=fixture();q.p.attack=getHeroLevelBaseline('arthur',1).attack-65;q.t.shield=1000;charge(q);frame(q.g,1);
 assert.equal(q.t.hp,50000);assert.equal(q.t.shield,675);assert.equal(q.g.renderState().arthurCharged.appliedBaseRequests,1);
});

test('same target primary contexts stop+reject a second direct request, then a later request re-admits',()=>{
 const q=fixture();charge(q);frame(q.g,1);const hp=q.t.hp;charge(q);frame(q.g,1);assert.equal(q.t.hp,hp);assert.equal(q.g.renderState().arthurCharged.rejected,2);
 charge(q);frame(q.g,1);assert.equal(q.t.hp,hp-424);assert.equal(q.g.renderState().arthurCharged.admitted,4);
});

test('cross-caster direct requests share target/combine admission rather than a cast-ID dedup',()=>{
 const q=fixture();charge(q);frame(q.g,1);const ally=q.g.createUnit('hero','blue',q.point(0),{heroId:'arthur',attack:getHeroLevelBaseline('arthur',1).attack+199});
 for(const combineId of [166101,166100])q.g.arthurPendingRootCommands.push({source:ally.id,target:q.t.id,combineId,route:'direct'});frame(q.g,1);assert.equal(q.t.hp,50000-424);assert.equal(q.g.renderState().arthurCharged.rejected,2);
 for(const combineId of [166101,166100])q.g.arthurPendingRootCommands.push({source:ally.id,target:q.t.id,combineId,route:'direct'});frame(q.g,1);assert.equal(q.t.hp,50000-424-325-199);
});

test('base packet adds nominal500ms lane control and excludes hero recipients',()=>{
 const q=fixture();q.t.heroId=undefined;q.t.kind='minion';q.t.nativeUnitKey='166000:1';charge(q);frame(q.g,66);
 assert.equal(q.g.isStunned(q.t),true);assert.equal(q.g.renderState().arthurBasic.controls[0].currentMs,66);
 // Isolate expiry from the later query's rule2 stop/rejection of this parent.
 q.g.arthurChargedRoots=[];q.g.arthurPendingRootCommands=[];
 frame(q.g,434);assert.equal(q.g.isStunned(q.t),true);frame(q.g,1);assert.equal(q.g.isStunned(q.t),false);
 const r=fixture();charge(r);frame(r.g,66);assert.equal(r.g.isStunned(r.t),false);
});

test('all20 source tower/crystal configurations admit the separate primaries without mark or silence',()=>{
 const catalog=new Game('arthur'),targets=catalog.units.filter(u=>u.kind==='tower'||u.kind==='base');assert.equal(targets.length,20);
 for(const original of targets){
  const q=fixture();q.t.heroId=undefined;q.t.kind=original.kind;q.t.nativeConfigId=original.nativeConfigId;q.t.towerOrder=original.towerOrder;
  charge(q);frame(q.g,1);assert.equal(q.g.renderState().arthurCharged.appliedBonusRequests,1);assert.equal(q.g.renderState().arthurCharged.appliedBaseRequests,1);
  assert.equal(q.g.renderState().arthurMarks.pendingChargedAdds,0);assert.equal(q.g.arthurMarks.markState(q.t.id,q.p.id),undefined);assert.equal(q.t.silence,0);assert.equal(q.g.isStunned(q.t),false);
 }
});

test('target death before producer cancels both primaries; death by bonus suppresses later base HP request',()=>{
 const q=fixture();charge(q);q.g.killUnit(q.p,q.t);frame(q.g,1);assert.equal(q.g.renderState().arthurCharged.admitted,0);
 const r=fixture();r.t.hp=1;charge(r);frame(r.g,1);assert.equal(r.t.dead,true);assert.equal(r.g.renderState().arthurCharged.appliedBonusRequests,1);assert.equal(r.g.renderState().arthurCharged.appliedBaseRequests,0);
 assert.equal(r.g.arthurMarks.markState(r.t.id,r.p.id),undefined);
});

test('released primaries may survive source death while stable Unit remains; respawn clears old-life contexts',()=>{
 const q=fixture();charge(q);q.g.updateArthurChargedRoots(1);q.g.killUnit(q.t,q.p);frame(q.g,1);assert.equal(q.t.hp,50000-424);
 const r=fixture();charge(r);frame(r.g,1);const hp=r.t.hp;r.p.dead=true;r.p.respawn=0;r.g.update(.001);assert.ok(r.t.hp>=hp,'ordinary spawn healing may run, old primary cannot hit again');assert.equal(r.g.renderState().arthurCharged.appliedBaseRequests,1);assert.equal(r.g.renderState().arthurCharged.activeContexts,0);assert.equal(r.g.renderState().arthurCharged.pendingRoots,0);
});

test('pause freezes queued primaries and their clocks; unknown families retain a counted legacy fallback',()=>{
 const q=fixture();charge(q);q.g.paused=true;q.g.update(.04);assert.equal(q.t.hp,50000);assert.equal(q.g.renderState().arthurCharged.pendingRoots,1);
 const r=fixture();r.t.heroId=undefined;r.t.kind='monster';charge(r);assert.equal(r.t.hp,50000);frame(r.g,1);assert.ok(r.t.hp<50000);assert.equal(r.g.renderState().arthurCharged.unknownTargetFallbacks,1);assert.equal(r.g.renderState().arthurCharged.pendingDirectRequests,0);
});
