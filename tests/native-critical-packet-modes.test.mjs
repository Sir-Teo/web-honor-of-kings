import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
import {BROWSER_CRITICAL_PACKET_MODES,BROWSER_CRITICAL_PACKET_PROFILE} from '../src/browser-critical-packet-profile.ts';
import {compileSimulation} from '../scripts/simulation.mjs';
const {nativeOrdinaryCriticalRollPrepared}=await compileSimulation("export{nativeOrdinaryCriticalRollPrepared}from'./native-critical-hit';");
const read=path=>readFileSync(new URL('../'+path,import.meta.url)),sha=bytes=>createHash('sha256').update(bytes).digest('hex');
const bytes=read('public/reference/native-combat/critical-packet-modes.json'),proof=JSON.parse(bytes);

test('selected basic and enhanced physical packets use source mode1 while separate skill/magical packets use mode0',()=>{
  assert.equal(sha(bytes),BROWSER_CRITICAL_PACKET_PROFILE.proofSha256);
  const mode1=[142000,166000,166100,169000,169010,169012,169020,169030,169040,169042,169050];
  const mode0=[166101,169011,169021,169031,169041,142100];
  for(const id of mode1)assert.equal(BROWSER_CRITICAL_PACKET_MODES[id],1);
  for(const id of mode0)assert.equal(BROWSER_CRITICAL_PACKET_MODES[id],0);
  assert.equal(BROWSER_CRITICAL_PACKET_MODES[999999],undefined);
  assert.equal(proof.source.rows.length,17);
  for(const row of proof.source.rows)assert.equal(BROWSER_CRITICAL_PACKET_MODES[row.combineId],row.criticalModeByte16);
});

test('whole original critical-effect fixtures select Property38 or Property6+45 before the neutral probability',()=>{
  let checked=0;
  for(const fixture of proof.fixtures){
    const p=fixture.input;if(p.sourceValue23!==0||p.targetValue24!==0)continue;
    let critical=nativeOrdinaryCriticalRollPrepared({rateRaw:p.mode===1?p.normalRate6Plus45:p.skillRate38,
      resistanceRaw:p.targetFlat11,randomReturnedU16:p.randomReturnedU16},true);
    if(p.mode===1&&p.forcedCritical!==null)critical=p.forcedCritical;
    assert.equal(critical?Math.max(0,p.additionalFactor):0,fixture.additionalFactorReturned);
    assert.equal(fixture.externalCalls.filter(slot=>slot==='0x4bfc430').length,1);
    checked++;
  }
  assert.equal(checked,13);assert.equal(proof.metadataEnum.value,38);
});

test('packet-mode source code and existing proof dependencies retain exact byte receipts',()=>{
  for(const c of proof.code)assert.equal(sha(Buffer.from(c.bytesHex,'hex')),c.sha256);
  for(const d of proof.dependencies)assert.equal(sha(read('public'+d.url)),d.sha256);
});
