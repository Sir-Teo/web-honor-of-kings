import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {createHash} from 'node:crypto';
import {build} from 'esbuild';
const compiled=await build({entryPoints:['src/native-skill-energy.ts'],bundle:true,write:false,format:'esm',platform:'node'});
const {NATIVE_SKILL_ENERGY:skills,NATIVE_SKILL_ENERGY_SOURCE:source,nativeSkillEnergyCost:cost}=await import(`data:text/javascript;base64,${Buffer.from(compiled.outputFiles[0].text).toString('base64')}`);
const digest=bytes=>createHash('sha256').update(bytes).digest('hex');
test('selected numerical skill costs retain the named table62 and exact native linker proof',async()=>{
  const bytes=await readFile('public'+source.proofUrl);assert.equal(digest(bytes),source.proofSha256);
  const proof=JSON.parse(bytes);assert.equal(proof.sourceTable.id,62);assert.equal(proof.sourceTable.recordSize,1088);
  assert.equal(proof.sourceTable.sha256,source.tableSha256);assert.equal(proof.sourceTable.size,4161016);
  assert.deepEqual(proof.skills,skills);
  for(const method of proof.methods){
    assert.equal(method.sourceBytesEqual,true);
    assert.equal(digest(Buffer.from(method.instructions.map(i=>i.bytes).join(''),'hex')),method.receipt.sha256);
  }
  const offsets=await readFile('public/reference/native-roster/field-offset-validation.json');assert.equal(digest(offsets),proof.registeredOffsetsSha256);
  const roster=JSON.parse(await readFile('public/reference/native-roster/roster.json','utf8'));
  for(const [id,skill]of Object.entries(skills)){
    const raw=roster.skills.find(s=>s.id===Number(id));assert.deepEqual(skill.source,raw.source);
    assert.equal(skill.baseCost,raw.raw.iEnergyCost);assert.equal(skill.growthPerRank,raw.raw.iEnergyCostGrowth);
    assert.equal(skill.calculationType,0);
  }
});
test('native numerical cost uses skill rank, with the resource-context guard kept explicit',()=>{
  assert.deepEqual([16610,16620,16630,14210,14220,14230,16910,16920,16930].map(id=>cost(id,1)),[0,0,0,40,60,90,50,40,130]);
  assert.equal(cost(14220,6),110);assert.equal(cost(16930,3),160);
  assert.equal(cost(14220,6,false),0);
  assert.throws(()=>cost(14220,0));assert.throws(()=>cost(99999,1));
});
