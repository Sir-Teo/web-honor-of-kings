import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import crypto from 'node:crypto';
const p=JSON.parse(fs.readFileSync('public/reference/native-roster/practice-shader-routing.json'));
const hash=b=>crypto.createHash('sha256').update(b).digest('hex');
const range=name=>p.code.find(r=>r.label===name);
const instruction=(name,rva,mnemonic,operands)=>assert.ok(range(name).instructions.some(i=>i.rva===rva&&i.mnemonic===mnemonic&&i.operands===operands),`${name}:${rva}`);
test('JuNei source requests opaque body and Vertex outline lists with exact tag identities',()=>{
 assert.equal(hash(fs.readFileSync('public'+p.bodyPolicy.url)),p.bodyPolicy.sha256);
 const body=JSON.parse(fs.readFileSync('public'+p.bodyPolicy.url));
 assert.ok(body.passes[0].state.m_Tags.tags.some(([k,v])=>k==='LIGHTMODE'&&v==='Vertex'));
 assert.ok(!body.passes[1].state.m_Tags.tags.some(([k])=>k==='LIGHTMODE'));
 assert.deepEqual(p.JuNeiPassRequests.opaque.tagArray,['ForwardBase','SRPDEFAULTUNLIT']);assert.equal(p.JuNeiPassRequests.vertex.tag,'Vertex');
 const fields=p.registeredFields.find(t=>t.name==='CommonUtils').fields;
 for(const [name,offset]of[['s_ShaderTagId_ForwardBase',0x38],['s_ShaderTagId_SRPDefaultUnlit',0x68],['s_ShaderTagId_Vertex',0x54],['s_ShaderTagId_ForwardBase_SRPDefaultUnlit',0x70]])assert.equal(fields.find(f=>f.name===name).offset,offset);
 assert.deepEqual(p.literalBindings.slice(0,3).map(l=>l.text),['ForwardBase','SRPDEFAULTUNLIT','Vertex']);
 instruction('Opaque-tag-array','0xc576c14','ldr','x2, [x8, #0x70]');instruction('Vertex-tag','0xc57734c','ldr','w23, [x8, #0x54]');
 instruction('Engine-missing-LightMode-fallback','0xf4d140','ldr','w25, [x8, #0x938]');instruction('Engine-missing-LightMode-fallback','0xf4d194','mov','w12, w25');
 assert.ok(p.code.every(r=>r.passiveCodeEqual));
});
test('source effect and VLM keyword routes retain their actual scopes and gates',()=>{
 assert.equal(p.literalBindings.find(l=>l.text==='_EFFECT_TEX_ON').slotRva,'0xf2f3738');assert.equal(p.literalBindings.find(l=>l.text==='_USE_VOLUMETRIC_LIGHTMAP').slotRva,'0xf2f5680');
 instruction('Effect-keyword-field-install','0x5b53f94','str','x8, [x20, #0x28]');
 instruction('Material-enable-keyword','0x6a38ca8','blr','x8');instruction('Material-disable-keyword','0x6a38d3c','blr','x8');
 instruction('VLM-keyword-disable-first','0xc60cd64','blr','x8');instruction('VLM-static-enable','0xc60d36c','blr','x8');
 assert.deepEqual(p.metadataParameters.find(m=>m.method==='ApplyVLMPropertiesToBlock').parameters.filter(p=>['primaryValid','secondValid','isInTransition'].includes(p.name)).map(p=>p.name),['primaryValid','secondValid','isInTransition']);
 assert.equal(p.keywordWriters.effectTex.selectedHeroEffectStateBound,false);assert.equal(p.keywordWriters.vlm.selectedHeroValidityStateBound,false);
});
test('source quality mapping does not imply active maximumLOD, replacement or draw state',()=>{
 const lod=p.metadataEnums.find(e=>e.name==='ShaderLOD');assert.deepEqual(lod.fields.map(f=>[f.name,f.value]),[['LOD100',1],['LOD500',64],['LOD600',128]]);
 assert.equal(p.quality.bodySubshaderLod,200);assert.equal(p.quality.installedEffectiveMaximumLodBound,false);
 assert.deepEqual(p.admission,{activePracticeDrawProved:false,activeBodyVariantProved:false,sourceJuNeiRequestsBodyAndVertexLists:true});
 assert.match(p.quality.ShaderRepace,/no exact replacement consumer/);
});
