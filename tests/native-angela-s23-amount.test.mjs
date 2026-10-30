import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
const dir=new URL('../public/reference/native-combat/',import.meta.url);
const proof=JSON.parse(readFileSync(new URL('angela-s23-amount.json',dir)));
const hash=b=>createHash('sha256').update(b).digest('hex');

test('S23 ledger pins source graph, ordinary consumer and exact learned slot evidence',()=>{
 for(const [name,dep]of Object.entries(proof.dependencies))assert.equal(hash(readFileSync(new URL(name+'.json',dir))),dep.sha256,name);
 assert.equal(proof.reuse.fullSkillDamageAdmitted,false);
 assert.equal(proof.growthAdmission.rankMaximumProved,false);
 for(const s of proof.selected){
  assert.equal(s.learnedSlot.slot,s.skillSlot);
  assert.equal(s.learnedSlot.bIsUsableZeroLevel,0);
  assert.equal(s.flags.bGrowthType,0);
  assert.equal(s.flags.iGrowthLevelMax,0);
  assert.equal(s.flags.iOverlayMax,1);
  assert.equal(s.formula.overlayMultiplierRequired,1);
  assert.deepEqual(s.functions.map(x=>x.type),[1,28,29,-1]);
 }
});

test('S2/S3 magical Instant uses unique source record and explicit per-hit coefficients',()=>{
 const expected=new Map([[142200,[125,25,2000,2]],[142300,[150,40,2100,3]]]);
 for(const s of proof.selected){
  const [flat,growth,coef,slot]=expected.get(s.combineId);
  assert.equal(s.skillSlot,slot);
  assert.deepEqual(s.functions[0].parameters,[0,flat,0,coef,...Array(15).fill(0)]);
  assert.deepEqual(s.functions[0].growth,[0,growth,...Array(17).fill(0)]);
  const t=s.effect.hurtTrack;
  assert.equal(t.eventClass,'AGE::SkillFuncInstant');
  assert.equal(t.kind,0);assert.equal(t.enabled,true);assert.deepEqual(t.conditions,[]);
  assert.equal(t.events[0].startMs,0);
  assert.deepEqual(t.events[0].properties.map(x=>[x.name,x.value]),[['SkillFuncType',1]]);
  for(const fixture of s.fixtures){
   const term=Number(BigInt(fixture.magicAttackSnapshot)*BigInt(coef)/10000n);
   assert.equal(fixture.magicTerm,term);
   assert.equal(fixture.ordinaryBaseline,flat+growth*(fixture.resolvedNativeGrowthLevel-1)+term);
  }
 }
});

test('zero auxiliary reduction and zero row fade bypass S1 repeat attenuation',()=>{
 const instructions=new Map(proof.code.flatMap(r=>r.instructions).map(i=>[i.rva,[i.mnemonic,i.operands]]));
 assert.deepEqual(instructions.get('0x2be6180'),['cbz','w23, #0x2be6230']);
 assert.deepEqual(instructions.get('0x2be617c'),['ldr','w23, [x9, #0x5c]']);
 for(const s of proof.selected){
  assert.equal(s.flags.iOverlayFadeRate,0);
  assert.equal(s.auxiliary.modeByte15,0);assert.equal(s.auxiliary.reductionWord38,0);assert.equal(s.auxiliary.minimumWord3c,0);
  for(const count of [-2147483648,-1,0,1,2,10,2147483647]){
   const durationFactor=Math.max((10000-Math.imul((count-1)|0,s.auxiliary.reductionWord38))|0,s.auxiliary.minimumWord3c);
   assert.equal(durationFactor,10000);
  }
  assert.equal(s.formula.postArmorDurationFactor158,10000);
  assert.equal(s.formula.postArmorFadeFactor154,10000);
  assert.equal(s.formula.s1RepeatFactorApplies,false);
 }
 assert.equal(proof.reuse.reuseS1RepeatPolicy,false);
});

test('retained native multiplication widths remain meaningful for full-scale factors',()=>{
 const nativeStage=n=>Number(BigInt.asIntN(32,BigInt(n)*10000n)/10000n);
 for(const input of [1,125,150,50000,214748,214749,2147483647,-214749]){
  assert.equal(Math.trunc(Math.imul(input,10000)/10000),nativeStage(input));
 }
 assert.equal(nativeStage(214749),-214747);
 assert.notEqual(nativeStage(214749),214749);
});
