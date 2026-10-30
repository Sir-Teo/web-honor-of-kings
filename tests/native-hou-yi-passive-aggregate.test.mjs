import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {createHash} from 'node:crypto';
import {build} from 'esbuild';
const raw=await readFile('public/reference/native-combat/hou-yi-passive-aggregate.json'),p=JSON.parse(raw),sha=b=>createHash('sha256').update(b).digest('hex');
const b=await build({entryPoints:['src/native-hou-yi-passive-gate.ts'],bundle:true,write:false,format:'esm',platform:'node'});
const api=await import(`data:text/javascript;base64,${Buffer.from(b.outputFiles[0].text).toString('base64')}`);
const call=(same,n)=>api.nativeHouYiPassiveGatePrepared({sameActorAndGeneration:same,matchingBuffLayers:n,sourceLiteralDefaults:true,ordinaryHeroType0:true,noReferenceOverrides:true});
test('complete original filter including tailhelpers matches ordinary guarded profile',()=>{
 assert.equal(p.preparedContract.wholeAggregate,true);assert.deepEqual(p.preparedContract.stubs,['debug output no-op']);
 for(const f of p.fixtures)assert.equal(call(f.preparedSelfAndCandidateSame,f.matching169920Layers),f.selectedStagesResult);
 assert.throws(()=>call(true,-1));
 assert.throws(()=>api.nativeHouYiPassiveGatePrepared({sameActorAndGeneration:true,matchingBuffLayers:3,sourceLiteralDefaults:true,ordinaryHeroType0:true,noReferenceOverrides:false}));
});
test('aggregate source and immutable stage proofs stay pinned',async()=>{
 assert.equal(sha(raw),api.NATIVE_HOU_YI_PASSIVE_GATE_PROOF.sha256);
 for(const c of p.code)assert.equal(sha(Buffer.from(c.bytesHex,'hex')),c.sha256);
 for(const d of p.dependencies)assert.equal(sha(await readFile('public'+d.url)),d.sha256);
 assert.equal(p.sourceHelperSlots.find(x=>x.slotRva==='0x4ac6eb0').sourceRelativeCalleeRva,'0x2c56eb8');
});
