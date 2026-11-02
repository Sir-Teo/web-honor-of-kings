import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
import {compileSimulation} from '../scripts/simulation.mjs';
const {nativeOrdinaryCriticalRollPrepared}=await compileSimulation("export{nativeOrdinaryCriticalRollPrepared}from'./native-critical-hit';");
const read=path=>readFileSync(new URL('../'+path,import.meta.url)),sha=bytes=>createHash('sha256').update(bytes).digest('hex');
const proof=JSON.parse(read('public/reference/native-combat/critical-target-immunity.json'));
test('actual Organ immunity insertion blocks critical before RNG; neutral receiver and explicit exemption remain distinct',()=>{
  assert.equal(proof.fixtures.length,6);
  for(const f of proof.fixtures){
    const p=f.input,immune=f.finalType11Count>0&&!p.syntheticPacketExemption;
    const roll=!immune&&nativeOrdinaryCriticalRollPrepared({rateRaw:p.sourceFlatRate,resistanceRaw:0,randomReturnedU16:p.randomReturnedU16},true);
    assert.equal(f.additionalFactorReturned,roll?Math.max(0,p.additionalFactor):0);
    assert.equal(f.randomCalls,immune?0:1);
    if(p.organInsertion){assert.equal(f.insertion.type,11);assert.equal(f.insertion.originalListAppendExecuted,true);assert.equal(f.insertion.count,1);}
  }
});
test('all selected unchanged source packets keep the critical-immunity exemption bit clear',()=>{
  assert.equal(proof.source.rows.length,17);
  for(const row of proof.source.rows){assert.equal(row.exceptionWord410&2048,0);assert.equal(row.criticalImmunityExceptionBit11,false);}
});
test('target immunity retains exact original code, source dispatch bindings and dependency hashes',()=>{
  assert.equal(proof.originalRelativeRelocations.length,22);
  for(const c of proof.code)assert.equal(sha(Buffer.from(c.bytesHex,'hex')),c.sha256);
  for(const d of proof.dependencies)assert.equal(sha(read('public'+d.url)),d.sha256);
});
