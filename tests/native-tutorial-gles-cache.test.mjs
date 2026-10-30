import test from'node:test';
import assert from'node:assert/strict';
import {readFileSync}from'node:fs';
import {createHash}from'node:crypto';
const p=JSON.parse(readFileSync(new URL('../public/reference/native-lighting/tutorial-gles-cache-feasibility.json',import.meta.url)));
test('bounded GLES probe retains loaded encoders and checked source wrapper bytes',()=>{
 assert.ok(p.loadedDriverMappings.some(x=>x.includes('libGLESv2_enc.so')));assert.ok(p.loadedDriverMappings.some(x=>x.includes('libOpenglCodecCommon.so')));
 assert.equal(p.verifiedDriverFunctions.length,4);
 for(const c of p.verifiedDriverFunctions){assert.equal(c.runtimeEqualsLoadedArtifact,true);assert.equal(createHash('sha256').update(Buffer.from(c.bytesHex,'hex')).digest('hex'),c.receipt.sha256);}
});
test('driver validation metadata is not presented as captured numeric program or uniform state',()=>{
 assert.equal(p.result.activeProgramId,null);assert.equal(p.result.g_ColorMatrix,null);assert.equal(p.result.g_ExposureScale,null);
 const vector=p.verifiedDriverFunctions.find(x=>x.name.includes('s_glUniform4fv'));
 assert.ok(vector.assembly.some(x=>x.includes('ldr x4, [x21, #0x1060]')));assert.ok(vector.assembly.some(x=>x.includes('mov x3, x19')));
 const matrix=p.verifiedDriverFunctions.find(x=>x.name.includes('s_glUniformMatrix4fv'));
 assert.ok(matrix.assembly.some(x=>x.includes('ldr x5, [x22, #0x1088]')));
 assert.ok(p.limits.some(x=>x.includes('not proof that no uniform cache')));
});
