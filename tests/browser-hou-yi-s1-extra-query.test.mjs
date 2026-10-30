import test from'node:test';import assert from'node:assert/strict';import{build}from'esbuild';
const b=await build({stdin:{contents:"export * from './src/browser-hou-yi-s1-extra-query';",resolveDir:process.cwd()},bundle:true,write:false,format:'esm',platform:'node'});
const{BrowserHouYiS1ExtraQuery}=await import('data:text/javascript;base64,'+Buffer.from(b.outputFiles[0].text).toString('base64'));
const create=()=>new BrowserHouYiS1ExtraQuery({x:0,y:0,z:0},{x:0,y:0,z:1000});
test('query captures source actor2 birth behind parent and preserves explicit frozen-pose policy',()=>{
 const position={x:1000,y:40,z:2000},forward={x:1000,y:0,z:0},q=new BrowserHouYiS1ExtraQuery(position,forward);
 assert.deepEqual(q.positionRaw,{x:750,y:40,z:2000});assert.deepEqual(q.forwardRaw,forward);position.x=9000;forward.z=1000;
 assert.deepEqual(q.positionRaw,{x:750,y:40,z:2000});assert.deepEqual(q.forwardRaw,{x:1000,y:0,z:0});
});
test('source inclusive200 query precedes strict-after200 main release; unchanged window permits one query',()=>{
 const q=create();assert.equal(q.advance(199),false);assert.equal(q.advance(200),true);assert.equal(q.advance(200),false);assert.equal(q.advance(300),false);assert.equal(q.advance(400),false);assert.equal(q.advance(401),false);assert.equal(q.clock.left,true);
 const skipped=create();assert.equal(skipped.advance(401),false);assert.equal(skipped.clock.firstEligiblePending,true);
 const edge=create();assert.equal(edge.advance(400),true);assert.equal(edge.advance(500),false);
});
test('Sector200 accepts side targets but rejects behind/outer/vertical tangents unlike a range circle',()=>{
 const q=create();assert.equal(q.containsPreparedSphere({x:0,y:0,z:2000},0),true);assert.equal(q.containsPreparedSphere({x:3000,y:0,z:-250},0),true);
 assert.equal(q.containsPreparedSphere({x:0,y:0,z:-3250},0),false);assert.equal(q.containsPreparedSphere({x:0,y:0,z:7750},0),false);
 assert.equal(q.containsPreparedSphere({x:0,y:5250,z:2000},250),false);assert.equal(q.containsPreparedSphere({x:0,y:5249,z:2000},250),true);
});
test('prepared cyclic pair preserves supplied order; accepted sequence starts12 then11 with independent113 reads',()=>{
 const q=create(),candidates=[{id:1,range:200},{id:2,range:20},{id:3,range:400}];assert.deepEqual(q.select(candidates,2),[candidates[2],candidates[0]]);
 q.advance(201);assert.equal(q.accept(3,201,[]),'a4b12');assert.equal(q.accept(1,201,[1]),'a4b11s');assert.equal(q.acceptedCount,2);
 const small=create();assert.deepEqual(small.select(candidates.slice(0,2),null),candidates.slice(0,2));assert.throws(()=>small.select(candidates,null));
});
test('per-root history rejects repeats without consuming name index; an accepted failed spawn still consumed its index',()=>{
 const q=create();q.advance(201);assert.equal(q.accept(1,201,[]),'a4b12');assert.equal(q.accept(1,300,[1]),null);assert.equal(q.acceptedCount,1);
 // Caller deliberately does not spawn the first accepted program. Native index
 // increments before spawn success, so next accepted dispatch still uses11.
 assert.equal(q.accept(2,300,[]),'a4b11');const next=create();next.advance(201);assert.equal(next.accept(1,201,[]),'a4b12');assert.throws(()=>q.accept(3,401,[]));
});
