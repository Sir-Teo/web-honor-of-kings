import test from'node:test';import assert from'node:assert/strict';import{readFile}from'node:fs/promises';import{createHash}from'node:crypto';import{build}from'esbuild';
const raw=await readFile('public/reference/native-entities/creep-reward-getters.json'),p=JSON.parse(raw),sha=b=>createHash('sha256').update(b).digest('hex');
const b=await build({entryPoints:['src/native-creep-reward-getters.ts'],bundle:true,platform:'node',format:'esm',write:false});const api=await import('data:text/javascript;base64,'+Buffer.from(b.outputFiles[0].text).toString('base64'));
const guards={actualUnmodifiedStaticRowAndActorType1:true,actualOrdinary26b08f4GetterAndNoOuterIncomeModifiers:true,actualDynamicManagerMillisecondsAndNoActorRemap:true};
test('shared47-key prepared helper replays376 original ordinary getter fixtures',()=>{
 assert.equal(Object.keys(p.inputs).length,47);assert.equal(Object.values(p.inputs).filter(r=>r.family==='ordinary-jungle').length,16);assert.equal(p.fixtures.length,376);
 for(const f of p.fixtures){const r=api.nativeCreepRewardGettersPrepared(f.key,f.preparedManagerMilliseconds,guards);assert.equal(f.kind===0?r.experienceGetter:r.goldGetter,f.result,`${f.key}@${f.preparedManagerMilliseconds}/${f.kind}`);assert.equal(r.sourceRowIndex,f.selectedDynamicRow);assert.equal(r.payoutCommitted,false);}
 assert.equal(api.nativeCreepRewardGettersPrepared('266010:1',0,guards).goldGetter,71);assert.equal(api.nativeCreepRewardGettersPrepared('266010:1',0,guards).experienceGetter,150);
 assert.notEqual(api.nativeCreepRewardGettersPrepared('266010:1',90000,guards).experienceGetter,api.nativeCreepRewardGettersPrepared('266010:1',90001,guards).experienceGetter);
});
test('source inputs preserve zero RNG range and distinct nonzero reward-dynamic IDs',async()=>{
 assert.equal(api.NATIVE_CREEP_REWARD_SOURCE.sha256,sha(raw));for(const d of p.dependencies)assert.equal(sha(await readFile('public'+d.url)),d.sha256);
 for(const r of Object.values(p.inputs))assert.equal(r.goldRandomRange,0);
 const jungle=Object.values(p.inputs).filter(r=>r.family==='ordinary-jungle');assert.ok(jungle.every(r=>r.dynamicPropertyId===17));assert.equal(jungle.filter(r=>r.rewardDynamicPropertyCfgRaw===4).length,12);
 assert.equal(p.admission.actualFinalKillGoldOrXp,false);assert.equal(p.admission.killCreditAndSharing,false);
 for(const f of p.edgeFixtures)assert.equal(f.payoutCommitted,false);assert.ok(p.edgeFixtures.find(f=>f.baseXp===2147483647&&f.kind===0).result<0);assert.equal(p.edgeFixtures.find(f=>f.baseGold===2147483647&&f.kind===1).result,0);
});
test('caller cannot silently select unknown difficulty, missing actual inputs or invalid clock',()=>{
 for(const key of['266010:0','hero:1','toString'])assert.throws(()=>api.nativeCreepRewardGettersPrepared(key,0,guards));
 for(const t of[-1,0.5,2147483648,Infinity])assert.throws(()=>api.nativeCreepRewardGettersPrepared('266010:1',t,guards));
 for(const key of Object.keys(guards))assert.throws(()=>api.nativeCreepRewardGettersPrepared('266010:1',0,{...guards,[key]:false}));
});
