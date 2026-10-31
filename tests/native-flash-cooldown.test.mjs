import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {isAbsolute} from 'node:path';
import {createHash} from 'node:crypto';
import {optionalReferenceInputAvailable} from './helpers/optional-reference-input.mjs';
const sha=b=>createHash('sha256').update(b).digest('hex');
const proof=JSON.parse(readFileSync('public/reference/native-combat/flash-cooldown.json'));
const source=JSON.parse(readFileSync('public/reference/native-combat/flash-source.json'));
const hud=JSON.parse(readFileSync('public/reference/native-hud-layout/utility-bindings.json'));
test('Flash cooldown portable receipts remain current',()=>{
 for(const r of [proof.generator,proof.nativeSource,...proof.dependencies,...proof.fixtureGenerators]){
  if(!isAbsolute(r.path)||optionalReferenceInputAvailable(r.path))assert.equal(sha(readFileSync(r.path)),r.sha256,r.path);
 }
 for(const c of proof.code){const b=Buffer.from(c.bytesHex,'hex');assert.equal(b.length,c.length);assert.equal(sha(b),c.sha256);}
 const b=Buffer.from(proof.sourceRow.bytesHex,'hex');assert.equal(b.length,1088);assert.equal(sha(b),proof.sourceRow.sha256);
 assert.equal(b.readInt32LE(0),80115);assert.equal(b.readInt32LE(192),120000);
 assert.equal(source.roots[0].configuredCooldownMs,120000);
 assert.equal(proof.sourceRow.configuredCooldownMs,120000);
});
test('Flash default CD request selects the explicit context slot and honors handle generations',()=>{
 assert.equal(proof.requestFixtures.length,16);
 assert.deepEqual([...new Set(proof.requestFixtures.map(f=>f.input.contextSlotC8))],[5,6,7,9]);
 for(const f of proof.requestFixtures){
  const defaults=Buffer.from(f.templateDefaultsHex,'hex');assert.equal(defaults.readInt32LE(0),-1);assert.ok(defaults.subarray(4).every(v=>v===0));
  const valid=f.input.contextGenerationValid&&f.input.slotGenerationValid;
  assert.equal(f.requests.length,valid?1:0);
  if(valid)assert.deepEqual(f.requests[0],{cdPointer:'0x204000',w1:0,ratioW2:0,elapsedW3:0,overrideW4:0,specifiedCfgW5:0});
 }
 assert.match(proof.contract.slot,/does not mean slot0/);
 assert.match(proof.limits.join(' '),/do not prove selectedFlash->slot6/);
 assert.ok(hud.unknown.some(s=>s.includes('selectedFlash80115')&&s.includes('slot6')));
});
test('Flash neutral GetCD and default cached start use120000 cooldown milliseconds',()=>{
 assert.equal(proof.calculatedFixtures.length,24);
 for(const f of proof.calculatedFixtures){assert.equal(f.skillId,80115);assert.equal(f.nativeCalculatedMs,120000);assert.ok([5,6,7,9].includes(f.slotIndex));}
 assert.equal(proof.startFixtures.length,4);
 const full=proof.startFixtures.find(f=>f.input.ratio===0&&f.input.elapsed===0&&f.input.override===0);
 assert.deepEqual(full.output,{cache:120000,total:120000,remaining:120000,ready:false});
 for(const f of proof.startFixtures){
  const i=f.input;let expected=Math.max((i.ratio>0?Math.trunc(i.cache*i.ratio/10000):i.cache)-i.elapsed,0);
  if(i.override>0&&i.cache>0)expected=i.override;
  assert.equal(f.output.remaining,expected);assert.equal(f.output.total,120000);assert.equal(f.output.ready,false);
 }
 assert.match(proof.contract.reductions,/only to slot indices1\.\.4/);
 assert.match(proof.contract.reductions,/No universal Flash haste immunity/);
});
test('nonbasic Flash countdown preserves source equality and already-ready rules',()=>{
 assert.equal(proof.countdownFixtures.length,12);
 for(const f of proof.countdownFixtures){
  assert.ok([6,9].includes(f.slotIndex));const expected=f.before.ready?f.before.remainingMs:Math.max(f.before.remainingMs-f.deltaMs,0);
  assert.equal(f.after.remainingMs,expected);assert.equal(f.after.ready,f.before.ready||expected===0);
  assert.equal(f.after.totalMs,120000);assert.equal(f.after.cachedCalculatedMs,120000);
 }
 assert.match(proof.authority,/no active native slot observation/);
 assert.match(proof.limits.join(' '),/not a live observed remaining cooldown/);
});
