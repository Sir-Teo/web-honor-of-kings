import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {createHash} from 'node:crypto';
import {build} from 'esbuild';
const bundle=await build({entryPoints:['src/native-jungle-hou-yi-16930-eligibility.ts'],bundle:true,write:false,format:'esm',platform:'node'});
const m=await import('data:text/javascript;base64,'+Buffer.from(bundle.outputFiles[0].text).toString('base64'));
const bytes=await readFile('public/reference/native-combat/jungle-hou-yi-16930-eligibility.json');
const proof=JSON.parse(bytes);
const gates={actualActorType1WithSelectedUnmodifiedStaticAndControllerRow:true,originalLiteralFiltersAndDefaultsNoOverrides:true};
test('proof and exact26 raw source rows remain pinned',async()=>{
 assert.equal(createHash('sha256').update(bytes).digest('hex'),m.NATIVE_JUNGLE_HOU_YI_16930_SOURCE.sha256);
 assert.equal(proof.rows.length,26);assert.deepEqual(m.NATIVE_JUNGLE_HOU_YI_16930_ROWS,proof.rows);
 for(const row of proof.rows){
  const raw=await readFile('public'+row.sourceRowUrl);
  assert.equal(createHash('sha256').update(raw).digest('hex'),row.sourceRowSha256);
  assert.equal(raw[0xcc],row.monsterGradeRaw);assert.equal(raw[0xcd],row.monsterTypeRaw);
  assert.equal(raw[0xce],row.soldierTypeRaw);assert.equal(raw[0x101],row.bossRaw);
 }
});
test('all original row fixtures reject flight, admit burst category and reject control',()=>{
 for(const row of proof.rows){
  const result=m.nativeJungleHouYi16930CategoryPrepared(row.cfgId,row.difficulty,gates);
  assert.equal(result.flightCategoryEligible,!row.flightCategoryRejected);
  assert.equal(result.burstCategoryEligible,!row.burstCategoryRejected);
  assert.equal(result.controlAggregateEligible,row.controlAggregateEligible);
  assert.equal(result.monsterGradeRaw,3);assert.equal(result.monsterTypeRaw,2);
  assert.equal(result.damageProgramAddsCategoryFilter,false);assert.equal(result.slowProgramAddsCategoryFilter,false);
 }
 assert.equal(proof.positiveControl.monsterTypeRaw,2);assert.equal(proof.positiveControl.controlAggregateEligible,true);
});
test('boss, soldier and unresolved geometry do not replace actual grade classification',()=>{
 assert.deepEqual(new Set(proof.rows.map(r=>r.bossRaw)),new Set([0,1]));
 assert.ok(new Set(proof.rows.map(r=>r.soldierTypeRaw)).size>10);
 assert.equal(m.nativeJungleHouYi16930CategoryPrepared(16410,1,gates).controlAggregateEligible,false);
 assert.throws(()=>m.nativeJungleHouYi16930CategoryPrepared(266013,0,gates),RangeError);
 assert.throws(()=>m.nativeJungleHouYi16930CategoryPrepared(1670,1,gates),RangeError);
 assert.throws(()=>m.nativeJungleHouYi16930CategoryPrepared(266013,1,{...gates,actualActorType1WithSelectedUnmodifiedStaticAndControllerRow:false}),RangeError);
});
test('exact-key category lookup binds known rows without aliasing unknown spawns',()=>{
 assert.equal(Object.keys(m.NATIVE_JUNGLE_CATEGORY_BY_KEY).length,26);
 for(const row of proof.rows){
  const value=m.nativeJungleCategoryForKey(row.key);
  assert.equal(value.cfgId,row.cfgId);assert.equal(value.difficulty,row.difficulty);
  assert.equal(value.rawActorType,1);assert.equal(value.controllerGrade,3);
  assert.equal(value.staticMonsterType,2);assert.equal(value.staticSoldierType,row.soldierTypeRaw);
  assert.equal(value.category,'advanced-monster');assert.equal(value.flightCategoryEligible,false);
  assert.equal(value.burstCategoryEligible,true);assert.equal(value.controlAggregateEligible,false);
  assert.ok(Object.isFrozen(value));
 }
 for(const key of ['266013','266013:0','0266013:1','__proto__','toString','1670:1'])assert.equal(m.nativeJungleCategoryForKey(key),undefined);
});
