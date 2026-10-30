import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
import {build} from 'esbuild';
const b=await build({stdin:{contents:"export * from './src/native-basic-attack-cycle';export * from './src/native-basic-attack-cycle-profile';",resolveDir:process.cwd()},bundle:true,write:false,format:'esm',platform:'node'});
const m=await import('data:text/javascript;base64,'+Buffer.from(b.outputFiles[0].text).toString('base64'));
const sha=b=>createHash('sha256').update(b).digest('hex');
const p=JSON.parse(readFileSync('public'+m.NATIVE_BASIC_ATTACK_CYCLE_SOURCE.url));
const good={ordinaryBaseSkinAndUnchangedProgramAdmitted:true,sourceActor0AndSlot0Admitted:true,noDynamicChangeFieldOverridesOrAlternateSkillMapping:true};
const accepted={...good,selectedChangeEventAccepted:true,slotChangeUnitEnabledAndNewConfigAvailable:true};
const tick={unchangedSelectedChangeUnitAndLiveSlotAdmitted:true,noExternalOverwriteResetOrRecoveryGuards:true,paused:false};
test('all seven source step identities, hashes and registered slot/default contracts are pinned',()=>{
 assert.equal(sha(readFileSync('public'+m.NATIVE_BASIC_ATTACK_CYCLE_SOURCE.url)),m.NATIVE_BASIC_ATTACK_CYCLE_SOURCE.sha256);
 assert.equal(sha(readFileSync(p.helper.path)),p.helper.sha256);
 for(const d of Object.values(p.dependencies))assert.equal(sha(readFileSync('public'+d.url)),d.sha256);
 assert.deepEqual(p.steps.map(x=>[x.skillId,x.nextSkillId,x.effectTimeMs]),[[14200,14201,5000],[14201,14202,5000],[14202,14200,5000],[16600,16601,10000],[16601,16600,10000],[16900,16901,5000],[16901,16900,5000]]);
 assert.equal(p.defaults.slotType,0);assert.equal(p.defaults.bCurSlot,false);assert.equal(p.defaults.bKeepLeftEffectTime,false);assert.equal(p.defaults.bOtherSkillAbort,false);assert.equal(p.defaults.bUseCombo,true);
 for(const step of p.steps)for(const a of step.animations)assert.equal(sha(readFileSync('public'+a.retainedSourceClip.url)),a.retainedSourceClip.sha256);
 assert.equal(p.emulation.calleeStubs,0);assert.equal(p.admission.currentNativeBasicSlotOrSuccessfulRequest,false);
});
test('actual selected skill chooses per-step animation, control and release windows, not a modulo cast count',()=>{
 for(const sid of [14200,14201,14202,16600,16601,16900,16901]){
  const s=m.nativeBasicAttackCycleStep(sid,{...good,houYiCondition0:false});
  assert.equal(s.changeEventStartMs,0);assert.equal(s.animation.clipName,'Atk'+(sid%100+1));
  assert.equal(s.forbidEvent.durationMs,s.heroId===166?500:350);assert.equal(s.forbidEvent.properties.forbidMove,true);
  assert.equal(s.animation.applyActionSpeed,true);assert.equal(s.effectiveCanMoveOrCastAdmitted,false);
  assert.ok(s.releaseOrHitWindows.every(x=>x.startMs===200));
 }
 const h=m.nativeBasicAttackCycleStep(16901,{...good,houYiCondition0:true});assert.equal(h.animation.crossFadeSeconds,0);assert.equal(h.animation.playNextAnim,true);assert.equal(h.animation.breakSameLayerAnims,true);
 assert.equal(m.nativeBasicAttackCycleStep(14202,good).animation.durationMs,1233);
 assert.throws(()=>m.nativeBasicAttackCycleStep(16900,good));assert.throws(()=>m.nativeBasicAttackCycleStep(16603,good));
});
test('accepted replacement refreshes at entry; source clock preserves equality then requests recovery on negative',()=>{
 const a=m.nativeBasicAttackAcceptReplacement(14200,accepted);assert.equal(a.selectedSkillId,14201);assert.equal(a.remainingMs,5000);
 const eq=m.nativeBasicAttackAdvanceReplacement(a,5000,tick);assert.equal(eq.active,true);assert.equal(eq.recoveryRequested,false);assert.equal(eq.remainingMs,0);
 const expired=m.nativeBasicAttackAdvanceReplacement(eq,1,tick);assert.equal(expired.selectedSkillId,14200);assert.equal(expired.active,false);assert.equal(expired.recoveryRequested,true);
 const next=m.nativeBasicAttackAcceptReplacement(14201,accepted);assert.equal(next.selectedSkillId,14202);assert.equal(next.remainingMs,5000);
 for(const f of p.fixtures){const r=m.nativeBasicAttackAdvanceReplacement({...a,remainingMs:f.remainingMs,active:f.active},f.deltaMs,{...tick,paused:f.paused});assert.equal(r.remainingMs,f.nativeRemainingMs);assert.equal(r.recoveryRequested,f.nativeExpiryDispatchReached);}
});
test('source acceptance, slot/config, context and no-external-reset qualifications cannot be silently bypassed',()=>{
 assert.throws(()=>m.nativeBasicAttackAcceptReplacement(14200,{...accepted,selectedChangeEventAccepted:false}));
 assert.throws(()=>m.nativeBasicAttackAcceptReplacement(14200,{...accepted,slotChangeUnitEnabledAndNewConfigAvailable:false}));
 assert.throws(()=>m.nativeBasicAttackCycleStep(14200,{...good,sourceActor0AndSlot0Admitted:false}));
 const s=m.nativeBasicAttackAcceptReplacement(16600,accepted);
 assert.throws(()=>m.nativeBasicAttackAdvanceReplacement(s,66,{...tick,noExternalOverwriteResetOrRecoveryGuards:false}));
 assert.throws(()=>m.nativeBasicAttackAdvanceReplacement(s,1.5,tick));
 assert.equal(p.admission.deathResetAndExternalReplacement,false);assert.equal(p.admission.wholeAttackCadenceOrHit,false);
});
