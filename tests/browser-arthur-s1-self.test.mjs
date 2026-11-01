import test from 'node:test';
import assert from 'node:assert/strict';
import {build} from 'esbuild';
const b=await build({stdin:{contents:"export{Game}from'./src/game';export{BrowserArthurS1Self}from'./src/browser-arthur-s1-self';export{sourceToSimulation}from'./src/native-layout';",resolveDir:process.cwd()},bundle:true,write:false,format:'esm',platform:'node'});
const {Game,BrowserArthurS1Self,sourceToSimulation}=await import('data:text/javascript;base64,'+Buffer.from(b.outputFiles[0].text+'\n//# sourceURL=virtual:arthur-self-game\n').toString('base64'));
function fixture(){
  const g=new Game('arthur');g.units=[g.player];g.player.pos=sourceToSimulation({x:-20,z:-20});g.waveScheduler={update:()=>[],nextBatchSeconds:Infinity};
  const a=g.movementRawPosition(g.player.pos);
  const target=g.createUnit('hero','red',sourceToSimulation({x:(a.x+4000)/1000,z:a.z/1000}),{heroId:'angela',hp:10000,maxHp:10000,armor:0});
  return {g,player:g.player,target};
}

test('S1 self root waits at0, then immediate contexts get full current delta once',()=>{
  const s=new BrowserArthurS1Self();s.acceptSkill();s.advance(0);assert.equal(s.movementPercentBasisPoints(),0);assert.equal(s.presentation().indicatorPresent,false);
  s.advance(33);assert.equal(s.movementPercentBasisPoints(),3000);assert.equal(s.presentation().movementActionMs,33);assert.equal(s.presentation().indicatorActionMs,33);
  s.advance(33);assert.equal(s.presentation().movementActionMs,66);assert.equal(s.movementEntries,1);assert.equal(s.indicatorEntries,1);
});

test('periodic frequency0 never re-adds contribution and own3000 equality remains active',()=>{
  const s=new BrowserArthurS1Self();s.acceptSkill();for(let i=0;i<100;i++)s.advance(30);
  assert.equal(s.presentation().movementActionMs,3000);assert.equal(s.movementPercentBasisPoints(),3000);assert.equal(s.movementEntries,1);assert.equal(s.movementLeaves,0);assert.equal(s.presentation().indicatorPresent,true);
  s.advance(0);assert.equal(s.movementPercentBasisPoints(),3000);s.advance(1);assert.equal(s.movementPercentBasisPoints(),0);assert.equal(s.movementLeaves,1);assert.equal(s.indicatorLeaves,1);
  s.advance(100);assert.equal(s.movementLeaves,1);
});

test('A4 indicator Tick0 and movement Tick250 have distinct strict boundaries',()=>{
  const s=new BrowserArthurS1Self();s.acceptSkill();s.advance(1);s.acceptChargedAttack();s.advance(0);assert.equal(s.presentation().indicatorPresent,true);
  s.advance(1);assert.equal(s.presentation().indicatorPresent,false);assert.equal(s.movementPercentBasisPoints(),3000);
  s.advance(249);assert.equal(s.movementPercentBasisPoints(),3000);assert.equal(s.movementLeaves,0);
  s.advance(0);assert.equal(s.movementPercentBasisPoints(),3000);s.advance(1);assert.equal(s.movementPercentBasisPoints(),0);assert.equal(s.movementLeaves,1);
  s.advance(100);assert.equal(s.movementLeaves,1);assert.equal(s.indicatorLeaves,1);
});

test('separate natural effect expiry can precede A4 removal without duplicate undo',()=>{
  const s=new BrowserArthurS1Self();s.acceptSkill();s.advance(2900);s.acceptChargedAttack();s.advance(100);assert.equal(s.movementPercentBasisPoints(),3000);
  s.advance(1);assert.equal(s.movementPercentBasisPoints(),0);assert.equal(s.movementLeaves,1);s.advance(200);assert.equal(s.movementLeaves,1);
});

