import test from'node:test';import assert from'node:assert/strict';import{build}from'esbuild';
const b=await build({stdin:{contents:"export * from './src/browser-hou-yi-extra-flight';",resolveDir:process.cwd()},bundle:true,write:false,format:'esm',platform:'node'});
const{createBrowserHouYiExtraFlight:create,advanceBrowserHouYiExtraFlight:advance}=await import('data:text/javascript;base64,'+Buffer.from(b.outputFiles[0].text).toString('base64'));
const prepared={speedRaw:16000,controlXRaw:3000,moveEndMs:9966,objectEndMs:10000,actionDurationMs:10000};
test('curved integer flight preserves original start and samples source cubic, not a straight homing segment',()=>{
 const end={x:0,y:1000,z:16000},f=create(1,{x:0,y:1700,z:0},end,prepared);assert.equal(advance(f,0,end,true),null);assert.equal(f.entered,false);
 assert.equal(advance(f,500,end,true),null);assert.deepEqual(f.positionRaw,{x:1125,y:1350,z:8000});assert.equal(f.initialHorizontalDistance,16000);
 assert.equal(advance(f,500,end,true),null);assert.deepEqual(f.positionRaw,end);assert.equal(f.hitConsumed,false);assert.deepEqual(advance(f,1,end,true),{targetId:1});assert.equal(advance(f,1,end,true),null);
});
test('destination changes rebuild from original start while arrival retains INITIAL chord duration',()=>{
 const f=create(7,{x:0,y:1700,z:0},{x:0,y:1000,z:16000},prepared);advance(f,500,{x:0,y:1000,z:16000},true);
 const moved={x:32000,y:3000,z:0};assert.equal(advance(f,500,moved,true),null);assert.deepEqual(f.positionRaw,moved);assert.deepEqual(f.start,[0,1700,0]);assert.equal(f.initialHorizontalDistance,16000);
 assert.deepEqual(advance(f,1,moved,true),{targetId:7});
});
test('A4B12s1 14000 speed reaches a distinct strict-after1142 boundary',()=>{
 const end={x:0,y:0,z:16000},f=create(2,{x:0,y:1700,z:0},end,{...prepared,speedRaw:14000,controlXRaw:-3000,moveEndMs:3000,objectEndMs:3000,actionDurationMs:5000});
 assert.equal(advance(f,1142,end,true),null);assert.deepEqual(f.positionRaw,end);assert.deepEqual(advance(f,1,end,true),{targetId:2});
});
test('zero chord arrives on first positive pass; rejected receiver is consumed once',()=>{
 const start={x:123,y:1700,z:456},end={x:123,y:200,z:456},f=create(3,start,end,prepared);assert.equal(advance(f,0,end,true),null);assert.equal(advance(f,1,end,false),null);assert.equal(f.hitConsumed,true);assert.deepEqual(f.positionRaw,end);assert.equal(advance(f,1,end,true),null);
});
test('missed movement window cannot catch up, targetloss ends and invalid clocks/profiles fail',()=>{
 const end={x:0,y:0,z:100000},f=create(4,{x:0,y:1700,z:0},end,prepared);assert.equal(advance(f,9967,end,true),null);assert.equal(f.left,true);assert.equal(f.hitConsumed,false);advance(f,34,end,true);assert.equal(f.ended,true);
 const q=create(4,{x:0,y:1700,z:0},end,prepared);advance(q,10,null,true);assert.equal(q.ended,true);assert.equal(advance(q,10,end,true),null);
 assert.throws(()=>create(0,{x:0,y:0,z:0},end,prepared));assert.throws(()=>advance(q,.5,end,true));assert.throws(()=>create(1,{x:0,y:0,z:0},end,{...prepared,speedRaw:680}));
});
