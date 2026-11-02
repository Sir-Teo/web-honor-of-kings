import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
import {compileSimulation} from '../scripts/simulation.mjs';
const {nativeOrdinaryCriticalRollPrepared,nativeOrdinaryCriticalDamagePrepared}=await compileSimulation("export{nativeOrdinaryCriticalRollPrepared,nativeOrdinaryCriticalDamagePrepared}from'./native-critical-hit';");
const read=path=>readFileSync(new URL('../'+path,import.meta.url));
const proof=JSON.parse(read('public/reference/native-combat/critical-hit.json'));
test('neutral critical probability agrees with original whole native probability routine at strict boundaries',()=>{
  let checked=0;
  for(const f of proof.probabilityFixtures){
    const p=f.input;
    if(p.sourceValue||p.targetValue||p.sourceM*p.sourceLevel+p.sourceN<=0||p.targetM*p.targetLevel+p.targetN<=0)continue;
    assert.equal(nativeOrdinaryCriticalRollPrepared({rateRaw:p.sourceFlat,resistanceRaw:p.targetFlat,randomReturnedU16:p.randomReturnedU16},true),f.critical);
    checked++;
  }
  assert.ok(checked>=7);
});
test('original ordinary critical effect executes admitted roll, zero result and nonnegative bonus branches',()=>{
  for(const f of proof.effectFixtures){
    const p=f.input;if(p.forcedCritical!==null)continue;
    const roll=nativeOrdinaryCriticalRollPrepared({rateRaw:p.sourceFlatRate,resistanceRaw:0,randomReturnedU16:p.randomReturnedU16},true);
    assert.equal(roll?Math.max(0,p.additionalFactor):0,f.additionalFactorReturned);
  }
});
test('critical damage stage matches original ARM low32 scale before neutral adjacent flat terms',()=>{
  for(const f of proof.factorFixtures){
    const p=f.input;if(p.payloadFlat||p.targetFlat)continue;
    assert.equal(nativeOrdinaryCriticalDamagePrepared(p.damage,p.additionalFactor,true),f.scaledAndFlatAdjusted);
  }
  assert.throws(()=>nativeOrdinaryCriticalRollPrepared({rateRaw:800,resistanceRaw:0,randomReturnedU16:65536},true));
  assert.throws(()=>nativeOrdinaryCriticalDamagePrepared(172,8500,false));
});
test('retained critical code, dependencies and ordinary basic auxiliary rows remain authenticated',()=>{
  for(const c of proof.code)assert.equal(createHash('sha256').update(Buffer.from(c.bytesHex,'hex')).digest('hex'),c.sha256);
  for(const d of proof.dependencies)assert.equal(createHash('sha256').update(read('public'+d.url)).digest('hex'),d.sha256);
  assert.deepEqual(proof.sources.auxiliary1259.selected.filter(r=>[142000,166000,169000].includes(r.combineId)).map(r=>[r.combineId,r.criticalModeByte16]),[[142000,1],[166000,1],[169000,1]]);
});
