import test from 'node:test';
import assert from 'node:assert/strict';
import {build} from 'esbuild';
const bundle = await build({entryPoints:['src/native-kill-queue.ts'],bundle:true,write:false,format:'esm',platform:'node'});
const {PracticeKillQueue} = await import(`data:text/javascript;base64,${Buffer.from(bundle.outputFiles[0].text+'\n//# sourceURL=virtual:kill-queue-test\n').toString('base64')}`);
const event = sequence => ({sequence,killer:'arthur',victim:'angela',killerAllied:true,victimAllied:false});

test('practice queue retains same-frame events and native next-update expiry independently of clip time',()=>{
  const q=new PracticeKillQueue();q.enqueue([event(1),event(2)]);q.update(1/60);
  assert.equal(q.current.sequence,1);assert.equal(q.remainingMs,2250);assert.equal(q.animationSeconds,0);
  // Each60Hz UI frame subtracts16ms, not a simulation accumulator's16/17ms.
  for(let i=0;i<140;i++)q.update(1/60);
  assert.equal(q.remainingMs,10);assert.ok(q.animationSeconds>2.3);
  q.update(1/60);assert.equal(q.remainingMs,-6);assert.equal(q.current.sequence,1);
  q.update(1/60);assert.equal(q.current.sequence,2);assert.equal(q.remainingMs,2250);assert.equal(q.animationSeconds,0);
  q.update(3);assert.equal(q.current.sequence,2);q.update(0);assert.equal(q.current,null);
});

test('practice adapter rejects invalid elapsed times and never silently drops pending kills',()=>{
  const q=new PracticeKillQueue();q.enqueue(Array.from({length:8},(_,i)=>event(i)));
  for(let i=0;i<8;i++) {q.update(0);assert.equal(q.current.sequence,i);q.update(3);}
  q.update(0);assert.equal(q.current,null);
  for(const delta of[-1,Infinity,NaN])assert.throws(()=>q.update(delta),/Invalid/);
});

test('busy compression protects the next pending kill and never changes the active clip clock',()=>{
  const q=new PracticeKillQueue();q.enqueue([event(1)]);q.update(0);
  q.update(.5);const activeRemaining=q.remainingMs;
  q.enqueue([event(2),event(3),event(4),event(5)]);
  assert.equal(q.current.sequence,1);assert.equal(q.remainingMs,activeRemaining);assert.equal(q.animationSeconds,.5);
  q.update(3);q.update(0);assert.equal(q.current.sequence,2);assert.equal(q.remainingMs,2250);assert.equal(q.animationSeconds,0);
  q.update(3);q.update(0);assert.equal(q.current.sequence,3);assert.equal(q.remainingMs,1575);
  q.update(1.6);assert.ok(q.remainingMs<0);assert.equal(q.current.sequence,3);assert.equal(q.animationSeconds,1.6);
  q.update(0);assert.equal(q.current.sequence,4);assert.equal(q.remainingMs,1575);
  q.enqueue([event(6),event(7),event(8)]);
  q.update(3);q.update(0);assert.equal(q.current.sequence,5);assert.equal(q.remainingMs,1575,'already compressed pending item is not shortened twice');
});
