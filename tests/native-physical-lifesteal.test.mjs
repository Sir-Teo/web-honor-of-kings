import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
import {nativeOrdinaryEquipmentPropertyPrepared} from '../src/native-ordinary-equipment-stat.ts';
import {BROWSER_PHYSICAL_LIFESTEAL_PROFILE as profile} from '../src/browser-physical-lifesteal-profile.ts';
import {compileSimulation} from '../scripts/simulation.mjs';
const {nativePhysicalLifestealPrepared,nativePhysicalLifestealHPPrepared}=await compileSimulation("export{nativePhysicalLifestealPrepared,nativePhysicalLifestealHPPrepared}from'./native-physical-lifesteal';");
const read=p=>readFileSync(new URL('../'+p,import.meta.url));
const proof=JSON.parse(read('public/reference/native-combat/physical-lifesteal.json'));
const stats=JSON.parse(read('public/reference/native-combat/physical-lifesteal-stats.json'));
const hash=b=>createHash('sha256').update(b).digest('hex');
test('ordinary physical lifesteal matches whole original consumer and selected healing service executions',()=>{
  for(const f of proof.consumerFixtures){
    if(f.input.value25!==0)continue; // Separate nonlinear rating; browser prepares zero.
    assert.equal(nativePhysicalLifestealPrepared(f.input,true),f.requests[0]?.amount??0,JSON.stringify(f.input));
    if(f.requests.length)assert.equal(f.requests[0].type,5);
  }
  assert.equal(nativePhysicalLifestealPrepared({...proof.consumerFixtures[0].input,stageDamage:333,rate9:1234,coefficient118:3000},true),12,'truncate before the packet coefficient');
});
test('positive physical lifesteal preserves controller gates, signed HP addition and native clamp',()=>{
  for(const f of proof.hpFixtures)if(f.input.amount>=0)assert.equal(nativePhysicalLifestealHPPrepared(f.input,true),f.storedHP,JSON.stringify(f.input));
  assert.throws(()=>nativePhysicalLifestealHPPrepared({currentHP:1.5,maximumHP:100,amount:1,state:4,positiveInhibit32c:0},true));
});
test('lifesteal getter cap, item rows and packet coefficients retain their authoritative source bindings',()=>{
  for(const f of stats.fixtures)assert.equal(nativeOrdinaryEquipmentPropertyPrepared(f.input,true),f.result);
  for(const d of stats.dependencies)assert.equal(hash(read(d.path)),d.sha256);
  assert.equal(hash(read('public'+profile.proofUrl)),profile.proofSha256);
  assert.equal(profile.upperRaw,10000);
  assert.equal(stats.equipment.items.length,5);
  assert.equal(Object.keys(profile.coefficients).length,17);
  for(const [id,c] of Object.entries(profile.coefficients)){
    assert.equal(c.hurt118,['169030','169050'].includes(id)?3000:10000);
    assert.deepEqual([c.hurt11C,c.hurt120,c.hurt124],[0,0,0]);
  }
});
