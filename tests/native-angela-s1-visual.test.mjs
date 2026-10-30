import test from'node:test';import assert from'node:assert/strict';import{readFileSync}from'node:fs';import{createHash}from'node:crypto';
const read=p=>readFileSync(new URL(`../${p}`,import.meta.url));const hash=b=>createHash('sha256').update(b).digest('hex');
const proof=JSON.parse(read('public/reference/native-projectiles/angela-s1-visual.json')),m=JSON.parse(read('public/assets/native/projectiles/angela-s1/manifest.json'));
function nativeHash(raw){let a=0x5bd1e995,b=0xab9423a7;for(const x of raw)a=(Math.imul(a,33)^x)>>>0;for(const x of [...raw].reverse())b=(Math.imul(b,33)^x)>>>0;const out=Buffer.alloc(8);out.writeUInt32LE(a);out.writeUInt32LE(b,4);return out.toString('hex');}
test('exact AGE resource and full64 registry bind the two retained particle prefabs',()=>{
 assert.equal(m.sourceVersion,'12.1.1.6');assert.equal(m.sourceAction.programKey,'a5b800ab978faeec');const t=m.sourceAction.triggerTrack;assert.equal(t.index,4);assert.equal(t.kind,11);assert.deepEqual(t.skinOrAvatarIds,[14211]);
 assert.equal(m.prefabs.length,2);for(const p of m.prefabs){const r=p.registry;assert.equal(nativeHash(Buffer.from(r.canonicalPath)),r.full64RegistryKey);assert.equal(r.registryValueHex.slice(0,16),r.fileKey);assert.equal(Buffer.from(r.registryValueHex,'hex').readBigInt64LE(8).toString(),r.pathId);const go=p.objects.find(x=>x.pathId===r.pathId);assert.equal(go.type,'GameObject');assert.equal(go.data.m_Name,'MeiLin_fly_spell01'+r.suffix);}
 assert.equal(hash(read('public/assets/native/projectiles/angela-s1/manifest.json')),proof.manifest.sha256);
});
test('LOD4 retains exact one-particle authored subset rather than a fabricated static mesh',()=>{
 const p=m.prefabs.find(x=>x.registry.suffix==='_LOD4');const ps=p.objects.find(x=>x.type==='ParticleSystem').data,r=p.objects.find(x=>x.type==='ParticleSystemRenderer').data;
 assert.equal(ps.InitialModule.maxNumParticles,1);assert.equal(ps.InitialModule.startSize.scalar,Math.fround(.85));assert.equal(ps.InitialModule.startLifetime.scalar,2);assert.equal(ps.EmissionModule.m_Bursts[0].countCurve.scalar,1);assert.equal(ps.UVModule.enabled,false);
 assert.equal(r.m_RenderMode,1);assert.equal(r.m_Mesh.m_PathID,'0');assert.equal(r.m_LengthScale,Math.fround(1.2));assert.equal(r.m_UseTextureCutout,true);assert.equal(r.m_CutoutMesh.length,16);
 assert.ok(m.limits.some(x=>x.includes('kind11')));
});
test('all material-to-texture edges and decoded PNG/shader carriers retain exact hashes',()=>{
 assert.equal(Object.keys(m.materials).length,3);assert.equal(Object.keys(m.textures).length,3);assert.equal(Object.keys(m.shaders).length,2);
 for(const mat of Object.values(m.materials))for(const x of mat.textures)assert.ok(m.textures[x.textureIdentity]);
 for(const t of Object.values(m.textures)){assert.equal(hash(read('public'+t.png.url)),t.png.sha256);assert.equal(t.png.width,128);assert.equal(t.png.height,128);}
 const s=JSON.parse(read('public/assets/native/projectiles/angela-s1/shaders/manifest.json'));assert.equal(s.errors.length,0);assert.deepEqual(s.shaders.map(x=>x.shader_name),['S_Game_Effects/Additive','S_Game_Effects/AlphaBlend']);for(const x of s.shaders)for(const p of x.programs)assert.equal(hash(read('public/assets/native/projectiles/angela-s1/shaders/'+p.file)),p.text_sha256);
 assert.equal(hash(read('public/assets/native/projectiles/angela-s1/shaders/manifest.json')),proof.shaderPrograms.sha256);
});
