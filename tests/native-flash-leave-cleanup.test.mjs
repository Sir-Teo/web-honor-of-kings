import test from'node:test';import assert from'node:assert/strict';import{readFileSync}from'node:fs';import{createHash}from'node:crypto';import{build}from'esbuild';
const sha=b=>createHash('sha256').update(b).digest('hex'),p=JSON.parse(readFileSync('public/reference/native-combat/flash-leave-cleanup.json'));
const built=await build({stdin:{contents:"export{nativeFlashLeaveCleanupPrepared}from'./src/native-flash-leave-cleanup';",resolveDir:process.cwd()},bundle:true,write:false,format:'esm',platform:'node'});
const{nativeFlashLeaveCleanupPrepared:resolve}=await import('data:text/javascript;base64,'+Buffer.from(built.outputFiles[0].text).toString('base64'));
const geometry={actualFiveMapRegistryResolved:true,key5And6InstalledConversionCopyResolved:true,key13And14ExcludedBySecondaryMask0:true,entityMasks129_0_0Resolved:true,frame0InitializedPoints:true,primaryFrozenGeometryResolved:true,noInterveningRegistryOrTransformMutation:true,currentPrimaryHeightReceiverWorldY0Resolved:true};
const admission={literalFlashCleanupFlagsAndNullParent:true,statePredicateFalseNoComponentEntry:true,currentNavAndFrozenWorldPositive:true,nonmutatingNotifications:true};
test('whole Leave and height callback source receipts remain exact',()=>{
 for(const r of[p.generator,p.helper,p.harnessDefinition,...p.dependencies])assert.equal(sha(readFileSync(r.path)),r.sha256,r.path);
 for(const c of p.code){const b=Buffer.from(c.bytesHex,'hex');assert.equal(b.length,c.length);assert.equal(sha(b),c.sha256);assert.equal(c.instructions.length,c.length/4);}
 assert.equal(p.pointerFixups['0x4b4ae78'],'0x380ebc0');assert.equal(p.pointerFixups['0x4a54c28'],'0x23850a4');
});
test('32 whole native Leave executions reach return and common cleanup for both C5 and completion values',()=>{
 assert.equal(p.emulation.wholeLeaveFixtures.length,32);assert.equal(p.emulation.pointOrGroundOutputStubs,0);
 for(const f of p.emulation.wholeLeaveFixtures){assert.equal(f.returned,true);assert.equal(f.route.at(-1),'0x380f800');assert.ok(f.route.includes('0x3819d00'));assert.ok(f.route.includes('0x238a840'));assert.equal(f.route.includes('0x381221c'),f.c5);
  const r=resolve(f.cleanupInput,geometry,admission);assert.equal(r.status,'resolved');assert.equal(r.physicalB0,f.physicalB0After);assert.deepEqual(r.positionRaw,f.physicalAfter);
  const requests=f.events.filter(e=>e.kind==='physical-virtual138');assert.equal(requests.length,Number(f.c5)+Number(r.positionRequestRaw!==null));if(r.positionRequestRaw)assert.deepEqual(requests.at(-1).point,r.positionRequestRaw);
  const world=f.events.filter(e=>e.kind==='cleanup-world-mode2');assert.equal(world.length,1);assert.equal(world[0].mode,2);assert.equal(world[0].queries.length,2);for(const q of world[0].queries)assert.equal(q.discoveredProviderCount,0);
 }
});
test('C5false can move upward; incomplete correction uses ground then independent B4 floor',()=>{
 const fs=p.emulation.wholeLeaveFixtures;
 for(const completed of[false,true]){
  const browser=fs.find(f=>!f.c5&&f.completed===completed&&f.physicalB4===0);assert.deepEqual(browser.physicalAfter,browser.current);assert.equal(browser.events.filter(e=>e.kind==='physical-virtual138').length,0);
  const up=fs.find(f=>!f.c5&&f.completed===completed&&f.current[1]===0&&f.physicalB4===30);assert.deepEqual(up.physicalAfter,[0,30,0]);assert.equal(up.physicalB0After,0);
 }
 const twice=fs.find(f=>f.c5&&!f.completed&&f.current[1]===70&&f.physicalB4===30&&f.current[0]===0);assert.deepEqual(twice.events.filter(e=>e.kind==='physical-virtual138').map(e=>e.point),[[4000,0,0],[4000,30,0]]);
});
test('whole native height callbacks overwrite seed with currentY on failure; geometry success supplies ground without B4',()=>{
 assert.equal(p.emulation.heightFixtures.length,6);
 for(const f of p.emulation.heightFixtures){assert.equal(f.seed,999);assert.equal(f.accepted,f.point[0]!==-90000);assert.equal(f.outputHeight,f.accepted?0:f.point[1]);}
 for(const f of p.emulation.cleanupFailureFixtures){assert.deepEqual(f.physicalAfter,f.current);assert.equal(f.physicalB0After,f.physicalB0);assert.deepEqual(f.requests,[]);}assert.equal(p.emulation.cleanupFailureFixtures.length,3);
 assert.match(p.contract.heightFailure,/skips all B0/);assert.match(p.contract.incomplete,/withoutB4/);
});
test('cleanup helper refuses invalid nav and alternate flags or parent/state policies',()=>{
 const f=p.emulation.wholeLeaveFixtures[0];for(const key of Object.keys(admission))assert.throws(()=>resolve(f.cleanupInput,geometry,{...admission,[key]:false}),RangeError);
 const r=resolve({current:[-90000,37,-90000],physicalB0:70,physicalB4:30},geometry,admission);assert.equal(r.status,'unsupported');assert.equal(r.reason,'leave-cleanup-current-navigation-repair-required');
});
