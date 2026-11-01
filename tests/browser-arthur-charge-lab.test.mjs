import test from 'node:test';
import assert from 'node:assert/strict';
import {compileSimulation} from '../scripts/simulation.mjs';
const {SimulationSession}=await compileSimulation("export{SimulationSession}from'../tools/interaction/simulation-session';");
const config=spinTarget=>({scenario:'arthur-basic',hero:'arthur',seed:42,rank:1,spinTarget});
function charged(target='minion'){
  const s=new SimulationSession(config(target));assert.equal(s.command('cast-charge'),'Valiant Charge accepted');
  assert.equal(s.report().basic.self.movementPercentBasisPoints,0);s.advance(1);
  assert.equal(s.report().basic.self.movementPercentBasisPoints,3000);assert.equal(s.report().basic.self.indicatorPresent,true);
  s.command('attack-once');s.advance(1);return s;
}
test('lab public S1 and real attack input create a deferred16603 root and distinct armored primary packets',()=>{
  const s=charged();let b=s.report().basic;
  assert.equal(b.charged.playerRootMs,0);assert.equal(b.targetHealth,2046);assert.equal(b.charged.appliedBaseRequests,0);assert.equal(b.pendingRoots,0);
  const before={...s.game.sceneState().player.pos};s.advance(1);b=s.report().basic;assert.equal(b.activeRootSkill,16603);assert.equal(b.charged.playerRootMs,66);
  assert.notDeepEqual(s.game.sceneState().player.pos,before,'the actual charged root commits its dash');
  assert.equal(b.charged.appliedBaseRequests,1);assert.equal(b.charged.appliedBonusRequests,1);assert.equal(b.targetHealth,1675);
  assert.equal(b.self.indicatorPresent,false);assert.equal(b.self.movementPercentBasisPoints,3000);
  assert.equal(b.targetControl.combineId,166100);assert.equal(b.targetControl.remainingActionMs,434);assert.equal(b.targetMovementRaw,0);
  assert.equal(SimulationSession.fromReplay(s.toReplay()).matched,true);
});
test('lab exposes independent self cleanup and source rule2 rejection of later query contexts',()=>{
  const s=charged();s.advance(4);let b=s.report().basic;assert.equal(s.frames,6);assert.equal(b.charged.playerRootMs,264);
  assert.equal(b.self.movementPercentBasisPoints,0);assert.equal(b.self.movementLeaves,1);assert.equal(b.targetControl.remainingActionMs,236);
  s.advance(1);b=s.report().basic;assert.equal(b.charged.rejected,2);assert.equal(b.targetControl,undefined);assert.equal(b.controlLeaves,1);
  assert.equal(b.targetMovementRaw,4150);assert.equal(b.targetHealth,1675);assert.equal(b.charged.appliedBaseRequests,1);
  s.advance(20);assert.equal(s.report().basic.self.externalChargedRoots,0);assert.equal(s.report().basic.charged.pendingRoots,0);
  assert.equal(SimulationSession.fromReplay(s.toReplay()).matched,true);
});
test('hero comparison retains separate deferred mark damage without the ordinary-minion hit restriction',()=>{
  const s=charged('hero');s.advance(1);assert.equal(s.report().basic.targetHealth,9517);assert.equal(s.report().basic.targetControl,undefined);
  s.advance(1);assert.equal(s.report().basic.marks.markAdds,1);assert.equal(s.report().basic.targetHealth,9517);
  s.advance(6);const b=s.report().basic;assert.equal(s.frames,10);assert.equal(b.marks.appliedMagicalRequests,1);assert.equal(b.targetHealth,9417);
  assert.equal(b.charged.appliedBaseRequests,1);assert.equal(b.charged.appliedBonusRequests,1);assert.equal(b.targetControl,undefined);
  assert.equal(SimulationSession.fromReplay(s.toReplay()).matched,true);
});
test('casting at the saved endpoint replays pending self startup and cooldown rejects remain ordered commands',()=>{
  const s=new SimulationSession(config('minion'));s.command('cast-charge');
  assert.equal(s.command('cast-charge'),'Valiant Charge not ready');
  const recipe=s.toReplay(),r=SimulationSession.fromReplay(recipe);assert.equal(r.matched,true);assert.equal(r.session.frames,0);
  assert.equal(r.session.report().basic.self.movementEntries,0);assert.equal(recipe.commands.length,2);
  s.advance(1);r.session.advance(1);assert.equal(r.session.fingerprint(),s.fingerprint());
  assert.equal(s.command('cast-charge'),'Valiant Charge not ready');assert.equal(s.report().basic.self.movementEntries,1);
  assert.equal(SimulationSession.fromReplay(s.toReplay()).matched,true);
});
test('charge diagnostics enter the expected state only after activation and changed self state is explained',()=>{
  const s=new SimulationSession(config('minion'));assert.equal(Object.hasOwn(JSON.parse(s.fingerprint()),'basicCharge'),false);
  s.command('attack-once');s.advance(6);assert.equal(Object.hasOwn(JSON.parse(s.fingerprint()),'basicCharge'),false);
  const c=charged(),recipe=c.toReplay(),expected=JSON.parse(recipe.expectedFingerprint);expected.basicCharge.self.movementPercentBasisPoints=2999;
  recipe.expectedFingerprint=JSON.stringify(expected);const changed=SimulationSession.fromReplay(recipe);assert.equal(changed.matched,false);
  assert.deepEqual(changed.difference,{path:'$.basicCharge.self.movementPercentBasisPoints',reason:'value',expected:'2999',actual:'3000'});
});
