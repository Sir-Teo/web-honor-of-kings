import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
import {nativeRecoverySelectionForPvp16Prepared,NATIVE_RECOVERY_SELECTION_PROFILE as profile} from '../src/native-recovery-selection.ts';
const bytes=readFileSync(new URL('../public/reference/native-combat/recovery-selection.json',import.meta.url)),proof=JSON.parse(bytes);
const admission={actualListedPvp16MapAndUnchangedExtraFields:true,noSlotOverrideOrRemap:true};
test('all exact PVP16 family rows select map extra-slot Recovery90003 and retain raw row evidence',()=>{
 assert.equal(createHash('sha256').update(bytes).digest('hex'),profile.proofSha256);
 assert.equal(proof.matchingPvp16Maps.length,27);
 for(const r of proof.matchingPvp16Maps){
  const raw=Buffer.from(r.rawBytesHex,'hex');assert.equal(createHash('sha256').update(raw).digest('hex'),r.rowSha256);
  assert.equal(raw.readUInt32LE(0),r.mapId);assert.equal(raw.readUInt8(688+5),5);assert.equal(raw.readInt32LE(688+144),90003);
  const selected=nativeRecoverySelectionForPvp16Prepared(r.mapId,admission);assert.equal(selected.skillId,90003);assert.equal(selected.logicSlot,5);assert.equal(selected.configuredCooldownMs,60000);assert.equal(selected.selfCombineId,90019);
 }
 assert.equal(nativeRecoverySelectionForPvp16Prepared(20011,admission).skillId,90003);
});
test('different source map control and unresolved slot providers cannot silently select the PVP16 profile',()=>{
 assert.equal(proof.distinctMapControl.mapId,20002);assert.equal(proof.distinctMapControl.values.iExtraSkillId,90000);
 assert.equal(proof.heroDefault.configuredCooldownMs,30000);
 assert.throws(()=>nativeRecoverySelectionForPvp16Prepared(20002,admission));
 assert.throws(()=>nativeRecoverySelectionForPvp16Prepared(20011,{...admission,noSlotOverrideOrRemap:false}));
 assert.throws(()=>nativeRecoverySelectionForPvp16Prepared(20011,{...admission,actualListedPvp16MapAndUnchangedExtraFields:false}));
});
