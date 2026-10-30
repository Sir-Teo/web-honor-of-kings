import test from'node:test';import assert from'node:assert/strict';import{build}from'esbuild';
const b=await build({stdin:{contents:"export * from './src/browser-structure-flight';",resolveDir:process.cwd()},bundle:true,write:false,format:'esm',platform:'node'});
const{createBrowserStructureFlight:create,advanceBrowserStructureFlight:advance}=await import('data:text/javascript;base64,'+Buffer.from(b.outputFiles[0].text).toString('base64'));
const origin={x:0,y:0,z:0},far={x:20000,y:0,z:0};
test('tower fresh movement waits at300 exactly and moves15raw at301 with independent track clock',()=>{
 const f=create(50006,1,13,origin);assert.deepEqual(advance(f,0,far,true),[]);assert.equal(f.movement.entered,false);
 advance(f,300,far,true);assert.equal(f.childMs,300);assert.equal(f.trackMs,300);assert.equal(f.movement.entered,false);assert.deepEqual(f.positionRaw,origin);
 advance(f,1,far,true);assert.equal(f.movement.entered,true);assert.equal(f.movement.previousRelativeMs,1);assert.deepEqual(f.positionRaw,{x:15,y:0,z:0});
 advance(f,66,far,true);assert.deepEqual(f.positionRaw,{x:1005,y:0,z:0});
});
test('crystal fresh0 waits and firstpositive independently travels12raw per millisecond',()=>{
 const f=create(50005,1,1,origin);advance(f,0,far,true);assert.equal(f.movement.entered,false);advance(f,1,far,true);assert.equal(f.trackMs,1);assert.equal(f.positionRaw.x,12);advance(f,66,far,true);assert.equal(f.positionRaw.x,804);
});
test('source branch chooses request but does not silently commit victim-only HP; failed admission still consumes',()=>{
 for(const[skill,track,combine]of[[50006,13,50000],[50006,14,50001],[500081,13,500009],[50005,1,50000],[500059,1,500009]]){
  const f=create(skill,9,track,origin),requests=advance(f,skill===50005||skill===500059?66:366,{x:500,y:0,z:0},true);
  assert.deepEqual(requests,[{combineId:combine,recipient:'native-selected-candidates',triggerActorId:2}]);assert.equal(f.hitConsumed,true);assert.equal(f.objectStopRequested,true);assert.equal(f.childEnded,false);assert.deepEqual(advance(f,66,far,true),[]);
 }
 const f=create(50006,1,13,origin);assert.deepEqual(advance(f,366,{x:500,y:0,z:0},false),[]);assert.equal(f.hitConsumed,true);assert.equal(f.objectStopRequested,true);
});
test('reached object stop is separate from residual5000ms child lifetime',()=>{
 const f=create(50005,1,1,origin);advance(f,66,{x:500,y:0,z:0},true);advance(f,4934,far,true);assert.equal(f.childMs,5000);assert.equal(f.childEnded,false);advance(f,1,far,true);assert.equal(f.childEnded,true);
});
test('active4950 updates while crossing leaves without final movement catchup',()=>{
 const f=create(50006,1,13,origin);advance(f,301,{x:1000000,y:0,z:0},true);advance(f,4649,{x:1000000,y:0,z:0},true);assert.equal(f.trackMs,4950);assert.equal(f.positionRaw.x,69750);const p={...f.positionRaw};advance(f,1,{x:1000000,y:0,z:0},true);assert.equal(f.movement.left,true);assert.deepEqual(f.positionRaw,p);
});
test('source XYZ normalization retains XZ arrival; no invented planar interpolation',()=>{
 const f=create(50006,1,13,origin);advance(f,330,{x:1000,y:1000,z:0},true);assert.deepEqual(f.positionRaw,{x:318,y:318,z:0});assert.equal(f.reached,false);
});
test('unselected movement never defaults to track13; unsupported first-window skip is explicit',()=>{
 const none=create(50006,1,undefined,origin);advance(none,1000,far,true);assert.deepEqual(none.positionRaw,origin);assert.equal(none.hitConsumed,false);
 const skipped=create(50006,1,13,origin);advance(skipped,4999,far,true);assert.equal(skipped.unsupported,'fresh movement window skipped');assert.equal(skipped.hitConsumed,false);assert.deepEqual(skipped.positionRaw,origin);advance(skipped,2,far,true);assert.equal(skipped.childEnded,true);
});
test('target loss cleans up without retarget and invalid source/clock inputs reject',()=>{
 const f=create(50006,1,13,origin);advance(f,66,null,true);assert.equal(f.childEnded,true);assert.deepEqual(advance(f,66,far,true),[]);
 assert.throws(()=>create(14200,1,13,origin));assert.throws(()=>create(50005,1,13,origin));assert.throws(()=>advance(f,1.5,far,true));
});
