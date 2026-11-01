import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {createHash} from 'node:crypto';
import {compileSimulation} from '../scripts/simulation.mjs';
const {BrowserArthurBasicHurts,Game,sourceToSimulation,NATIVE_ARTHUR_PRIMARY_READMISSION_SOURCE,SimulationSession}=await compileSimulation(
  "export{BrowserArthurBasicHurts}from'./browser-arthur-basic-hurts';export{Game}from'./game';export{sourceToSimulation}from'./native-layout';export{NATIVE_ARTHUR_PRIMARY_READMISSION_SOURCE}from'./native-arthur-primary-readmission';export{SimulationSession}from'../tools/interaction/simulation-session';");
const request=(source=1,target=10,amount=333,targetLife='10@1')=>({source,target,sourceLife:source+'@1',targetLife,amount});
test('retained original166000 row and rule3 fixture stop old then admit new, with deferred stop',async()=>{
  const bytes=await readFile('public'+NATIVE_ARTHUR_PRIMARY_READMISSION_SOURCE.url),p=JSON.parse(bytes);
  assert.equal(createHash('sha256').update(bytes).digest('hex'),NATIVE_ARTHUR_PRIMARY_READMISSION_SOURCE.sha256);
  assert.deepEqual(p.rule3ControlRows.find(r=>r.combineId===166000),{combineId:166000,sourceRow:1274,rule:3,maximum:1,maximumGrowthType:0,disableStopOnReplace:false,immediateStop:false});
  const f=p.rule3ControlFixtures.find(f=>f.incomingCombineId===166000&&f.contexts.length);
  assert.deepEqual(f.events,[{operation:'stopOld',index:0,arg1:0,arg2:0},{operation:'setIncomingOverlay',value:1}]);assert.equal(f.admitted,true);
});
test('pending cross-caster replacement delivers only the last query snapshot on the next positive pass',()=>{
  const m=new BrowserArthurBasicHurts(),a=m.request(request()),input=request(2,10,444),b=m.request(input);input.amount=999;
  assert.equal(m.actionActive(a),false);assert.equal(m.actionActive(b),true);assert.equal(m.presentation().pendingHurts,1);
  assert.deepEqual(m.advance(0,()=>true),[]);m.flushStops();assert.equal(m.inspect().length,1);
  const events=m.advance(66,()=>true);assert.equal(events.length,1);assert.equal(events[0].amount,444);assert.equal(events[0].source,2);assert.equal(events[0].actionMs,66);
  assert.equal(m.presentation().pendingHurts,0);assert.equal(m.presentation().activeHurtContexts,1);assert.equal(m.presentation().hurtReplacements,1);
});
test('damage consumption retains a context through exact500; strict crossing queues one cleanup',()=>{
  const m=new BrowserArthurBasicHurts(),id=m.request(request());assert.equal(m.advance(66,()=>true).length,1);
  assert.deepEqual(m.advance(434,()=>true),[]);assert.equal(m.actionActive(id),true);assert.equal(m.inspect()[0].actionMs,500);
  assert.deepEqual(m.advance(1,()=>true),[]);assert.equal(m.actionActive(id),false);assert.equal(m.inspect()[0].stopRequested,true);
  m.flushStops();m.flushStops();assert.deepEqual(m.inspect(),[]);assert.equal(m.presentation().hurtExpired,1);
});
test('replacement after delivery stops the old parent but never refunds or repeats its damage',()=>{
  const m=new BrowserArthurBasicHurts();m.request(request());assert.equal(m.advance(66,()=>true).length,1);
  const id=m.request(request(2,10,444));m.flushStops();assert.deepEqual(m.advance(0,()=>true),[]);
  assert.equal(m.advance(66,()=>true)[0].actionId,id);assert.deepEqual(m.advance(66,()=>true),[]);assert.equal(m.presentation().hurtReplacements,1);
});
test('target generation qualification excludes old admission and caller validity removes its pending packet',()=>{
  const m=new BrowserArthurBasicHurts();m.request(request());m.request(request(2,10,444,'10@2'));
  assert.equal(m.presentation().hurtReplacements,0);const events=m.advance(66,a=>a.targetLife==='10@2');
  assert.equal(events.length,1);assert.equal(events[0].targetLife,'10@2');m.flushStops();assert.equal(m.inspect().length,1);assert.equal(m.presentation().hurtOwnerLoss,1);
});
test('invalid/reentrant work cannot mutate admission and explicit target cleanup is deferred',()=>{
  const m=new BrowserArthurBasicHurts();assert.throws(()=>m.request({...request(),amount:-1}));assert.throws(()=>m.request({...request(),source:0}));
  const id=m.request(request());assert.throws(()=>m.advance(-1,()=>true));
  m.advance(66,()=>{assert.throws(()=>m.request(request(2)));assert.throws(()=>m.flushStops());return true;});
  m.removeTarget(10);assert.equal(m.actionActive(id),false);assert.equal(m.inspect().length,1);m.flushStops();assert.equal(m.inspect().length,0);
  m.reset();assert.deepEqual(m.advance(1000,()=>true),[]);
});
function fixture(){
  const g=new Game('arthur'),p=g.player;g.units=[p];p.pos=sourceToSimulation({x:-20,z:-20});p.nativeElevation=0;p.attack=333;
  const t=g.createUnit('minion','red',sourceToSimulation({x:-18.6,z:-20}),{nativeUnitKey:'166000:1',nativeConfigId:166000,hp:5000,maxHp:5000,armor:0});t.nativeElevation=0;
  const other=g.createUnit('hero','blue',{...p.pos},{heroId:'arthur',attack:444});
  return{g,p,t,other,frame:ms=>g.updateProjectiles(ms/1000,ms)};
}
test('two real roots querying one target before delivery share one166000 context across casters',()=>{
  const f=fixture();f.g.basicAttack(f.p,f.t);f.g.basicAttack(f.other,f.t);f.frame(201);
  assert.equal(f.t.hp,5000);assert.equal(f.g.renderState().arthurBasic.pendingHurts,1);assert.equal(f.g.renderState().arthurBasic.hurtReplacements,1);
  f.frame(0);assert.equal(f.t.hp,5000);f.frame(66);assert.equal(f.t.hp,4556);assert.equal(f.g.renderState().arthurBasic.appliedPrimaryHurts,1);
  assert.equal(f.g.renderState().arthurBasic.controls.length,1);assert.equal(f.g.arthurBasicHurts.inspect()[0].source,f.other.id);
});
test('a live ordinary reaction leaves at replacement request before the incoming delayed hurt enters',()=>{
  const f=fixture();f.g.basicAttack(f.p,f.t);f.frame(201);f.frame(66);assert.equal(f.t.hp,4667);assert.equal(f.t.animationName,'Hit');
  f.g.basicAttack(f.other,f.t);f.frame(201);assert.equal(f.t.hp,4667);assert.equal(f.g.renderState().arthurBasic.controls.length,0);assert.equal(f.t.animationName,'');
  f.frame(66);assert.equal(f.t.hp,4223);assert.equal(f.g.renderState().arthurBasic.controls[0].currentMs,66);assert.equal(f.t.animationName,'Hit');
});
test('pending packets reject replacement source/target lives while accepted source-death credit survives',()=>{
  for(const owner of ['source','target']){
    const f=fixture();f.g.basicAttack(f.p,f.t);f.frame(201);f.g.jungleActorLives.set(owner==='source'?f.p:f.t,2);f.frame(66);
    assert.equal(f.t.hp,5000);assert.equal(f.g.renderState().arthurBasic.hurtOwnerLoss,1);
  }
  const f=fixture();f.g.basicAttack(f.p,f.t);f.frame(201);f.p.dead=true;f.frame(66);assert.equal(f.t.hp,4667);assert.equal(f.g.renderState().arthurBasic.controls.length,1);
});
test('lab aligns player input and a prepared ally root to replay pending cross-caster replacement',()=>{
  const s=new SimulationSession({scenario:'arthur-basic',hero:'arthur',seed:42,rank:1,spinTarget:'minion'});
  s.command('attack-once');s.advance(1);s.command('ally-attack');s.advance(4);
  assert.equal(s.report().basic.pendingHurts,1);assert.equal(s.report().basic.hurtReplacements,1);assert.equal(s.report().basic.targetHealth,2046);
  s.advance(1);assert.equal(s.report().basic.targetHealth,1705);assert.equal(s.report().basic.appliedPrimaryHurts,1);
  assert.equal(s.report().basic.targetControl.remainingActionMs,434);assert.equal(s.report().actors,3);
  assert.equal(SimulationSession.fromReplay(JSON.parse(JSON.stringify(s.toReplay()))).matched,true);
});
