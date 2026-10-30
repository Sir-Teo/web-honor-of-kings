import test from'node:test';import assert from'node:assert/strict';import{readFile}from'node:fs/promises';import{createHash}from'node:crypto';import{build}from'esbuild';
const b=await build({stdin:{contents:"export * from './src/native-angela-projectile';export * from './src/native-angela-projectile-profile';",resolveDir:process.cwd()},bundle:true,write:false,format:'esm',platform:'node'}),m=await import('data:text/javascript;base64,'+Buffer.from(b.outputFiles[0].text).toString('base64'));
const create=index=>m.createNativeAngelaProjectile(index,{x:10000,y:0,z:-8000},{x:0,y:0,z:1000},{x:10000,y:0,z:0});
test('ordinary S1 composite profile pins all input consumers and keeps five authored row offsets',async()=>{
 for(const[n,sha]of Object.entries(m.NATIVE_ANGELA_PROJECTILE_SOURCE.proofs))assert.equal(createHash('sha256').update(await readFile('public/reference/native-combat/'+n+'.json')).digest('hex'),sha);
 for(const[i,x]of[0,1000,2000,-1000,-2000].entries())assert.deepEqual(create(i).positionRaw,{x:10000+x,y:1000,z:-10000});
});
test('S1 movement preparation/late relative deltas feed integer acceleration independently of hit cadence',()=>{
 let state=create(0);let result=m.advanceNativeAngelaProjectile(state,230);state=result.state;
 assert.equal(result.movementDeltaMs,30);assert.equal(state.positionRaw.z,-9601);assert.equal(state.velocityRaw,13600);assert.equal(state.storedDestinationRaw.z,8544000);
 assert.deepEqual(result.workerRequests.map(r=>r.role),['nonHero','hero']);
 result=m.advanceNativeAngelaProjectile(state,36);state=result.state;
 assert.equal(result.movementDeltaMs,36);assert.equal(state.positionRaw.z,-9099);assert.equal(state.velocityRaw,14320);assert.deepEqual(result.workerRequests,[]);
 assert.equal(state.positionRaw.y,1000);
});
test('S1B1 and B3 early hit windows retain their different roles and source track order',()=>{
 for(const[i,early,later]of[[0,'nonHero','hero'],[2,'hero','nonHero']]){
  const first=m.advanceNativeAngelaProjectile(create(i),196);assert.deepEqual(first.workerRequests.map(r=>r.role),[early]);assert.equal(first.movementDeltaMs,undefined);
  const next=m.advanceNativeAngelaProjectile(first.state,4);assert.deepEqual(next.workerRequests.map(r=>r.role),[later]);assert.equal(next.movementDeltaMs,0);
  const regular=m.advanceNativeAngelaProjectile(next.state,66);assert.deepEqual(regular.workerRequests.map(r=>r.role),['nonHero','hero']);
 }
 assert.deepEqual(m.advanceNativeAngelaProjectile(create(1),196).workerRequests,[]);
});
test('crossing movement end adds no forced step and exact object endpoint remains live',()=>{
 let result=m.advanceNativeAngelaProjectile(create(0),800),state=result.state;const position={...state.positionRaw},velocity=state.velocityRaw;
 result=m.advanceNativeAngelaProjectile(state,66);state=result.state;assert.equal(result.movementDeltaMs,undefined);assert.deepEqual(state.positionRaw,position);assert.equal(state.velocityRaw,velocity);
 state=m.advanceNativeAngelaProjectile(state,134).state;assert.equal(state.requestedTimeMs,1000);assert.equal(state.objectEnded,false);
 state=m.advanceNativeAngelaProjectile(state,1).state;assert.equal(state.objectEnded,true);assert.throws(()=>m.advanceNativeAngelaProjectile(state,1),/Ended/);
});
