import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
import {build} from 'esbuild';
import {optionalReferenceInputAvailable} from './helpers/optional-reference-input.mjs';
const sha=b=>createHash('sha256').update(b).digest('hex');
const proof=JSON.parse(readFileSync('public/reference/native-combat/skill-cdr.json'));
const built=await build({entryPoints:['src/native-skill-cdr.ts'],bundle:true,write:false,format:'esm',platform:'node'});
const {nativeOrdinaryEquipmentCdrPropertyPrepared:property,nativeSkillOwnerCooldownPrepared:cooldown}=await import('data:text/javascript;base64,'+Buffer.from(built.outputFiles[0].text).toString('base64'));
const propertyAdmission={actualProperty19NoCallbackOrOverrides:true,otherAccumulatorsNeutral:true,selectedPolicyBoundsResolved:true,conversionKeyMissResolved:true};
const admission={currentSlotConfigAndRawRankResolved:true,noCooldownObserverHooks:true,actualProperty19AndBoundsResolved:true,actualOwnerHandleAndComponent436Resolved:true,ordinaryNonbasicSlot:true};
const propertyInput=f=>({extra54:f.extra54,upper6c:f.upper6c,lower70:f.lower70,upperExtra74:f.upperExtra74});
const cooldownInput=(f,total)=>({preOwnerCooldownMs:f.preOwnerCooldownMs,slotIndex:f.slotIndex,ownerHandleValid:f.ownerValid,property19Total:total,upper6c:f.upper6c,upperExtra74:f.upperExtra74,skillAdjustment30:f.skillAdjustment30,owner170Byte436:f.owner170Byte436});
test('cooldown owner-stage proof authenticates whole code, raw skill rows, policy table and unchanged harness definitions',()=>{
 for(const row of [proof.generator,proof.helper,proof.harnessDefinition,...proof.dependencies])assert.equal(sha(readFileSync(row.path)),row.sha256,row.path);
 assert.equal(proof.harnessDefinition.previousPublishingCodeExecuted,false);
 if(optionalReferenceInputAvailable(proof.nativeSource.path))assert.equal(sha(readFileSync(proof.nativeSource.path)),proof.nativeSource.sha256);
 for(const row of proof.code){const b=Buffer.from(row.bytesHex,'hex');assert.equal(b.length,row.length);assert.equal(sha(b),row.sha256);assert.equal(row.instructions.length,row.length/4);}
 for(const row of proof.sourceRows){const b=Buffer.from(row.bytesHex,'hex');assert.equal(b.length,1088);assert.equal(sha(b),row.sha256);assert.equal(b.readInt32LE(0),row.skillId);assert.equal(b.readInt32LE(192),row.configuredCooldownMs);}
 const caps=Buffer.from(proof.capTable.bytesHex,'hex');assert.equal(sha(caps),proof.capTable.sha256);
 for(const row of proof.capTable.rows){assert.equal(caps[row.byteOffset],row.policy);assert.equal(caps[row.byteOffset+1],19);assert.equal(caps.readInt32LE(row.byteOffset+4),row.upper);assert.equal(caps.readInt32LE(row.byteOffset+8),row.lower);}
 assert.equal(proof.emulation.wholeOriginalGetCD,true);assert.equal(proof.emulation.wholeOriginalPropertyGetter,true);assert.equal(proof.emulation.propertyOutputStubs,0);
 assert.equal(proof.pointerFixups['0x4ac4b48'],'0x2c2e208');assert.equal(proof.pointerFixups['0x4bdadb0'],'0x40d46cc');
});
test('prepared property and cooldown helpers match every whole native owner calculation including slot boundaries and overflow',()=>{
 assert.equal(proof.fixtures.length,152);
 for(const f of proof.fixtures){
  const total=property(propertyInput(f),propertyAdmission),actual=cooldown(cooldownInput(f,total),admission);
  assert.equal(actual.calculatedMs,f.nativeCalculatedMs,JSON.stringify(f));
  const readsTotal=f.ownerValid&&f.slotIndex>=1&&f.slotIndex<=4;
  assert.equal(f.propertyQueries.length,Number(readsTotal));
  if(readsTotal){assert.equal(total,f.propertyTotalUsed);assert.equal(f.propertyQueries[0].argument1,1);assert.equal(f.propertyQueries[0].argument2,0);}
  assert.equal(actual.propertyContributionUsed,f.propertyTotalUsed??0);
 }
});
test('ordinary item CDR affects configured hero slots while prepared Flash6 retains120000 without special adjustments',()=>{
 const angela=proof.fixtures.filter(f=>f.skillId===14210&&f.slotIndex===1&&f.skillAdjustment30===0&&f.flat34===0&&f.owner170Byte436===0&&f.ownerValid&&f.upper6c===4000&&f.lower70===0&&f.upperExtra74===0);
 assert.deepEqual(angela.filter(f=>[0,1000,3999,4000,4500,10000].includes(f.extra54)).map(f=>[f.extra54,f.nativeCalculatedMs]),[[0,5000],[1000,4500],[3999,3000],[4000,3000],[4500,3000],[10000,3000]]);
 const flash=proof.fixtures.filter(f=>f.skillId===80115&&f.slotIndex===6&&f.skillAdjustment30===0&&f.ownerValid&&f.owner170Byte436===0&&f.upperExtra74===0);
 assert.ok(flash.length>=6);for(const f of flash)assert.equal(f.nativeCalculatedMs,120000);
 const modified=proof.fixtures.find(f=>f.skillId===80115&&f.slotIndex===6&&f.skillAdjustment30===5000&&f.upperExtra74===0);assert.equal(modified.nativeCalculatedMs,72000);
 assert.deepEqual([...new Set(proof.capTable.rows.map(r=>r.upper))],[4000,6000,10000]);assert.equal(proof.capTable.selectedPolicyObserved,false);
});
test('cooldown source helper requires resolved owner/property policy and rejects unknown basic or invalid integer inputs',()=>{
 const f=proof.fixtures[0],input=cooldownInput(f,0);
 for(const key of Object.keys(admission))assert.throws(()=>cooldown(input,{...admission,[key]:false}),RangeError);
 for(const change of [{slotIndex:0},{ownerHandleValid:1},{owner170Byte436:256},{preOwnerCooldownMs:1.5},{upper6c:Infinity}])assert.throws(()=>cooldown({...input,...change},admission),RangeError);
 for(const key of Object.keys(propertyAdmission))assert.throws(()=>property(f,{...propertyAdmission,[key]:false}),RangeError);
});
