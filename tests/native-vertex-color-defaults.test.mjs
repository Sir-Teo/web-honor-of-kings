import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {createHash} from 'node:crypto';
const hash=b=>createHash('sha256').update(b).digest('hex');
const bytes=await readFile('public/reference/native-roster/vertex-color-defaults.json');
const proof=JSON.parse(bytes);const policy=JSON.parse(await readFile('public/reference/native-roster/shadow-policy.json'));
test('engine COLOR0 semantic and explicit constant lowering establish ordinary white',()=>{
 assert.equal(proof.semanticBinding.string,'in_COLOR0');assert.equal(proof.semanticBinding.value,3);assert.equal(proof.missingChannelBuilder.sourceSwitchSelectedByte,9);
 assert.deepEqual(proof.conclusion.ordinaryMissingColorDefault,[1,1,1,1]);assert.equal(proof.conclusion.defaultStreamByteOffset,4);
 assert.equal(Buffer.from(proof.defaultBuffer.bytesHex,'hex').subarray(4,8).toString('hex'),'ffffffff');
 const instruction=proof.sourceCodeRanges.flatMap(r=>r.instructions).find(i=>i.rva==='0x121c818');assert.match(instruction.operation,/fmov v0\.4s, #1\.0/);
 for(const range of proof.sourceCodeRanges)assert.equal(hash(Buffer.from(range.instructions.map(i=>i.bytes).join(''),'hex')),range.sha256);
});
test('all source shadow meshes lack colors and serialized stream overrides',()=>{
 assert.equal(proof.staticMeshColorAbsence.length,17);
 for(const m of proof.staticMeshColorAbsence){assert.equal(m.serializedVertexChannel.dimension,0);assert.equal(m.compressedFloatColorItemCount,0);assert.equal(m.externalStream.size,0);assert.equal(m.additionalVertexStreams.m_PathID,0);assert.equal(m.enlightenVertexStream.m_PathID,0);}
});
test('shadow policy binds exact shader/engine proofs and source sampler enums',async()=>{
 assert.equal(policy.engineColorDefault.proofSha256,hash(bytes));assert.equal(policy.engineColorDefault.engineSha256,proof.engine.sha256);
 assert.equal(hash(await readFile('public'+policy.shader.programUrl)),policy.shader.program.text_sha256);
 assert.equal(policy.renderStateNames.srcBlend,'Zero');assert.equal(policy.renderStateNames.destBlend,'SrcColor');assert.equal(policy.shader.state.rtBlend0.colMask.val,14);
 assert.equal(policy.samplerPolicy.filter,'Bilinear');assert.equal(policy.samplerPolicy.wrapU,'Repeat');
 for(const r of policy.renderers){assert.equal(r.mainTexture.sampler.m_FilterMode,1);assert.equal(r.mainTexture.sampler.m_WrapU,0);assert.equal(r.mainTexture.sampler.m_WrapV,0);assert.equal(r.textureMipFields.m_MipCount,1);}
 assert.ok(policy.limits.some(l=>l.includes('No active hero/shadow draw')));
});
