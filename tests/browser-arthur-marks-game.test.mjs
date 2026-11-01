import test from 'node:test';
import assert from 'node:assert/strict';
import {build} from 'esbuild';
const b=await build({stdin:{contents:"export{Game}from'./src/game';export{sourceToSimulation}from'./src/native-layout';export{nativeArmorStage}from'./src/native-mitigation';",resolveDir:process.cwd()},bundle:true,write:false,platform:'node',format:'esm'});
const {Game,sourceToSimulation,nativeArmorStage}=await import('data:text/javascript;base64,'+Buffer.from(b.outputFiles[0].text+'\n//# sourceURL=virtual:arthur-marks-game\n').toString('base64'));
function fixture(){
  const g=new Game('arthur'),p=g.player;g.units=[p];p.pos=sourceToSimulation({x:-20,z:-20});p.nativeElevation=0;p.attack=333;
  g.waveScheduler={update:()=>[],nextBatchSeconds:Infinity};
  const raw=g.movementRawPosition(p.pos),point=(x,z=0)=>sourceToSimulation({x:(raw.x+x)/1000,z:(raw.z+z)/1000});
  const t=g.createUnit('hero','red',point(1400),{heroId:'angela',hp:50000,maxHp:50000,armor:0,magicArmor:0});
  return{g,p,t,point};
}
const frame=(g,ms)=>g.updateProjectiles(ms/1000,ms);
function mark(q){q.g.arthurMarks.request(166120,q.p.id,q.t.id);frame(q.g,1);frame(q.g,1);}
function trigger(g,source,target){g.arthurMarks.request(166130,source.id,target.id);frame(g,1);frame(g,1);frame(g,1);}

test('completed source Move12 queues separate mark and primary actions, never an immediate ADDMARK side effect',()=>{
  const q=fixture();q.g.castSkill(0);q.g.basicAttack(q.p,q.t);const hp=q.t.hp;
  assert.equal(q.g.arthurMarks.markState(q.t.id,q.p.id),undefined);assert.equal(q.g.renderState().arthurMarks.pendingChargedAdds,0);assert.equal(q.g.renderState().arthurCharged.pendingRoots,1);
  frame(q.g,0);assert.equal(q.g.arthurMarks.markState(q.t.id,q.p.id),undefined);frame(q.g,0);assert.equal(q.g.arthurMarks.markState(q.t.id,q.p.id),undefined);
  frame(q.g,1);assert.equal(q.g.arthurMarks.markState(q.t.id,q.p.id),undefined);assert.ok(q.t.hp<hp,'separate immediate primary physical requests have entered');
  const physicalHp=q.t.hp;frame(q.g,1);assert.deepEqual(q.g.arthurMarks.markState(q.t.id,q.p.id),{layers:1,elapsedActorMs:0});assert.equal(q.t.hp,physicalHp,'later non-immediate ADDMARK has no magical damage');
  assert.equal(q.g.renderState().arthurMarks.markAdds,1);
});

test('normal melee166130 waits through trigger, P5 and magical action snapshots',()=>{
  const q=fixture();mark(q);q.g.basicAttack(q.p,q.t);frame(q.g,201);assert.equal(q.t.hp,50000);
  frame(q.g,1);assert.equal(q.t.hp,49667);assert.equal(q.g.renderState().arthurMarks.p5Requests,1);assert.equal(q.g.renderState().arthurMarks.appliedMagicalRequests,0);
  frame(q.g,0);assert.equal(q.t.hp,49667);frame(q.g,1);assert.equal(q.t.hp,49667);frame(q.g,1);assert.equal(q.t.hp,49167);
  assert.equal(q.g.arthurMarks.markState(q.t.id,q.p.id).layers,1,'cost0 retains the mark');
});

test('Whirling Strike requests the same delayed P5 chain after its physical hit',()=>{
  const q=fixture();mark(q);q.p.skillRanks[1]=1;q.g.skillEffect(q.p,'whirling-strike',q.p.pos,100);
  for(let i=0;i<3;i++){frame(q.g,1);q.g.updateAreas(.001,1);}assert.equal(q.t.hp,50000);
  frame(q.g,1);const afterPhysical=q.t.hp;assert.ok(afterPhysical<50000);assert.equal(q.g.renderState().arthurMarks.appliedMagicalRequests,0);
  frame(q.g,1);assert.equal(q.t.hp,afterPhysical);frame(q.g,1);assert.equal(q.t.hp,afterPhysical-500);
});

test('present mark is source-grouped and repeated cost0 triggers remain eligible',()=>{
  const q=fixture();mark(q);const other=q.g.createUnit('hero','blue',q.point(500),{heroId:'arthur'});
  trigger(q.g,other,q.t);assert.equal(q.t.hp,50000);trigger(q.g,q.p,q.t);assert.equal(q.t.hp,49500);trigger(q.g,q.p,q.t);assert.equal(q.t.hp,49000);
  assert.equal(q.g.arthurMarks.markState(q.t.id,q.p.id).layers,1);assert.equal(q.g.arthurMarks.markState(q.t.id,other.id),undefined);
});

