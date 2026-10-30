import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {createHash} from 'node:crypto';
import {build} from 'esbuild';
const built=await build({entryPoints:['src/native-skill-damage-profile.ts'],bundle:true,write:false,format:'esm',platform:'node'});
const module=await import(`data:text/javascript;base64,${Buffer.from(built.outputFiles[0].text).toString('base64')}`);
const ledgerBytes=await readFile('public/reference/native-combat/skill-damage-types.json');
const ledger=JSON.parse(ledgerBytes);
const hash=(bytes)=>createHash('sha256').update(bytes).digest('hex');

test('small generated route module matches the twelve source branch sets and current proof hashes',async()=>{
  assert.equal(Object.keys(module.nativeSkillDamageProfile).length,12);
  for(const root of ledger.roots){
    const row=module.nativeSkillDamageProfile[root.skillId];
    assert.deepEqual(row.damageTypes,root.configuredBranchDamageTypes);
    assert.equal(row.nativeHeroId,Math.floor(root.skillId/100));
    assert.equal(module.nativeSkillDamageRouteId(row.nativeHeroId,row.slot),root.skillId);
  }
  assert.equal(module.nativeSkillDamageSource.ledgerSha256,hash(ledgerBytes));
  const mitigationBytes=await readFile('public/reference/native-combat/mitigation.json');
  assert.equal(module.nativeSkillDamageSource.mitigationLedgerSha256,hash(mitigationBytes));
  assert.equal(ledger.hurtConsumerProof.sha256,hash(mitigationBytes));
  assert.ok(built.outputFiles[0].text.length<12000,'runtime module excludes full source programs/branch gates');
});

test('exact Arthur and Angela source routes expose their unambiguous configured types',()=>{
  assert.deepEqual([1,2,3].map(slot=>module.nativeSkillDamageTypeForRoute(142,slot)),[1,1,1]);
  assert.deepEqual([1,2,3].map(slot=>module.nativeSkillDamageTypeForRoute(166,slot)),[0,0,1]);
  assert.equal(module.nativeSkillDamageTypeForRoute(169,2),1);
  assert.equal(module.nativeSkillDamageTypeForRoute(169,3),0);
  assert.equal(module.nativeUnambiguousSkillDamageType(16600),0);
});

test('Hou Yi mixed basic/replacement branches and unknown routes do not invent an unambiguous type',()=>{
  for(const id of[16900,16910]){
    assert.deepEqual(module.nativeSkillDamageProfile[id].damageTypes,[0,1]);
    assert.equal(module.nativeUnambiguousSkillDamageType(id),undefined);
  }
  assert.equal(module.nativeUnambiguousSkillDamageType(99999),undefined);
  const mixedMagic=ledger.hurtRecords.filter(row=>[169011,169021,169031].includes(row.combineId));
  assert.equal(mixedMagic.length,3);
  assert.ok(mixedMagic.every(row=>row.functionType===1));
  assert.ok(ledger.edges.some(edge=>edge.to==='combine:169021'&&edge.proof.conditions.length>0));
});
