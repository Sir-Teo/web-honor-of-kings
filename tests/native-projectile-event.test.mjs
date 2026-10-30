import test from'node:test';import assert from'node:assert/strict';import{readFile}from'node:fs/promises';import{createHash}from'node:crypto';import{build}from'esbuild';
const b=await build({entryPoints:['src/native-projectile-event.ts'],bundle:true,write:false,format:'esm',platform:'node'}),m=await import('data:text/javascript;base64,'+Buffer.from(b.outputFiles[0].text).toString('base64'));
test('projectile local clock replays all native-control-flow enter/update/leave fixtures',async()=>{
 const raw=await readFile('public/reference/native-combat/projectile-event-boundary.json');assert.equal(createHash('sha256').update(raw).digest('hex'),m.NATIVE_ANGELA_MOVE_EVENT_SOURCE.proofSha256);
 for(const f of JSON.parse(raw).schedulingFixtures){
  let state=m.createNativeProjectileEventState();const events=[];
  for(const time of f.requestedActionTimes){const update=m.advanceNativeProjectileEvent(state,time);state=update.state;events.push(...update.events);}
  assert.deepEqual(events,f.events);
 }
});
test('ineligible component updates do not store relative time and crossing cannot emit a catchup step',()=>{
 let state=m.createNativeProjectileEventState();state=m.advanceNativeProjectileEvent(state,230,false).state;
 const next=m.advanceNativeProjectileEvent(state,266,true);assert.deepEqual(next.events,[{kind:'ordinaryUpdate',actionTime:266,relative:66,delta:66}]);
 const crossing=m.advanceNativeProjectileEvent(next.state,900);assert.deepEqual(crossing.events,[{kind:'leave',actionTime:900}]);
 assert.deepEqual(m.advanceNativeProjectileEvent(crossing.state,1000).events,[]);
 assert.throws(()=>m.advanceNativeProjectileEvent(crossing.state,800),/Increasing/);
});
