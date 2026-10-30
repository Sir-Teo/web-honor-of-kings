import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
const read=p=>readFileSync(new URL(`../${p}`,import.meta.url));
const p=JSON.parse(read('public/reference/native-lighting/tutorial-hero-material.json'));
test('tutorial material sheet uses distinct source typed bases and exact registered names',()=>{
 assert.equal(p.context.nativeMaterial,'0x7123eabe80');assert.equal(p.context.sheet,'0x7123eabfe0');
 assert.equal(p.decode.floatValueBaseOffset,'0x168');assert.equal(p.decode.colorValueBaseOffset,'0x178');assert.equal(p.decode.nameCount,1463);
 assert.equal(p.properties.length,38);assert.equal(p.properties.filter(x=>x.kind==='float').length,12);
 const get=n=>p.properties.find(x=>x.name===n);assert.deepEqual(get('_BaseColor').storedValues,[1,1,1,1]);assert.deepEqual(get('_MainTex_ST').storedValues,[1,1,0,0]);assert.deepEqual(get('_MainTex_TexelSize').storedValues,[1/256,1/256,256,256]);
});
test('saved material comparisons preserve sole PlayerId difference without blaming RGB',()=>{
 assert.equal(p.savedComparisons.length,23);assert.deepEqual(p.savedComparisons.filter(x=>!x.equalFloat32).map(x=>x.name),['_PlayerId']);
 assert.equal(p.properties.find(x=>x.name==='_PlayerId').storedValues[0],Math.fround(8/255));
 for(const name of ['_Glossiness','_Metalness','_MulColor','_FresnelPow','_BaseColor','_HurtColor','_RimColor','_GlowColor','_ConstCloudShadowColor'])assert.equal(p.savedComparisons.find(x=>x.name===name).equalFloat32,true);
 const glsl=read('public/assets/native/heroes/shader-programs/6da128789fa09866-9-blob6.glsl').toString();
 const lines=glsl.split('\n').filter(x=>x.includes('_PlayerId')&&!x.includes('uniform'));
 assert.ok(lines.length>=2);assert.ok(lines.every(x=>/SV_Target0.w\s*=/.test(x)));
});
test('material passive snapshots and source consumers retain checked provenance',()=>{
 assert.ok(p.sourceCodeChecks.every(x=>x.liveEqualsSource));assert.equal(p.sourceCodeChecks.length,6);
 for(const c of p.captures)assert.equal(createHash('sha256').update(Buffer.from(c.bytesHex,'hex')).digest('hex'),c.receipt.sha256);
 assert.equal(createHash('sha256').update(read('public/assets/native/heroes/native-materials.json')).digest('hex'),p.savedAsset.sha256);
 assert.ok(p.limits.some(x=>/color-space conversion/.test(x)));
});
