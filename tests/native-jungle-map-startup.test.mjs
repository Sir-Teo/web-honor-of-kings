import test from 'node:test';import assert from 'node:assert/strict';import {readFile} from 'node:fs/promises';import {createHash} from 'node:crypto';import {build} from 'esbuild';
const proofPath='public/reference/native-entities/jungle-map-startup.json',raw=await readFile(proofPath),p=JSON.parse(raw),sha=b=>createHash('sha256').update(b).digest('hex');
const built=await build({entryPoints:['src/native-jungle-map-startup.ts'],bundle:true,write:false,format:'esm',platform:'node'});
const api=await import('data:text/javascript;base64,'+Buffer.from(built.outputFiles[0].text).toString('base64'));
const guards={actualSourceMapStartUpInvoked:true,actualVectorConstructionAndOrder:true,otherMapSetupProvidersAdmittedNonreentrant:true,setupProvidersHaveOnlyDeclaredFixtureEffects:true,freshMapDelegate4d0FalseAndLogging2cZero:true,empty320And260And1a0Lists:true,zero3d0Through3d8AndModePredicateFalse:true,startupCallbacksRecordOnly:true};

test('whole original Map startup and chance scenarios reproduce request order and exact RNG consumption',()=>{
 assert.equal(p.fixtures.length,10);
 for(const f of p.fixtures){const got=api.nativeJungleMapStartupPrepared(f.vectors,f.battleStarted,f.suppliedRolls,guards);assert.deepEqual(got.requests,f.requests);assert.deepEqual(got.rng,f.rng);assert.equal(got.mapStarted380,f.mapStarted380);assert.deepEqual(got.resetFields,f.resetFields);}
 const rejected=p.fixtures[6].requests;assert.deepEqual(rejected.map(x=>x.identity),['pre','unchecked-a','unchecked-b','kept','after','removed-a','removed-b','late-unchecked','late']);
 assert.equal(p.fixtures[3].rng.length,0);assert.equal(p.fixtures[5].rng[0].comparedUnsigned16,2);assert.equal(p.fixtures[9].rng[0].comparedUnsigned16,1);
 for(const f of p.fixtures)assert.equal(f.externalCalls.includes('temporary-storage-release'),f.requests.some(r=>r.kind==='deferred-remove-request'));
});

test('prepared map requests reject absent source contracts and invented RNG or vector phases',()=>{
 const step=(v={},started=true,rolls=[],g=guards)=>api.nativeJungleMapStartupPrepared(v,started,rolls,g);
 for(const key of Object.keys(guards))assert.throws(()=>step({},true,[],{...guards,[key]:false}),/contract|guard/i);
 assert.throws(()=>step({},true,[],{}),/guard/i);assert.throws(()=>step({},null),/38A/);
 assert.throws(()=>step({'0x1a0':[]}),/phase/);assert.throws(()=>step({'0x240':[{id:'bad',null:true}]}),/nonnull/);
 assert.throws(()=>step({'0x120':[{id:'alias'}],'0x140':[{id:'alias'}]}),/unique/);
 assert.throws(()=>step({'0x140':[{id:'roll',probability:1}]}),/Missing/);assert.throws(()=>step({},true,[1]),/Unused/);
 for(const probability of [NaN,Infinity,1.5,2147483648])assert.throws(()=>step({'0x140':[{id:'invalid',probability}]}),/int32/);
 assert.throws(()=>step({'0x140':[{id:'bad',generation:-1}]}),/uint32/);
});

test('map startup source keeps current snapshot and actual C8 effects outside the prepared request helper',async()=>{
 assert.equal(sha(raw),'d8c26674e57981702dbf5321dfcb8a6b4354f64f22db36499e9b30b731c8a1d8');
 assert.equal(p.source[0].rva,'0x3d68cd0');assert.equal(p.source[0].length,0xb80);assert.equal(p.source[1].length,0x60);
 for(const s of p.source){const b=Buffer.from(s.bytesHex,'hex');assert.equal(b.length,s.length);assert.equal(sha(b),s.sha256);}
 for(const d of p.dependencies)assert.equal(sha(await readFile('public'+d.url)),d.sha256);
 assert.equal(sha(await readFile(p.fixtureProgram.path)),p.fixtureProgram.sha256);assert.equal(sha(await readFile(p.helper.path)),p.helper.sha256);
 assert.equal(api.NATIVE_JUNGLE_MAP_STARTUP_SOURCE.sha256,sha(raw));assert.equal(api.NATIVE_JUNGLE_MAP_STARTUP_SOURCE.normalBrowserSchedulerAdmitted,false);
 assert.equal(p.contract.wholeOriginalMap,true);assert.equal(p.contract.currentVectorConstructionAdmitted,false);assert.equal(p.contract.nativeContainerAlgorithmsExecuted,false);assert.equal(p.contract.targetCalls,0);
 assert.equal(p.contract.providersHaveOnlyDeclaredFixtureEffects,true);assert.equal(p.contract.mapLogging2cZero,true);assert.equal(p.contract.mapDelegate4d0InitiallyFalse,true);assert.equal(p.contract.uniquePreparedIdentities,true);
 for(const f of p.fixtures)assert.deepEqual(f.priorResetFields,[987,654]);
 assert.match(p.limits.join(' '),/not its historical initial vector/);assert.match(p.limits.join(' '),/do not execute group startup/);
});