test('magical baseline samples current maximum HP, then uses separate current magical defense',()=>{
  const q=fixture();mark(q);q.g.arthurMarks.request(166130,q.p.id,q.t.id);frame(q.g,1);frame(q.g,1);
  q.t.maxHp=60000;q.t.magicArmor=600;q.t.armor=9999;const before=q.t.hp;frame(q.g,1);
  const amount=nativeArmorStage({amount:600,defense:600,targetLevel:q.t.level,flatPenetration:0,percentPenetrationBasisPoints:0,damageType:1}).damage;
  assert.equal(q.t.hp,before-amount);
});

test('aura includes nearby friendly heroes/self and excludes enemy, lane and distant recipients',()=>{
  const q=fixture(),ally=q.g.createUnit('hero','blue',q.point(5000),{heroId:'hou-yi'}),far=q.g.createUnit('hero','blue',q.point(14000),{heroId:'angela'});
  const minion=q.g.createUnit('minion','blue',q.point(2000),{nativeUnitKey:'166000:1'});mark(q);
  assert.equal(q.g.arthurMarks.movementPercent(q.p.id),1000);assert.equal(q.g.arthurMarks.movementPercent(ally.id),1000);
  for(const unit of [q.t,far,minion])assert.equal(q.g.arthurMarks.movementPercent(unit.id),0);
  assert.equal(q.g.renderState().arthurMarks.unsupportedQueries,0);
});

test('aura sphere provider retains native 2D-first height behavior and follows the chosen current owner pose',()=>{
  const q=fixture(),ally=q.g.createUnit('hero','blue',q.point(5000),{heroId:'hou-yi'});ally.nativeElevation=100;
  mark(q);assert.equal(q.g.arthurMarks.movementPercent(ally.id),1000,'XZ hit wins before a3D fallback');
  q.t.pos=q.point(40000);frame(q.g,500);frame(q.g,1);frame(q.g,500);assert.equal(q.g.arthurMarks.movementPercent(ally.id),0,'moving parent outside prevents refresh');
});

test('aura shares the additive channel with boots, equipment, S1 and Afterglow without multiplying percentages',()=>{
  const q=fixture();q.p.speed=3000;q.p.bootFlatMovementRaw=500;q.p.itemMoveSpeedBasisRaw=1000;
  q.g.castSkill(0);q.g.arthurSelf.get(q.p).advance(1);mark(q);
  assert.equal(q.g.moveSpeed(q.p),5250,'3500 × (1+.1+.3+.1)');
  q.p.skillRanks[1]=2;q.g.enterAfterglowSlow(q.p,q.p,169290,1);q.g.enterAfterglowSlow(q.p,q.p,169291,1);assert.equal(q.g.moveSpeed(q.p),4200);
});

test('actor-clock>=5000 expiry rejects triggers independently of the aura action clock',()=>{
  const q=fixture();mark(q);q.g.arthurMarks.advanceActorMarks(q.t.id,4999);assert.equal(q.g.arthurMarks.markState(q.t.id,q.p.id).layers,1);
  q.g.arthurMarks.advanceActorMarks(q.t.id,1);assert.equal(q.g.arthurMarks.markState(q.t.id,q.p.id).layers,0);trigger(q.g,q.p,q.t);assert.equal(q.t.hp,50000);
});

test('target death clears mark/aura ownership while already-created friendly speed lasts to its own1000 boundary',()=>{
  const q=fixture();const baseline=q.g.moveSpeed(q.p);mark(q);assert.ok(q.g.moveSpeed(q.p)>baseline);
  q.g.killUnit(q.p,q.t);assert.equal(q.g.arthurMarks.markState(q.t.id,q.p.id),undefined);assert.equal(q.g.renderState().arthurMarks.pendingChargedAdds,0);
  frame(q.g,999);assert.ok(q.g.moveSpeed(q.p)>baseline);frame(q.g,1);assert.equal(q.g.moveSpeed(q.p),baseline);
});

test('pause freezes manager and actor clocks; chosen respawn cleanup releases old-life ownership',()=>{
  const q=fixture();mark(q);const before=q.g.arthurMarks.markState(q.t.id,q.p.id),stats=q.g.arthurMarks.presentation();q.g.paused=true;q.g.update(.04);
  assert.deepEqual(q.g.arthurMarks.markState(q.t.id,q.p.id),before);assert.deepEqual(q.g.arthurMarks.presentation(),stats);
  q.g.paused=false;q.t.dead=true;q.t.respawn=0;q.g.update(.001);assert.equal(q.g.arthurMarks.markState(q.t.id,q.p.id),undefined);
});
