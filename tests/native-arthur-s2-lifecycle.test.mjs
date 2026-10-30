import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
import {build} from 'esbuild';
const b=await build({stdin:{contents:"export * from './src/native-arthur-s2-lifecycle';export * from './src/native-arthur-s2-lifecycle-profile';",resolveDir:process.cwd()},bundle:true,write:false,format:'esm',platform:'node'});
const m=await import('data:text/javascript;base64,'+Buffer.from(b.outputFiles[0].text).toString('base64'));
const sha=b=>createHash('sha256').update(b).digest('hex');
const p=JSON.parse(readFileSync('public'+m.NATIVE_ARTHUR_S2_LIFECYCLE_SOURCE.url));
const good={ordinary16600SourceContextAdmitted:true,unchangedRootAndChildProgramsAdmitted:true,registeredMecanimWrapperRouteAdmitted:true};
test('Arthur16620 source graph/defaults and nonlegacy clip remain authenticated and separate from damage math',()=>{
 assert.equal(sha(readFileSync('public'+m.NATIVE_ARTHUR_S2_LIFECYCLE_SOURCE.url)),m.NATIVE_ARTHUR_S2_LIFECYCLE_SOURCE.sha256);assert.equal(sha(readFileSync(p.helper.path)),p.helper.sha256);
 for(const d of Object.values(p.dependencies))assert.equal(sha(readFileSync('public'+d.url)),d.sha256);
 assert.equal(sha(readFileSync('public'+p.retainedClip.url)),p.retainedClip.sha256);assert.equal(p.retainedClip.legacy,false);assert.equal(p.retainedClip.selfClip,false);
 assert.deepEqual(p.programs.map(x=>x.declaredDurationMs),[30,1000,5000]);assert.equal(p.emulation.calleeStubs,0);
 assert.ok(Object.values(p.defaultStoreFixture.selectedDefaults).every(x=>x===false));assert.equal(p.defaultStoreFixture.forceToValidPosDefault,true);
});
test('control contributions preserve distinct200ms abort-delay,950ms loop request and5000ms independent effect',()=>{
 const r=m.nativeArthurS2Lifecycle(good);assert.equal(r.childControlEvent.durationMs,200);assert.equal(r.heroAnimationEvent.durationMs,950);assert.equal(r.independentSelfEffectDeclaredMs,5000);
 assert.equal(r.childControlEvent.forbidMove,false);assert.equal(r.childControlEvent.abortMove,false);assert.equal(r.childControlEvent.forbidSkill,false);assert.equal(r.childControlEvent.forbidFilterSkill0,false);assert.equal(r.childControlEvent.forbidContinueCommonAttack,false);
 assert.equal(r.childControlEvent.forbidSkillAbort,true);assert.equal(r.childControlEvent.delaySkillAbort,true);
 assert.equal(r.effectiveCanMoveAdmitted,false);assert.equal(r.effectiveCanBasicAttackAdmitted,false);assert.equal(r.effectiveCanCastOtherSkillAdmitted,false);assert.equal(r.interruptionAndReturnToIdleAdmitted,false);
 assert.equal(r.heroAnimationEvent.loop,true);assert.equal(r.heroAnimationEvent.playNextAnim,true);assert.equal(r.heroAnimationEvent.requestedLayer,1);assert.equal(r.heroAnimationEvent.crossFadeSeconds,Math.fround(.1));
});
test('conditional Mecanim speed agrees with complete native method/getters and refuses unadmitted route/source',()=>{
 const r=m.nativeArthurS2Lifecycle(good);assert.equal(r.heroAnimationEvent.conditionalMecanimRequestSpeed,1);
 for(const f of p.fixtures){assert.equal(f.legacyArgument,false);assert.equal(f.loop,true);assert.equal(f.applyActionSpeed,false);assert.equal(f.nativeCalculatedSpeed,1);assert.equal(r.heroAnimationEvent.conditionalMecanimRequestSpeed,f.nativeCalculatedSpeed);}
 assert.equal(m.nativeArthurS2Lifecycle({...good,registeredMecanimWrapperRouteAdmitted:false}).heroAnimationEvent.conditionalMecanimRequestSpeed,null);
 assert.throws(()=>m.nativeArthurS2Lifecycle({...good,ordinary16600SourceContextAdmitted:false}));assert.throws(()=>m.nativeArthurS2Lifecycle({...good,unchangedRootAndChildProgramsAdmitted:false}));
 assert.equal(p.admission.currentArthurMecanimSubtype,false);assert.equal(p.admission.interruptionRecoveryAndAnimatorClock,false);
});

test('Mecanim virtual metadata and ordinary forbid abort writes are explicit source contracts',()=>{
 assert.deepEqual(p.managedVirtualBindings.map(x=>[x.methodIndex,x.slot,x.classVtableOffset]),[[176552,71,'0x5a8'],[176566,76,'0x5f8'],[176636,76,'0x5f8'],[176571,65535,null]]);
 for(const f of p.statusConsumer.leafFixtures){assert.equal(f.outputBytes11Through1fHex,((f.argumentW1&1)?'01':'00').repeat(15));assert.equal(f.outputByte20,0);assert.equal(f.allOtherBytesUnchanged,true);}
 for(const k of ['abortFilterCurrentSkill','abortFilterOnlyCurrentSkill','bNoDelaySkillAbortWhenLeave','bUseChargeConditionAbortMask'])assert.equal(p.defaultStoreFixture.selectedDefaults[k],false);
 assert.equal(p.statusConsumer.pointerFixups['0x4a49e80'],'0x22c3024');
 assert.equal(p.admission.effectiveMovementOrBasicAttackOrOtherCastGates,false);
});
