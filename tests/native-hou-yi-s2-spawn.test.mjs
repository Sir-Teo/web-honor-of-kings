import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {createHash} from 'node:crypto';
import {build} from 'esbuild';
const raw=await readFile('public/reference/native-combat/hou-yi-s2-spawn.json'),p=JSON.parse(raw),sha=b=>createHash('sha256').update(b).digest('hex');
const bundle=await build({entryPoints:['src/native-hou-yi-s2-spawn.ts'],bundle:true,write:false,format:'esm',platform:'node'});
const api=await import(`data:text/javascript;base64,${Buffer.from(bundle.outputFiles[0].text).toString('base64')}`);
test('ordinary spawn proof pins source defaults and exact complete-function controls',async()=>{
 assert.equal(sha(raw),api.NATIVE_HOU_YI_S2_SPAWN_PROOF.sha256);
 for(const d of Object.values(p.dependencies))assert.equal(sha(await readFile(d.path)),d.sha256);
 assert.equal(p.defaults.objectSpaceId,-1);assert.deepEqual(p.defaults.translation,[0,0,0]);
 for(const c of p.code)assert.equal(sha(Buffer.from(c.bytesHex,'hex')),c.sha256);
 for(const c of Object.values(p.captures))assert.equal(sha(Buffer.from(c.hex,'hex')),c.receipt.sha256);
});
test('resolved target stays fixed while physical forward is copied independently of target/cast heading',()=>{
 for(const f of p.fixtures.filter(f=>f.validSource)){
  const got=api.nativeHouYiS2PreparedSpawn({resolvedTargetRaw:f.resolvedTargetRaw,sourcePhysicalForwardAtSpawnRaw:f.sourcePhysicalForwardRaw,sourceContextValid:true,primaryPhysicalTransform:true,contextOverride1ea:false,sameCellZeroInteger:true});
  assert.deepEqual(got.positionRaw,f.outputPosition.slice(0,3));assert.deepEqual(got.forwardRaw,f.outputForward.slice(0,3));
 }
 const last=p.fixtures.at(-1);assert.equal(last.validSource,false);assert.deepEqual(last.outputForward.slice(0,3),[0,0,1000]);
});
test('unjoined source/override/cell routes fail instead of substituting cast direction',()=>{
 const i={resolvedTargetRaw:[1,0,2],sourcePhysicalForwardAtSpawnRaw:[600,0,800],sourceContextValid:true,primaryPhysicalTransform:true,contextOverride1ea:false,sameCellZeroInteger:true};
 assert.throws(()=>api.nativeHouYiS2PreparedSpawn({...i,sourceContextValid:false}));
 assert.throws(()=>api.nativeHouYiS2PreparedSpawn({...i,contextOverride1ea:true}));
 assert.throws(()=>api.nativeHouYiS2PreparedSpawn({...i,sameCellZeroInteger:false}));
 assert.throws(()=>api.nativeHouYiS2PreparedSpawn({...i,resolvedTargetRaw:[1.1,0,2]}));
});
