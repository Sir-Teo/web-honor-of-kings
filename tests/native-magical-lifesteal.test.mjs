import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
import {compileSimulation} from '../scripts/simulation.mjs';
import {nativeOrdinaryEquipmentPropertyPrepared} from '../src/native-ordinary-equipment-stat.ts';
import {BROWSER_MAGICAL_LIFESTEAL_PROFILE as profile} from '../src/browser-magical-lifesteal-profile.ts';
const {nativeOrdinaryLifestealPrepared,nativeLifestealHPPrepared}=await compileSimulation("export{nativeOrdinaryLifestealPrepared,nativeLifestealHPPrepared}from'./native-lifesteal';");
const read=p=>readFileSync(new URL('../'+p,import.meta.url)),hash=b=>createHash('sha256').update(b).digest('hex');
const proof=JSON.parse(read('public/reference/native-combat/magical-lifesteal.json'));
const stats=JSON.parse(read('public/reference/native-combat/magical-lifesteal-stats.json'));
test('magical prepared arithmetic matches whole original consumer fixtures including wrong physical slot controls',()=>{
  let checked=0;
  for(const f of proof.consumerFixtures){
    if(f.input.value26!==0)continue;
    assert.equal(nativeOrdinaryLifestealPrepared({...f.input,rateRaw:f.input.rate10},true),f.requests[0]?.amount??0,JSON.stringify(f.input));checked++;
  }
  assert.ok(checked>=20);
  for(const f of proof.hpFixtures)assert.equal(nativeLifestealHPPrepared(f.input,true),f.storedHP);
});
test('magical Property10, source items and packet-specific coefficients retain exact bindings',()=>{
  for(const f of stats.fixtures)assert.equal(nativeOrdinaryEquipmentPropertyPrepared(f.input,true),f.result);
  for(const d of stats.dependencies)assert.equal(hash(read(d.path)),d.sha256);
  assert.equal(hash(read('public'+profile.proofUrl)),profile.proofSha256);
  assert.equal(profile.upperRaw,10000);assert.equal(stats.equipment.items.length,6);
  assert.equal(Object.keys(profile.coefficients).length,13);
  for(const [id,c] of Object.entries(profile.coefficients)){
    const half=['142200','142300','142900','169200','169210'].includes(id);
    assert.deepEqual([c.hurt118,c.hurt11C,c.hurt120,c.hurt124],half?[5000,5000,0,0]:[10000,0,0,0]);
  }
});
test('Arthur spin and Hou Yi ultimate have no ordinary physical-rate contribution',()=>{
  for(const id of ['166200','169300'])assert.deepEqual(profile.physicalSkillCoefficients[id],{hurt118:0,hurt11C:0,hurt120:5000,hurt124:5000});
});
