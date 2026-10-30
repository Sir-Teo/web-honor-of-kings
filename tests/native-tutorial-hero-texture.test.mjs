import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync}from'node:fs';
import {createHash}from'node:crypto';
const read=p=>readFileSync(new URL(`../${p}`,import.meta.url));
const p=JSON.parse(read('public/reference/native-lighting/tutorial-hero-texture.json'));
test('exact live MainTex property/tree/native map binds texture without filename inference',()=>{
 assert.equal(p.context.texturePropertyId,5);assert.equal(p.context.textureInstanceId,68906);assert.equal(p.context.nativeTexture,'0x709048fb10');
 assert.equal(p.observation.mainTex.name,'_MainTex');assert.equal(p.observation.mainTex.subId,0);assert.equal(p.observation.textureData,'0x709048a4d0');
 assert.equal(p.observation.objectMap.shift,46);assert.equal(p.observation.objectMap.mask,262143);
});
test('native format route distinguishes UNorm virtual graphics format from legacy TextureFormat',()=>{
 const f=p.nativeGetterPrediction.graphicsFormatVirtualResult;
 assert.equal(f.backendPointer,'0x0');assert.equal(f.graphicsFormat,120);assert.equal(f.graphicsFormatName,'RGB_ETC2_UNorm');assert.equal(f.texture2DFormatFinalGetterLegacyValue,45);
 assert.deepEqual(p.metadata.enumDefaults.map(x=>[x.name,x.value,x.encodedBytesHex]),[['RGB_ETC2_SRGB',119,'80ee'],['RGB_ETC2_UNorm',120,'80f0']]);
 assert.equal(p.nativeGetterPrediction.storedTextureColorSpace.rawValue,1);assert.equal(p.nativeGetterPrediction.activeTextureColorSpace.engineColorSpaceRaw,0);assert.equal(p.nativeGetterPrediction.activeTextureColorSpace.getterResult,0);
 assert.ok(p.limits.some(x=>/not a captured GPU/.test(x)));
});
test('texture proof preserves source checks and receipt hashes and dependent material binding',()=>{
 assert.equal(p.sourceCodeChecks.length,6);assert.ok(p.sourceCodeChecks.every(x=>x.liveEqualsSource));
 for(const c of p.captures)assert.equal(createHash('sha256').update(Buffer.from(c.bytesHex,'hex')).digest('hex'),c.receipt.sha256);
 assert.equal(createHash('sha256').update(read('public/reference/native-lighting/tutorial-hero-material.json')).digest('hex'),p.materialProof.sha256);
});
