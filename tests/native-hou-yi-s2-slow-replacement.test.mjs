import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {createHash} from 'node:crypto';
import {build} from 'esbuild';
const raw=await readFile('public/reference/native-combat/hou-yi-s2-slow-replacement.json'),p=JSON.parse(raw),sha=b=>createHash('sha256').update(b).digest('hex');
const bundle=await build({entryPoints:['src/native-hou-yi-s2-slow-replacement.ts'],bundle:true,write:false,format:'esm',platform:'node'});
const api=await import(`data:text/javascript;base64,${Buffer.from(bundle.outputFiles[0].text).toString('base64')}`);
test('rule3 uses exact initialized native jump and removes old contexts before new overlay1 admission',async()=>{
 assert.equal(sha(raw),api.NATIVE_HOU_YI_S2_SLOW_REPLACEMENT_PROOF.sha256);
 for(const d of Object.values(p.dependencies))assert.equal(sha(await readFile(d.path)),d.sha256);
 for(const c of p.code)assert.equal(sha(Buffer.from(c.bytesHex,'hex')),c.sha256);
 assert.deepEqual(p.admissionFixture.events.map(e=>e.operation),['remove','setIncomingOverlay']);
 assert.equal(p.nativeJump.branchRva,'0x2b2f89c');assert.equal(p.admissionFixture.admitted,true);
});
test('original bulk-stop controls preserve backward same-ID replacement and independent inner/outer IDs',()=>{
 for(const f of p.bulkStopFixtures){
  const got=api.nativeHouYiS2PreparedSlowReplacement(f.incomingCombineId,f.contexts.map(c=>({...c,overlayCount:1})),1);
  assert.deepEqual(got.stopIndicesInOrder,f.stopCalls.map(c=>c.index));assert.equal(got.incomingOverlay,1);
 }
 assert.deepEqual(api.nativeHouYiS2PreparedSlowReplacement(169291,[],1).stopIndicesInOrder,[]);
 assert.throws(()=>api.nativeHouYiS2PreparedSlowReplacement(169291,[{combineId:169291,overlayCount:2,alreadyStopped76:false}],1));
});
