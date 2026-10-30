import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import crypto from 'node:crypto';
const p=JSON.parse(fs.readFileSync(new URL('../public/reference/native-lighting/tutorial-quality.json',import.meta.url)));
test('native quality getters are source-checked independent settings',()=>{
 assert.equal(p.context.mode,'onboarding tutorial');
 assert.deepEqual(p.observations.map(x=>x.value),[2147483647,0,4]);
 assert.deepEqual(p.icallRegistration.functionNamesAndTargets.map(x=>x.targetRva),['0x96ee78','0x962034']);
 assert.ok(p.sourceCodeChecks.every(x=>x.liveEqualsSource));
});
test('live keyword and per-draw captures support empty keyword inputs',()=>{
 const h=p.heroRendererObservation;
 for(const c of Object.values(h.captures))assert.equal(crypto.createHash('sha256').update(Buffer.from(c.bytesHex,'hex')).digest('hex'),c.receipt.sha256);
 const m=Buffer.from(h.captures['body-native-material'].bytesHex,'hex');
 assert.equal(m.readBigUInt64LE(0xc0),0n);assert.equal(m.readBigUInt64LE(0xe0),0n);
 const r=Buffer.from(h.captures['mesh-body-renderer'].bytesHex,'hex');assert.equal(r.readBigUInt64LE(0x1d0),0n);
 const indexed=Buffer.from(h.captures['body-renderer-draw-block-arrays'].bytesHex,'hex');assert.equal(indexed.readBigUInt64LE(0x28),0n);assert.equal(indexed.readBigUInt64LE(0x38),0n);
 const bits=Buffer.from(h.captures['global-keyword-bits'].bytesHex,'hex');assert.equal((bits.readBigUInt64LE()>>38n)&1n,0n);
});
test('quality slot4 and model LOD3 are preserved separately from shader LOD2',()=>{
 const h=p.heroRendererObservation;assert.equal(h.modelName,'16900_HouYi_LOD3(Clone)');assert.equal(h.shaderName,'S_Game_Hero/Hero_Battle_LOD2');
 assert.equal(h.retainedModelAssociation.qualitySlot,4);assert.equal(h.retainedModelAssociation.registry.fileKey,'398fadbacb2a6733');
 assert.match(h.qualification,/still being joined/);
});
test('complete registered global keyword list has only cloud-shadow enabled',()=>{
 const g=p.heroRendererObservation.globalKeywords;
 assert.equal(g.entries.length,73);assert.deepEqual(g.entries.filter(x=>x.enabled).map(x=>x.name),['_UseHeroCloudShadow']);
 assert.equal(g.effectTexGloballyRegistered,false);assert.equal(g.noiseTexGloballyRegistered,false);
 assert.equal(g.entries[38].name,'_USE_VOLUMETRIC_LIGHTMAP');assert.equal(g.entries[38].enabled,false);
});
