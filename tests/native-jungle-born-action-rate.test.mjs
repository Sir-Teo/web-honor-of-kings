import test from'node:test';import assert from'node:assert/strict';import{readFile}from'node:fs/promises';import{createHash}from'node:crypto';import{build}from'esbuild';
const bytes=await readFile('public/reference/native-entities/jungle-born-action-rate.json'),p=JSON.parse(bytes),b=await build({entryPoints:['src/native-jungle-born-action-rate.ts'],bundle:true,write:false,format:'esm',platform:'node'}),api=await import('data:text/javascript;base64,'+Buffer.from(b.outputFiles[0].text).toString('base64'));
const rate={numerator:1n,denominator:1n},g={actual50028StandardPassiveContextAndOriginalVirtualA8:true,actualSuccessfulFreshActionReset:true,noOtherRateWriterIncludingStartObservers:true};
test('original passive callback preserves fresh unit reset regardless of passed selector/owner64',()=>{
 assert.ok(p.fixtures.filter(f=>f.resetApplied).every(f=>f.installedPair[0]===1&&f.installedPair[1]===1));assert.deepEqual(api.nativeJungleBornPassiveActionRatePrepared(rate,g),rate);assert.equal(api.nativeJungleBornPassiveActionClockStep(0,0,rate,g),0);assert.equal(api.nativeJungleBornPassiveActionClockStep(0,16,rate,g),16);
});
test('callback alone does not install unit rate and helper rejects substituted parent/reused pair',()=>{
 assert.deepEqual(p.fixtures.find(f=>!f.resetApplied).installedPair,[14300,10000]);assert.throws(()=>api.nativeJungleBornPassiveActionRatePrepared({numerator:14300n,denominator:10000n},g),RangeError);assert.throws(()=>api.nativeJungleBornPassiveActionRatePrepared(rate,{...g,noOtherRateWriterIncludingStartObservers:false}),RangeError);
});
test('exact original vtable/thunk target and immutable proof are pinned',()=>{
 assert.equal(p.slots['0x47676c8'],'0x2d2aa50');assert.equal(p.slots['0x4ad0668'],'0x2d2aa4c');assert.equal(createHash('sha256').update(bytes).digest('hex'),api.NATIVE_JUNGLE_BORN_ACTION_RATE_SOURCE.sha256);
});
