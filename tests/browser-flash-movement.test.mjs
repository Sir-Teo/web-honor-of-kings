import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {build} from 'esbuild';
const bundle=await build({entryPoints:['src/browser-flash-movement.ts'],bundle:true,write:false,format:'esm',platform:'node'});
const {browserFlashEnterFrozenMove:enter,browserFlashUpdateFrozenMove:update}=await import('data:text/javascript;base64,'+Buffer.from(bundle.outputFiles[0].text).toString('base64'));
const proof=JSON.parse(readFileSync('public/reference/native-combat/flash-joint-teleport.json'));
test('browser movement composition matches all nine whole native initializer and teleport executions',()=>{
 for(const f of proof.fixtures){
  const {current,direction}=f.initialized;
  const result=enter({current,direction,physicalForward:direction,physicalB0:f.physicalB0,physicalB4:f.physicalB4,ownerE0:f.ownerE0BeforeWorker});
  assert.equal(result.status,'resolved');const m=result.move;
  assert.deepEqual(m.initial,f.initialized.destination);assert.deepEqual(m.direction,f.initialized.retainedDirection);
  assert.equal(m.distance,f.initialized.distance);assert.equal(m.C5,Boolean(f.initialized.C5));assert.equal(m.completed,false);
  const actual=update(m,current);assert.equal(actual.status,'resolved');
  const native=f.events.find(e=>e.kind==='physical-virtual138').point;
  assert.deepEqual(actual.position,native);assert.equal(m.completed,true);assert.equal(m.ownerE0,f.ownerE0Final);
  assert.deepEqual(update(m,[native[0]+1000,native[1],native[2]]),{status:'resolved',position:null,route:'completed'});
 }
});
test('ordinary browser zero-offset profile grounds the recovered wall result and preserves the second normalization',()=>{
 const r=enter({current:[-13164,70,77],direction:[1000,0,0],physicalForward:[1000,0,0],physicalB0:0,physicalB4:0,ownerE0:0});
 assert.equal(r.status,'resolved');assert.deepEqual(r.move.initial,[-9175,0,-320]);
 assert.deepEqual(update(r.move,[-13164,70,77]).position,[-9176,0,-320]);
});
test('native near-zero direction aborts the move before a destination exists',()=>{
 for(const direction of [[0,0,0],[1,0,0],[0,0,-1]])assert.deepEqual(enter({current:[0,0,0],direction,physicalForward:[1000,0,0],physicalB0:0,physicalB4:0,ownerE0:0}),{status:'aborted'});
});
