import test from'node:test';import assert from'node:assert/strict';import{readFile}from'node:fs/promises';import{createHash}from'node:crypto';import{build}from'esbuild';
const bytes=await readFile('public/reference/native-entities/jungle-born-duration.json'),p=JSON.parse(bytes),b=await build({entryPoints:['src/native-jungle-born-duration.ts'],bundle:true,write:false,format:'esm',platform:'node'}),api=await import('data:text/javascript;base64,'+Buffer.from(b.outputFiles[0].text).toString('base64'));
const g={actualUnchanged900032RowAndR4E1Program:true,actualZeroContext78OverrideAndNoSpecialSourceMultiplier:true,actualNoSourceDurationObserversFunction148OrExternalOverrides:true,actualScalableFullSpanForbidDurationClass:true};
test('actual900032 row replaces4000 with2000 and rescales the full-span Forbid event',()=>{
 const q=api.nativeJungleBornDurationPrepared(g);assert.equal(p.calculatedMs,2000);assert.equal(q.effectiveActionMs,p.setterFixtures[0].actionLength);assert.equal(q.effectiveForbidDurationMs,p.setterFixtures[0].eventDuration);assert.equal(q.authoredActionMs,4000);
 const zero=p.setterFixtures.find(v=>v.requested===0);assert.equal(zero.actionLength,4000);assert.equal(zero.eventDuration,4000);
});
test('literal effectType0 bypasses resistance getters; effectType2 negative control reaches them',()=>{
 for(const f of p.recipientFixtures){assert.equal(f.effectType,0);assert.deepEqual(f.propertiesRead,[]);assert.equal(f.result,2000);}
 assert.equal(p.effectType2Control.propertiesRead.length,2);assert.equal(p.effectType2Control.result,1333);assert.equal(api.nativeJungleBornDurationPrepared(g).recipientTenacityOrControlReductionRead,false);
});
test('source modifiers remain mandatory admissions and the original row is pinned',()=>{
 assert.throws(()=>api.nativeJungleBornDurationPrepared({...g,actualNoSourceDurationObserversFunction148OrExternalOverrides:false}),RangeError);const r=Buffer.from(p.row.bytesHex,'hex');assert.equal(r.readInt32LE(0),900032);assert.equal(r.readInt32LE(0xa0),2000);assert.equal(r[0x74],0);assert.equal(createHash('sha256').update(r).digest('hex'),p.row.sha256);assert.equal(createHash('sha256').update(bytes).digest('hex'),api.NATIVE_JUNGLE_BORN_DURATION_SOURCE.sha256);
});
