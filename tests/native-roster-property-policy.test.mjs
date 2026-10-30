import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import crypto from 'node:crypto';
const read=p=>JSON.parse(fs.readFileSync(p));
const hash=p=>crypto.createHash('sha256').update(fs.readFileSync(p)).digest('hex');
const policy=read('public/reference/native-roster/property-policy.json');
test('Sun Bin source constants retain exact native semantics and absent target',()=>{
 const m=policy.models.find(m=>m.heroId===118);
 assert.equal(m.clips.length,14);
 assert.equal(m.clips.filter(c=>c.supportedTransformBinding).length,13);
 assert.equal(policy.sunBin.nativeResolvedType,7);
 assert.equal(policy.sunBin.epsilonBits,'0x3a83126f');
 assert.equal(policy.sunBin.retainedPrefabTargetPresent,false);
 assert.ok(!m.nodes.some(n=>n.name==='come on'));
 for(const c of m.clips){
  assert.equal(hash('public'+c.rawUrl),c.rawSha256);
  assert.equal(hash('public'+c.decodedUrl),c.decodedSha256);
  assert.equal(c.sourceBinding.classID,1);
  assert.equal(c.sourceBinding.attribute,'m_IsActive');
  assert.equal(c.constantValue,['Run_1','Run_3'].includes(c.name)?1:0);
  for(const k of c.streamedKeys)assert.deepEqual(k.coefficients,[0,0,0,c.constantValue]);
 }
});
test('Devara stays opaque and actual source has no morph channels',()=>{
 const m=policy.models.find(m=>m.heroId===537);
 assert.equal(m.clips.filter(c=>c.supportedTransformBinding).length,3);
 for(const p of m.meshShapeEvidence){assert.ok(Object.values(p.shapeCounts).every(n=>n===0));assert.deepEqual(p.defaultBlendShapeWeights,[]);}
 for(const c of m.clips){assert.ok(c.sourceBindings.every(b=>(b.typeID===137&&b.customType===22)||(b.typeID===1&&b.customType===0)));if(c.supportedTransformBinding){assert.equal(c.sourceBindings.length,1);assert.equal(c.sourceBindings[0].typeID,1);assert.equal(c.sourceBindings[0].attribute,2086281974);}}
 assert.equal(policy.devara.semantic,'opaque');
});
test('legacy missing target has source type0 construction and both apply guards',()=>{
 assert.equal(policy.sunBin.legacyMissingTargetConclusion.jumpTable.type0Offset,0);
 assert.equal(policy.sunBin.legacyMissingTargetConclusion.jumpTable.targetRva,'0x1389568');
 assert.ok(policy.sourceCodeRanges.find(r=>r.label==='legacy-class-property-zero-type-construction').instructions.some(i=>i.rva==='0x138581c'&&i.mnemonic==='mov'&&i.operands==='w10, wzr'));
 assert.ok(policy.sourceCodeRanges.find(r=>r.label==='legacy-deferred-apply-type-guard').instructions.some(i=>i.rva==='0x1387c44'&&i.mnemonic==='cbz'));
 assert.match(policy.sunBin.dynamicChildQualification,/may instantiate/);
 for(const m of policy.models){assert.equal(hash('public'+m.modelUrl),m.modelSha256);for(const c of m.clips)assert.ok(read('public'+m.modelUrl).clips.find(x=>x.name===c.name).unsupportedPropertyTrackCount>0);}
 assert.ok(policy.sourceCodeRanges.some(r=>r.label==='single-binding-caller-guard'&&r.instructions.some(i=>i.rva==='0x13d1ae4'&&i.mnemonic==='tbz')));
});
