import test from 'node:test';
import assert from 'node:assert/strict';
import {compileSimulation} from '../scripts/simulation.mjs';

const {BrowserSparkforgedChain:Model}=await compileSimulation("export*from'./browser-sparkforged-chain';");
const target=(id=1,actorType=0)=>({id,lifeId:`${id}:1`,actorType});
function fixture(){const model=new Model('owner:1');model.addItem('first');model.advanceActions(1);return model;}
function hit(model,id=1,delta=66,type=0){const requests=[];model.requestBasicHit(target(id,type),delta,r=>requests.push(r));return requests;}
function armDeferred(){const m=fixture();for(let id=1;id<=3;id++)hit(m,id,0);m.advanceActions(66);return m;}

test('Sparkforged first insert1 then2 then threshold3 consumes2 and visits the newly registered listener',()=>{
  const m=fixture();
  assert.deepEqual(hit(m),[]);assert.equal(m.inspect().mark.layers,1);
  assert.deepEqual(hit(m),[]);assert.equal(m.inspect().mark.layers,2);
  assert.deepEqual(hit(m),[{target:target(),initialDeltaMs:66}]);
  assert.equal(m.inspect().mark.layers,1);assert.equal(m.inspect().markTriggers,1);
  assert.equal(m.inspect().armed.length,1);assert.equal(m.inspect().armed[0].stopRequested,true);
  assert.equal(m.inspect().marker.currentMs,66);
  m.flushStops();assert.deepEqual(m.inspect().armed,[]);assert.ok(m.inspect().marker);
});

test('Sparkforged exact-one marker removes on the next hit and remains visible until completed stop drain',()=>{
  const m=fixture();hit(m);hit(m);hit(m);m.flushStops();
  assert.deepEqual(hit(m),[]);assert.equal(m.inspect().marker.stopRequested,true);
  assert.deepEqual(hit(m,2),[]);assert.equal(m.inspect().mark.layers,1);
  m.flushStops();assert.equal(m.inspect().marker,null);
  assert.deepEqual(hit(m),[]);assert.equal(m.inspect().mark.layers,2);
  assert.equal(hit(m).length,1);assert.equal(m.inspect().markTriggers,2);
});

test('Sparkforged queued one-shot removal retains same-pass reentrant use until the shared drain',()=>{
  const m=fixture();hit(m);hit(m);assert.equal(hit(m).length,1);
  assert.equal(hit(m,2).length,1);assert.equal(m.inspect().bounceRequests,2);
  m.flushStops();assert.equal(hit(m,3).length,0);
});

test('Sparkforged zero initial delta queues children and later arms without inventing a past hurt event',()=>{
  const m=fixture();for(let id=1;id<=3;id++)assert.deepEqual(hit(m,id,0),[]);
  assert.equal(m.inspect().mark,null);assert.equal(m.inspect().pendingHitChildren.length,3);
  m.advanceActions(0);assert.equal(m.inspect().mark,null);
  m.advanceActions(66);assert.equal(m.inspect().mark.layers,1);assert.equal(m.inspect().armed.length,1);
  assert.equal(m.inspect().armed[0].stopRequested,false);assert.equal(m.inspect().bounceRequests,0);
  assert.equal(hit(m,4).length,1);
});

test('Sparkforged mark actor time and marker/listener Action time keep separate expiry boundaries',()=>{
  const m=armDeferred();
  m.advanceActorTime(2999);assert.equal(m.inspect().mark.layers,1);
  m.advanceActorTime(1);assert.equal(m.inspect().mark.layers,0);
  assert.equal(m.inspect().armed[0].currentMs,66);
  m.advanceActions(2934);assert.equal(m.inspect().armed[0].currentMs,3000);assert.equal(m.inspect().armed[0].stopRequested,false);
  m.advanceActions(1);assert.equal(m.inspect().armed[0].stopRequested,true);
  m.flushStops();assert.deepEqual(m.inspect().armed,[]);assert.equal(m.inspect().marker,null);
  hit(m);assert.deepEqual(m.inspect().mark,{layers:1,elapsedMs:0});
});

test('Sparkforged roots admit represented hero/monster targets and reject organs while an armed listener keeps mask0',()=>{
  const m=fixture();assert.deepEqual(hit(m,1,66,2),[]);assert.equal(m.inspect().mark,null);assert.equal(m.inspect().filtered,1);
  hit(m,1,66,1);hit(m);assert.equal(hit(m,2,66,1).length,1);
  const armed=armDeferred();assert.equal(hit(armed,9,66,2).length,1);
});

test('Sparkforged duplicate equipment preserves one root and source-owned children survive final item sale',()=>{
  const m=armDeferred();m.addItem('second',66);assert.equal(m.inspect().roots.registeredChildren.length,1);
  m.removeItem('second');m.flushStops();assert.equal(m.inspect().roots.registeredChildren.length,1);
  m.removeItem('first');m.flushStops();assert.equal(m.inspect().roots.registeredChildren.length,0);
  assert.equal(hit(m,4).length,1);m.flushStops();assert.equal(m.inspect().mark.layers,1);
});

test('Sparkforged owner life reset clears actor-owned transient state while preserving purchased roots',()=>{
  const m=armDeferred();m.resetOwnerLife('owner:2');
  assert.equal(m.inspect().ownerLifeId,'owner:2');assert.equal(m.inspect().mark,null);assert.equal(m.inspect().marker,null);
  assert.deepEqual(m.inspect().armed,[]);assert.deepEqual(m.inspect().pendingHitChildren,[]);
  assert.equal(m.inspect().roots.registeredChildren.length,1);assert.equal(hit(m).length,0);assert.equal(m.inspect().mark.layers,1);
});

test('Sparkforged preserves flat/bounce listener registration order through same-hit birth and item repurchase',()=>{
  const m=fixture();hit(m);hit(m);const first=[];
  m.requestBasicHit(target(),66,()=>first.push('bounce'),()=>first.push('flat'));
  assert.deepEqual(first,['flat','bounce']);assert.deepEqual(m.inspect().registeredListeners,[911350,911359,911355]);
  const old=armDeferred();old.removeItem('first');old.flushStops();old.addItem('replacement',66);
  assert.deepEqual(old.inspect().registeredListeners,[911355,911350,911359]);
  const second=[];old.requestBasicHit(target(),66,()=>second.push('bounce'),()=>second.push('flat'));
  assert.deepEqual(second,['bounce','flat']);assert.equal(old.flatState().registeredChildren[0],911358);
});
