import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
import {build} from 'esbuild';
import {optionalReferenceInputAvailable} from './helpers/optional-reference-input.mjs';
const sha=b=>createHash('sha256').update(b).digest('hex'),p=JSON.parse(readFileSync('public/reference/native-combat/skill-cd-cache.json'));
const built=await build({entryPoints:['src/native-skill-cd-cache.ts'],bundle:true,write:false,format:'esm',platform:'node'});
const {nativeSkillCooldownCacheRefreshPrepared:refresh}=await import('data:text/javascript;base64,'+Buffer.from(built.outputFiles[0].text).toString('base64'));
const admission={actualOriginalGetCDAndConfigIdResolved:true,originalDebugGateNonmutating:true,notificationListenersNonmutating:true};
const input=f=>({slotIndex:f.slotIndex,configSkillId:f.skillId,cacheDisabled38:f.cacheDisabled38,notify:f.notify});
test('composed cache proof authenticates original virtual GetCD, property getter and notification502 forwarding',()=>{
 for(const row of [p.generator,p.helper,p.harnessDefinition,...p.dependencies])assert.equal(sha(readFileSync(row.path)),row.sha256,row.path);
 if(optionalReferenceInputAvailable(p.nativeSource.path))assert.equal(sha(readFileSync(p.nativeSource.path)),p.nativeSource.sha256);
 for(const c of p.code){const b=Buffer.from(c.bytesHex,'hex');assert.equal(b.length,c.length);assert.equal(sha(b),c.sha256);assert.equal(c.instructions.length,c.length/4);}
 assert.equal(p.harnessDefinition.previousPublishingCodeExecuted,false);
 assert.equal(p.pointerFixups['0x47304d0'],'0x2c488a4');assert.equal(p.pointerFixups['0x4ac6240'],'0x2c48304');assert.equal(p.pointerFixups['0x4ae9e38'],'0x2fabf84');
 assert.equal(p.emulation.calculationOutputStubs,0);assert.equal(p.emulation.configIdOutputStubs,0);assert.equal(p.emulation.timerStateOutputStubs,0);
});
test('cache helper matches88 whole native refresh/calculation cases without restarting running or ready timers',()=>{
 assert.equal(p.fixtures.length,88);
 for(const f of p.fixtures){
  const r=refresh(f.before,f.cacheDisabled38?null:f.preparedNativeCalculatedMs,input(f),admission);
  assert.deepEqual(r.state,f.after,JSON.stringify(f));assert.equal(r.calculationRequested,f.nativeCalculations===1);
  assert.equal(f.nativeCalculations,Number(!f.cacheDisabled38));assert.equal(f.originalDebugQueries,f.nativeCalculations);
  assert.equal(r.cacheChanged,f.after.cachedCalculatedMs!==f.before.cachedCalculatedMs);
  for(const field of ['remainingMs','totalMs','ready'])assert.equal(f.after[field],f.before[field]);
  assert.equal(f.ownerReferenceCountAfter,2);assert.equal(f.notifications.length,Number(r.notification!==null));
  if(r.notification){const n=f.notifications[0];assert.deepEqual(r.notification,{eventId:n.eventId,slotIndex:n.slotIndex,configSkillId:n.skillId,value1:n.value1,value2:n.value2,flags:n.flags});assert.equal(n.value1,n.value2);}
  if(f.cacheDisabled38)assert.deepEqual(f.stageLogs,[]);else assert.ok(f.stageLogs.length>=4);
 }
});
test('preferred14231 installation leaves native base14230 rank cooldown cache intact',()=>{
 const cases=p.fixtures.filter(f=>f.preferred);assert.equal(cases.length,6);
 assert.deepEqual(cases.map(f=>[f.rank,f.extra54,f.after.cachedCalculatedMs]),[[1,0,25000],[1,750,23125],[2,0,22500],[2,750,20812],[3,0,20000],[3,750,18500]]);
 for(const f of cases){const row=Buffer.from(f.preferred.rowBytesHex,'hex');assert.equal(sha(row),f.preferred.rowSha256);assert.equal(row.readInt32LE(0),14231);assert.equal(row.readInt32LE(192),20000);assert.equal(f.preferred.baseE0Unchanged,true);assert.equal(f.notifications[0].skillId,14230);}
});
test('cache gates and supplied results require explicit source and subscriber admission',()=>{
 const f=p.fixtures[0];for(const key of Object.keys(admission))assert.throws(()=>refresh(f.before,1,input(f),{...admission,[key]:false}),RangeError);
 for(const result of [null,-1,1.5,Infinity])assert.throws(()=>refresh(f.before,result,input(f),admission),RangeError);
 assert.throws(()=>refresh(f.before,1,{...input(f),slotIndex:0},admission),RangeError);
 assert.equal(refresh(f.before,null,{...input(f),cacheDisabled38:true},admission).calculationRequested,false);
});
