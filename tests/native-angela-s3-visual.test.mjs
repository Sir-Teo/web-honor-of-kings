import test from'node:test';import assert from'node:assert/strict';import{readFile}from'node:fs/promises';import{createHash}from'node:crypto';
const sha=b=>createHash('sha256').update(b).digest('hex');const bytes=await readFile('public/assets/native/effects/angela-s3/manifest.json'),m=JSON.parse(bytes);const p=JSON.parse(await readFile('public/reference/native-projectiles/angela-s3-visual.json'));const file=url=>'public'+url;
test('ordinary14200 admits exact base beam conditions without choosing active LOD',()=>{
 assert.equal(p.dependencies.manifest.sha256,sha(bytes));assert.equal(p.ordinaryAdmission.selectedBeamTrack,81);assert.deepEqual(p.ordinaryAdmission.predicateResults,[false,false,false]);
 const t=p.ordinaryAdmission.beamTrack,e=t.events[0],q=Object.fromEntries(e.properties.map(x=>[x.name,x.value]));assert.equal(t.kind,11);assert.ok(!t.skinOrAvatarIds.includes(14200));assert.equal(e.startMs,300);assert.equal(e.durationMs,3000);assert.deepEqual(q.bindPosOffset,[0,0,.5]);assert.deepEqual(q.scaling,[1.600000023841858,1.600000023841858,1.600000023841858]);
 assert.equal(p.admission.activeEffectLod,null);assert.equal(p.admission.activeGpuProgram,null);assert.equal(p.admission.readyToReplaceGenericGameBeam,false);
 assert.equal(p.shieldAssociation.combineId,142310);assert.equal(p.shieldAssociation.combineDurationRawMs,3300);assert.equal(p.shieldAssociation.declaredChildProgramMs,1000);
});
test('full64 registry values resolve eight distinct LOD3/LOD4 source roots',()=>{
 assert.equal(m.prefabs.length,8);for(const x of m.prefabs){const r=x.registry,v=Buffer.from(r.registryValueHex,'hex');assert.equal(v.subarray(0,8).toString('hex'),r.fileKey);assert.equal(v.readBigInt64LE(8).toString(),r.pathId);assert.ok(['_LOD3','_LOD4'].includes(r.suffix));assert.ok(m.objects[x.rootIdentity]);assert.equal(m.objects[x.rootIdentity].data.m_Name,x.rootName);}
 assert.equal(new Set(m.prefabs.map(x=>x.rootIdentity)).size,8);assert.equal(m.shaderErrors.length,0);
});
test('authenticated shader pools, source geometry and textures retain exported bytes',async()=>{
 let programs=0;for(const s of Object.values(m.shaders)){assert.equal(s.programPool.allRecordsBounded,true);for(const r of s.programPool.records){assert.equal(sha(await readFile(file(r.rawUrl))),r.sha256);if(r.type===4){programs++;const b=await readFile(file(r.codeUrl));assert.equal(sha(b),r.codeSha256);assert.match(b.toString(),/#ifdef VERTEX/);assert.match(b.toString(),/#ifdef FRAGMENT/);}}}assert.equal(programs,19);
 for(const x of Object.values(m.meshes)){assert.equal(sha(await readFile(file(x.url))),x.sha256);assert.equal(x.attributes.positions.length,x.vertexCount);assert.ok(x.vertexCount>0);}
 for(const x of Object.values(m.textures)){assert.equal(sha(await readFile(file(x.png.url))),x.png.sha256);if(x.stream)assert.ok(x.stream.size>0&&x.stream.extentSha256);assert.ok(x.data.m_TextureSettings);}
});
test('incomplete references, particle simulation and empty shield roots stay explicit',()=>{
 assert.equal(p.counts.renderers,15);assert.equal(p.counts.meshAssets,5);assert.equal(p.counts.textures,12);assert.equal(p.emptySerializedShieldVariant.length,2);
 assert.equal(p.meshModeRenderersWithMissingMesh.length,1);assert.equal(p.admission.allPrefabReferencesPresent,false);assert.equal(p.admission.particleSimulatorAvailable,false);
 assert.ok(p.missingUnique.includes('db70df2ea97395d2:10210'));assert.ok(p.missingUnique.some(x=>x.startsWith('d4365a58860092e5:')));
 for(const id of p.emptySerializedShieldVariant){const key=m.objects[id].fileKey;assert.ok(!p.renderers.some(r=>r.prefabFileKey===key));}
 assert.ok(Object.values(m.objects).some(o=>o.type==='MonoBehaviour'&&Object.hasOwn(o.data,'m_fScrollSpeedX')));
});
