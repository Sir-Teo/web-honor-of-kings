import test from'node:test';import assert from'node:assert/strict';import fs from'node:fs';import crypto from'node:crypto';import{build}from'esbuild';import*as THREE from'three';
const bundle=await build({stdin:{contents:"export*from'./src/native-particle-stream-subset';export*from'./src/native-projectile-packed-color-profile';",resolveDir:process.cwd()},bundle:true,write:false,format:'esm',platform:'node'});
const api=await import('data:text/javascript;base64,'+Buffer.from(bundle.outputFiles[0].text).toString('base64'));
const profile=api.NATIVE_ANGELA_S1_LOD4_PACKED_COLOR_PROFILE;
const hash=b=>crypto.createHash('sha256').update(b).digest('hex');
const bytes=fs.readFileSync('public'+profile.proofUrl),p=JSON.parse(bytes);
test('source constant startColor packing matches actual ARM64 FMLA half-up fixtures',()=>{
 assert.equal(hash(bytes),profile.proofSha256);
 for(const f of p.fixtures)assert.deepEqual(api.nativeParticleConstantColorBytes(f.inputFloat32),f.rgbaBytes);
 assert.deepEqual(api.nativeParticleConstantColorBytes(p.constantModePacking.inputRgbaFloat32),[204,204,204,155]);
 assert.deepEqual(p.fixtures[2].rgbaBytes,[1,3,5,129]);
 assert.throws(()=>api.nativeParticleConstantColorBytes([NaN,0,0,0]),/Four finite/);
 assert.equal(p.conditions.colorBySpeedEnabled,false);assert.equal(p.conditions.rendererApplyActiveColorSpace,false);
});
test('native stream Color case writes four bytes and final mode1 writer preserves the packed word',()=>{
 assert.equal(p.tables.stream3Jump.targetRva,'0x15e7d08');
 const declaration=p.code.find(c=>c.name==='Color stream declaration').assembly;
 assert.ok(declaration.includes('15e7d0c: mov w9, #0x402'));
 assert.ok(declaration.includes('15e7d14: add w8, w8, #4'));
 const writer=p.code.find(c=>c.name==='ordinary packed color vertex write').assembly;
 assert.ok(writer.includes('1a83cd4: ldr w29, [x10, x23, lsl #2]'));
 assert.ok(writer.includes('1a83cd8: str w29, [x28], #4'));
 for(const c of p.code)assert.equal(hash(Buffer.from(c.bytesHex,'hex')),c.sha256);
});
test('format2 backend explicitly selects normalized unsigned-byte4 via named GLES callback',()=>{
 const g=p.glesFormatDecoder;
 const row=Buffer.from(g.sourceQuadHex,'hex').readBigUInt64LE(4);
 assert.equal(row,0x200001401n);
 assert.equal(Number(row&0xffffffffn),5121);assert.equal(Number((row>>32n)&1n),0);assert.equal(Number((row>>33n)&1n),1);
 assert.deepEqual(g.importBinding,{section:'.rela.plt',gotRva:'0x1c61b08',symbol:'dlsym'});
 assert.ok(p.code.find(c=>c.name==='GLES named attribute loader').assembly.includes('11ef844: str x8, [x19, #0x630]'));
 assert.ok(p.code.find(c=>c.name==='GLES normalized byte call').assembly.includes('121c730: ldr x6, [x20, #0x630]'));
 assert.equal(profile.attributeNormalized,true);assert.equal(profile.attributeItemSize,4);assert.equal(profile.activeNativeDrawObserved,false);
 const attribute=new THREE.Uint8BufferAttribute(profile.rgbaBytes,4,profile.attributeNormalized);
 assert.deepEqual([attribute.getX(0),attribute.getY(0),attribute.getZ(0),attribute.getW(0)],profile.rgbaBytes.map(n=>n/255));
});
