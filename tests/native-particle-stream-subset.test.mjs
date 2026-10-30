import test from'node:test';
import assert from'node:assert/strict';
import fs from'node:fs';
import crypto from'node:crypto';
import{build}from'esbuild';
const built=await build({entryPoints:['src/native-particle-stream-subset.ts'],bundle:true,write:false,format:'esm',platform:'node'});
const api=await import('data:text/javascript;base64,'+Buffer.from(built.outputFiles[0].text).toString('base64'));
const p=JSON.parse(fs.readFileSync('public/reference/native-projectiles/particle-stream-subset.json'));
const hash=b=>crypto.createHash('sha256').update(b).digest('hex');
test('packed integer ColorModule operation matches native ARM64 fixtures and white preserves every byte',()=>{
 for(const f of p.packedColorSubset.fixtures)assert.equal(api.nativeParticlePackedColorProduct(f.base,f.multiplier),f.result);
 for(let byte=0;byte<256;byte++){
  const input=(byte|(byte<<8)|(byte<<16)|(byte<<24))>>>0;
  assert.equal(api.nativeParticlePackedColorProduct(input,0xffffffff),input);
 }
 assert.equal(p.packedColorSubset.serializedStartColorToNativePackedInitializationAdmitted,false);
 assert.equal(p.packedColorSubset.nativeGpuAttributeFormatAdmitted,false);
});
test('eight-point cutout staging matches every native float32 output without guessing world vertices',()=>{
 assert.deepEqual(api.nativeParticleCutoutStaging(p.geometryRoute.cutoutSourceUv),p.geometryRoute.fixtures);
 const b=Buffer.from(p.geometryRoute.nativeStagingOutputHex,'hex');
 assert.equal(hash(b),p.geometryRoute.nativeStagingOutputSha256);
 const vertices=p.geometryRoute.fixtures;
 for(let k=0;k<12;k++)for(let lane=0;lane<4;lane++){
  assert.equal(b.readFloatLE(k*32+lane*4),vertices[k].centered[0]);
  assert.equal(b.readFloatLE(k*32+16+lane*4),vertices[k].centered[1]);
  assert.equal(b.readFloatLE(0x180+k*32+lane*4),vertices[k].uv[0]);
  assert.equal(b.readFloatLE(0x180+k*32+16+lane*4),vertices[k].uv[1]);
  assert.equal(b.readUInt32LE(0x300+k*16+lane*4),k);
 }
 assert.throws(()=>api.nativeParticleCutoutStaging([0,1]),/Eight finite/);
 assert.equal(p.geometryRoute.finalStretchedWorldGeometryAdmitted,false);
});
test('particle-specific registry and conditional mode1 path retain original/passive code identity',()=>{
 assert.equal(p.registry.count,841);
 assert.equal(p.registry.icalls.find(i=>i.name.endsWith('::BakeMesh')).targetRva,'0xafe648');
 for(const c of p.code){assert.equal(hash(Buffer.from(c.bytesHex,'hex')),c.sha256);assert.equal(c.runtimeEqualsOriginal,true);assert.equal(c.receipt.sha256,c.sha256);}
 const asm=p.code.find(c=>c.name==='particle-mode1-writer-cutout').assembly;
 assert.ok(asm.includes('1a758d8: cbz w8, #0x1a7591c'));
 assert.ok(asm.includes('1a758e0: cbz w8, #0x1a7591c'));
 assert.ok(asm.includes('1a7590c: bl #0x1a682f0'));
 assert.equal(hash(fs.readFileSync('public'+p.source.manifestUrl)),p.source.manifestSha256);
});