test('explicit browser max-one recast policy exits old instance before fresh entry',()=>{
  const s=new BrowserArthurS1Self();s.acceptSkill();s.advance(33);s.acceptSkill();s.advance(33);
  assert.equal(s.movementPercentBasisPoints(),3000);assert.equal(s.movementEntries,2);assert.equal(s.movementLeaves,1);assert.equal(s.presentation().movementActionMs,33);
  s.reset();assert.equal(s.movementPercentBasisPoints(),0);assert.equal(s.movementLeaves,2);assert.equal(s.presentation().pendingRoots,0);
});

test('Game adds Arthur to existing percent64 before multiplication over base plus boots',()=>{
  const {g,player}=fixture();player.speed=3000;player.bootFlatMovementRaw=500;player.itemMoveSpeedBasisRaw=1000;
  assert.equal(g.moveSpeed(player),3850);assert.equal(g.castSkill(0),true);const self=g.arthurSelf.get(player);self.advance(0);assert.equal(g.moveSpeed(player),3850);
  self.advance(1);assert.equal(g.moveSpeed(player),4900,'3500×1.4, rather than final3850×1.3');
  player.skillRanks[1]=2;g.enterAfterglowSlow(player,player,169290,1);g.enterAfterglowSlow(player,player,169291,1);assert.equal(g.moveSpeed(player),3850,'same-channel slow and Arthur cancel before other percent');
  self.advance(3000);assert.equal(g.moveSpeed(player),2800,'expiry removes only Arthur saved3000');assert.equal(player.itemMoveSpeedBasisRaw,1000);assert.equal(g.afterglowSlows.get(player).model.movementPercentBasisPoints(),-3000);
});

test('accepted charged attack drives self removal from its Game root while independent effect clocks remain separate',()=>{
  const {g,player,target}=fixture(),baseline=g.moveSpeed(player);g.castSkill(0);const self=g.arthurSelf.get(player);self.advance(1);const boosted=g.moveSpeed(player);assert.ok(boosted>baseline);
  g.basicAttack(player,target);assert.equal(g.chargedBasicSelected(player),false);assert.equal(player.charge,0);assert.equal(g.moveSpeed(player),boosted);
  self.advance(250);assert.equal(self.presentation().indicatorPresent,true,'external root does not get a second internal clock');
  g.updateProjectiles(.1,100);g.updateProjectiles(.15,150);assert.equal(self.presentation().indicatorPresent,false);assert.equal(self.movementPercentBasisPoints(),3000);assert.equal(g.moveSpeed(player),0,'source root movement restriction remains active');
  g.updateProjectiles(.001,1);assert.equal(self.movementPercentBasisPoints(),0);g.updateProjectiles(.25,250);
  assert.equal(g.arthurMarks.movementPercent(player.id),1000);assert.equal(g.moveSpeed(player),baseline*1.1,'root restriction has crossed500; separate friendly aura remains');
});

test('pause freezes self clocks; chosen respawn cleanup removes contribution and pending roots',()=>{
  const {g,player}=fixture(),baseline=g.moveSpeed(player);g.units=[player];g.castSkill(0);g.update(.001);const self=g.arthurSelf.get(player);const before=self.presentation();
  g.paused=true;g.update(.04);assert.deepEqual(self.presentation(),before);g.paused=false;
  player.dead=true;player.respawn=0;g.update(.001);assert.equal(g.arthurSelf.has(player),false);assert.equal(self.movementPercentBasisPoints(),0);assert.equal(self.presentation().pendingRoots,0);assert.equal(g.moveSpeed(player),baseline);
});

test('invalid deltas cannot corrupt the independent self context',()=>{
  const s=new BrowserArthurS1Self();s.acceptSkill();s.advance(1);const before=s.presentation();for(const dt of [-1,.5,NaN,2147483647])assert.throws(()=>s.advance(dt),RangeError);assert.deepEqual(s.presentation(),before);
});
