import test from 'node:test';
import assert from 'node:assert/strict';
import {build} from 'esbuild';
const compiled=await build({stdin:{contents:"export * from './src/native-wave-scheduler';",resolveDir:process.cwd()},bundle:true,write:false,format:'esm',platform:'node'});
const {NativeWaveScheduler}=await import(`data:text/javascript;base64,${Buffer.from(compiled.outputFiles[0].text).toString('base64')}`);
const slot=(slotIndex,unitKey,count=1)=>({slotIndex,count,variants:[{difficulty:1,unitKey}]});
const wave=(waveId,nextWaveId,repeatNum,startWaitTick,intervalTick=100,slots=[slot(0,'first')])=>({waveId,nextWaveId,repeatNum,startWaitTick,intervalTick,effectiveSpawnIntervalTick:10,slots});
const fixture=waves=>new NativeWaveScheduler({regions:[{team:'blue',lane:'top',waves}]});
test('isolated queues retain source initial count3/4/3 and queue-before-wave call order',()=>{
 const scheduler=new NativeWaveScheduler({routeReadinessGate:false});assert.equal(scheduler.nextBatchSeconds,10);
 assert.deepEqual(scheduler.update(9999),[]);assert.equal(scheduler.nextBatchSeconds,.001);
 assert.deepEqual(scheduler.update(1),[]);assert.equal(scheduler.nextBatchSeconds,33);
 const first=scheduler.update(1);assert.equal(first.length,6);assert.ok(first.every(r=>r.slotIndex===0));
 assert.deepEqual(scheduler.update(999),[]);
 const second=scheduler.update(1);assert.equal(second.length,6);assert.ok(second.every(r=>r.slotIndex===1));
 const third=scheduler.update(1000);assert.equal(third.length,6);assert.ok(third.every(r=>r.slotIndex===2));
 const fourth=scheduler.update(1000);assert.equal(fourth.length,2);assert.ok(fourth.every(r=>r.lane==='mid'&&r.slotIndex===3));
});
test('native front-only decrement loses overshoot and slot counts expand in source order',()=>{
 const scheduler=fixture([wave(1,0,0,0,100000,[slot(0,'a',2),slot(1,'b',1)])]);
 assert.deepEqual(scheduler.update(1),[]);
 assert.deepEqual(scheduler.update(1000).map(r=>r.unitKey),['a']);
 // The second actor receives its own10ms only on a subsequent update;1000ms excess was lost.
 assert.deepEqual(scheduler.update(9),[]);assert.deepEqual(scheduler.update(1).map(r=>r.unitKey),['a']);
 assert.deepEqual(scheduler.update(10).map(r=>r.unitKey),['b']);
});
test('repeat clock starts at batch enqueue, and an arbitrarily large delta advances only one repeat',()=>{
 const scheduler=fixture([wave(1,0,0,10,100,[slot(0,'a'),slot(1,'b')])]);
 scheduler.update(10);assert.equal(scheduler.nextBatchSeconds,.1);
 assert.equal(scheduler.update(10).length,1);assert.equal(scheduler.nextBatchSeconds,.09);
 assert.equal(scheduler.update(10).length,1);assert.equal(scheduler.nextBatchSeconds,.08);
 assert.deepEqual(scheduler.update(80),[]);assert.equal(scheduler.nextBatchSeconds,.1);
 assert.equal(scheduler.update(1)[0].unitKey,'a');
 const jump=fixture([wave(1,0,0,0)]);jump.update(1);assert.equal(jump.update(1_000_000).length,1);assert.equal(jump.update(1).length,1);assert.deepEqual(jump.update(1),[]);
});
test('last finite enqueue ends the phase same update; transition requires strictgreater and applies current whole delta to new startWait',()=>{
 const scheduler=fixture([wave(1,2,1,10),wave(2,0,0,5)]);
 assert.deepEqual(scheduler.update(10),[]);assert.equal(scheduler.nextBatchSeconds,.105);
 assert.equal(scheduler.update(50)[0].waveId,1);assert.deepEqual(scheduler.update(50),[]);
 assert.equal(scheduler.nextBatchSeconds,.005);assert.deepEqual(scheduler.update(1),[]); //101>100; new wave receives1ms
 assert.equal(scheduler.nextBatchSeconds,.004);assert.deepEqual(scheduler.update(3),[]);assert.deepEqual(scheduler.update(1),[]);
 assert.equal(scheduler.update(1)[0].waveId,2);
});
test('authored8/11/indefinite chain changes source identities and keeps indefinitely repeating final batches',()=>{
 const scheduler=fixture([wave(1,2,8,0,10),wave(2,3,11,0,10),wave(3,0,0,0,10)]);
 const ids=[];for(let i=0;i<300;i++)ids.push(...scheduler.update(1).map(r=>r.waveId));
 assert.equal(ids.filter(id=>id===1).length,8);assert.equal(ids.filter(id=>id===2).length,11);assert.ok(ids.filter(id=>id===3).length>5);
});
test('unavailable source difficulty and fractional/negative deltas fail explicitly',()=>{
 assert.throws(()=>new NativeWaveScheduler({difficulty:2}),/No source unit variant/);
 const scheduler=new NativeWaveScheduler();for(const value of[-1,.5,NaN,Infinity])assert.throws(()=>scheduler.update(value),/integer milliseconds/);
});

test('selected empty sync map permits one ready route per logical frame and still decrements blocked fronts',()=>{
 const scheduler=new NativeWaveScheduler();assert.deepEqual(scheduler.update(10000),[]);
 const routes=[];for(let frame=0;frame<6;frame++){const actors=scheduler.update(1);assert.equal(actors.length,1);routes.push(actors[0].team+':'+actors[0].lane);}
 assert.deepEqual(routes,['blue:top','blue:mid','blue:bottom','red:top','red:mid','red:bottom']);
 // The first queue receives one1000ms decrement; blocked peers also receive it.
 const next=[];for(let frame=0;frame<6;frame++){const actors=scheduler.update(frame===0?1000:1);assert.equal(actors.length,1);assert.equal(actors[0].slotIndex,1);next.push(actors[0].team+':'+actors[0].lane);}
 assert.deepEqual(next,routes);
});
