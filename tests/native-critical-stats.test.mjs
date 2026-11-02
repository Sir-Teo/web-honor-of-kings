import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
import {compileSimulation} from '../scripts/simulation.mjs';
const {nativeOrdinaryCriticalPropertyPrepared,nativeOrdinaryEquipmentCriticalDelta}=await compileSimulation("export{nativeOrdinaryCriticalPropertyPrepared,nativeOrdinaryEquipmentCriticalDelta}from'./native-critical-hit';");
const read=path=>readFileSync(new URL('../'+path,import.meta.url));
const proof=JSON.parse(read('public/reference/native-combat/critical-stats.json'));
test('ordinary critical properties match complete original getter executions, including cap and low32 overflow',()=>{
  for(const f of proof.fixtures)assert.equal(nativeOrdinaryCriticalPropertyPrepared(f.input,true),f.result);
  assert.deepEqual(proof.sourceRows.map(r=>[r.heroId,r.rateBaseRaw,r.effectBaseRaw]),[[142,0,8500],[166,0,8500],[169,0,8500]]);
  for(const d of proof.dependencies)assert.equal(createHash('sha256').update(read(d.path)).digest('hex'),d.sha256);
});
test('ordinary equipment critical application retains per-item threshold, signed count and product overflow',()=>{
  for(const value of [800,1200,1500,2000]){
    assert.equal(nativeOrdinaryEquipmentCriticalDelta(value,1),value);
    assert.equal(nativeOrdinaryEquipmentCriticalDelta(value,-1),-value);
  }
  assert.equal(nativeOrdinaryEquipmentCriticalDelta(0,1),0);
  assert.equal(nativeOrdinaryEquipmentCriticalDelta(214749,1),0);
  assert.throws(()=>nativeOrdinaryEquipmentCriticalDelta(800,2));
  assert.throws(()=>nativeOrdinaryCriticalPropertyPrepared({baseRaw:0,extra54:1.5,upper6c:0},true));
});
