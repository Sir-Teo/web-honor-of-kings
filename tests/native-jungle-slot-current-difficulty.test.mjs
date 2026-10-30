import test from'node:test';import assert from'node:assert/strict';import{readFile}from'node:fs/promises';import{createHash}from'node:crypto';import{build}from'esbuild';
const bytes=await readFile('public/reference/native-entities/jungle-slot-current-difficulty.json'),p=JSON.parse(bytes),b=await build({entryPoints:['src/native-jungle-slot-current-difficulty.ts'],bundle:true,write:false,format:'esm',platform:'node'}),api=await import('data:text/javascript;base64,'+Buffer.from(b.outputFiles[0].text).toString('base64'));
const g={actualSelectedRawSlotGetter:true,actualCurrentContextDifficulty:true};
test('whole original chained slot getter uses current context, ignoring ActorMeta difficulty',()=>{
 for(const f of p.fixtures){const q=api.nativeJungleSlotCurrentDifficultyKeyPrepared(f.cfgId,f.currentDifficulty,g);assert.deepEqual(['0x'+q.lookupKey.toString(16)],f.lookupKeys);assert.equal(q.missingRowRetryDifficulty,null);assert.equal(q.contextInstallationAdmitted,false);assert.equal(f.actorMetaDifficultyByte,2);}
});
test('signed ADD key differs from OR for negative difficulty, without inventing clamp or retry',()=>{
 const q=api.nativeJungleSlotCurrentDifficultyKeyPrepared(1,-1,g);assert.equal(q.lookupKey,0xffffffffn);
 assert.equal(api.nativeJungleSlotCurrentDifficultyKeyPrepared(0,-1,g).lookupKey,0xffffffffffffffffn);
 assert.throws(()=>api.nativeJungleSlotCurrentDifficultyKeyPrepared(1,1,{...g,actualCurrentContextDifficulty:false}),RangeError);
});
test('new source proof pins null row rejection without static-builder fallback',()=>{assert.equal(createHash('sha256').update(bytes).digest('hex'),api.NATIVE_JUNGLE_SLOT_CURRENT_DIFFICULTY_SOURCE.sha256);for(const f of p.fixtures.filter(f=>!f.rowPresent))assert.deepEqual(f.descriptor,[0,0,0,0,0]);});
