import test from'node:test';import assert from'node:assert/strict';import{readFile}from'node:fs/promises';import{createHash}from'node:crypto';import{build}from'esbuild';
const bytes=await readFile('public/reference/native-entities/jungle-monster-slot-provider.json'),p=JSON.parse(bytes),cfg=JSON.parse(await readFile('public/reference/native-jungle-config/configured-actors.json'))['profiles']['266008:1'],row={cfgId:266008,difficulty:1,skillIds:cfg.skillIds,passiveIds:cfg.passiveSkillIds},b=await build({entryPoints:['src/native-jungle-monster-slot-provider.ts'],bundle:true,write:false,format:'esm',platform:'node'}),api=await import('data:text/javascript;base64,'+Buffer.from(b.outputFiles[0].text).toString('base64'));
const g={actualSelectedProvider78Is2A1BAF4:true,actualCurrentContextAndRawTableResult:true,stablePreparedInputs:true};
test('whole original type1 selector and raw source Jag row produce matching slot descriptors',()=>{
 for(const f of p.fixtures.filter(f=>f.actorType===1)){const q=api.nativeJungleMonsterSlotProviderPrepared({actorType:1,cfgId:f.cfgId,difficultyByte:f.actorMetaDifficultyByte},f.slot,f.currentDifficulty,f.rowPresent?row:null,g);assert.deepEqual(q.descriptor,f.descriptor);assert.equal(q.accepted,f.accepted);assert.deepEqual(['0x'+q.lookupKey.toString(16)],f.lookupKeys);assert.equal(q.contextInstallationAdmitted,false);}
});
test('actual cfg266008:1 requests passive50028 from slot1 despite zero normal skill',()=>{
 const q=api.nativeJungleMonsterSlotProviderPrepared({actorType:1,cfgId:266008,difficultyByte:0},1,1,row,g);assert.deepEqual(q.descriptor,[0,0,0,50028,0]);assert.equal(q.accepted,true);
 assert.throws(()=>api.nativeJungleMonsterSlotProviderPrepared({actorType:1,cfgId:266008,difficultyByte:0},1,5,row,g),RangeError);
 assert.throws(()=>api.nativeJungleMonsterSlotProviderPrepared({actorType:1,cfgId:266008,difficultyByte:0},1,1,row,{...g,actualSelectedProvider78Is2A1BAF4:false}),RangeError);
});
test('new switch receipt is immutable and unsupported actor type does not dispatch',()=>{
 assert.equal(createHash('sha256').update(bytes).digest('hex'),api.NATIVE_JUNGLE_MONSTER_SLOT_PROVIDER_SOURCE.sha256);assert.equal(p.capture.table.bytesHex,'0003080300');assert.deepEqual(p.fixtures.find(f=>f.actorType===5).lookupKeys,[]);
});
