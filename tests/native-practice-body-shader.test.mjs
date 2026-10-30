import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import crypto from 'node:crypto';
const p=JSON.parse(fs.readFileSync('public/reference/native-roster/practice-body-shader-policy.json'));
const hash=b=>crypto.createHash('sha256').update(b).digest('hex');
test('dictionary-assisted segments resolve every actual pass program and keyword fixture',()=>{
 assert.equal(p.shader.fileKey,'6da128789fa09866');assert.equal(p.shader.pathId,'8511883054250907143');assert.deepEqual(p.shader.platforms,[9]);
 assert.equal(p.decode.segmentProof.length,12);assert.equal(p.records.length,10);
 for(const pass of p.passes)for(const bound of pass.programs){const r=p.records[bound.source.m_BlobIndex];assert.equal(r.recordType,4);assert.deepEqual(r.keywords,bound.source.m_KeywordIndices.map(i=>p.shader.keywordNames[i]));assert.equal(p.records[bound.parameterBlobIndex].recordType,2);}
 const programs=p.records.filter(r=>r.recordType===4);assert.deepEqual(programs.map(r=>[r.blobIndex,r.keywords]),[[1,[]],[6,[]],[7,['_USE_VOLUMETRIC_LIGHTMAP']],[8,['_EFFECT_TEX_ON']],[9,['_EFFECT_TEX_ON','_USE_VOLUMETRIC_LIGHTMAP']]]);
 for(const r of programs){const b=fs.readFileSync('public'+r.codeUrl);assert.equal(hash(b),r.codeSha256);assert.equal(b.length,r.codeBytes);assert.match(b.toString(),/#version 300 es/);assert.ok(!b.toString().includes('sampler2D _LightTex'));}
});
test('plain source body inputs, material defaults and sampler requirements remain explicit',()=>{
 const r=p.records[6];assert.deepEqual(r.vertexInputs.map(i=>i.name),['in_POSITION0','in_TEXCOORD0','in_NORMAL0']);assert.deepEqual(p.plainBody.samplers.map(s=>s.name),['_MainTex']);assert.equal(p.plainBody.requiredGlobalUniforms.length,6);
 assert.deepEqual(p.heroes.map(h=>h.hero),['hou-yi','angela','arthur']);
 for(const h of p.heroes){assert.deepEqual(h.validKeywords,[]);assert.deepEqual(h.disabledShaderPasses,[]);assert.equal(h.savedProperties.m_Floats.find(([k])=>k==='_MulColor')[1],1);for(const t of h.textures.filter(t=>t.bound)){assert.equal(t.sampler.m_FilterMode,1);assert.equal(t.sampler.m_WrapU,0);assert.equal(t.sampler.m_WrapV,0);assert.equal(t.textureColorSpaceRaw,1);}}
 const state=p.passes.find(x=>x.passIndex===1).state;assert.equal(state.rtBlend0.srcBlend.val,1);assert.equal(state.rtBlend0.destBlend.val,0);assert.equal(state.culling.val,2);assert.equal(state.zWrite.val,1);
});
test('captured program preserves manual color transfer while active draw selection fails closed',()=>{
 const code=fs.readFileSync('public'+p.records[6].codeUrl,'utf8');assert.match(code,/0\.305306017/);assert.match(code,/0\.532999992/);assert.match(code,/1\.0>=g_ExposureScale\.w/);assert.match(code,/0\.0<hlslcc_mtx4x4g_ColorMatrix\[3\]\.w/);
 assert.equal(p.admission.unambiguousActivePracticePass,false);assert.ok(p.admission.reasons.some(r=>r.includes('global')));assert.equal(p.lightingSource.projectColorSpace,0);
});
