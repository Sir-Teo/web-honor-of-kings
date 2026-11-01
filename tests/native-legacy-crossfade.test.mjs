import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
import {build} from 'esbuild';
import {assertSourceBinding} from './helpers/source-history.mjs';
const b=await build({stdin:{contents:"export * from './src/native-legacy-crossfade';export * from './src/native-legacy-crossfade-profile';export {nativeLegacyPoseProfile} from './src/native-legacy-pose-profile';",resolveDir:process.cwd()},bundle:true,write:false,format:'esm',platform:'node'});
const m=await import('data:text/javascript;base64,'+Buffer.from(b.outputFiles[0].text).toString('base64'));
const p=JSON.parse(readFileSync('public'+m.NATIVE_LEGACY_CROSSFADE_SOURCE.url));
const sha=b=>createHash('sha256').update(b).digest('hex');
test('two-state blend source and exact authenticated clip/dependency extents are pinned',async()=>{
 assert.equal(sha(readFileSync('public'+m.NATIVE_LEGACY_CROSSFADE_SOURCE.url)),m.NATIVE_LEGACY_CROSSFADE_SOURCE.sha256);
 assert.equal(sha(readFileSync(p.helper.path)),p.helper.sha256);
 for(const d of p.helperImports)await assertSourceBinding(d);
 for(const d of Object.values(p.dependencies))assert.equal(sha(readFileSync('public'+d.url)),d.sha256);
 assert.equal(p.idleOnlyBindings.length,10);assert.equal(p.idleOnlyBindings.filter(x=>x.sourceNodePresent).length,7);
 assert.equal(p.emulation.calleeStubs,0);assert.equal(p.admission.AGELeaveOrIdleRecovery,false);
});
test('fused Float32 arithmetic agrees with actual native FMADD including cancellation/subnormal/tie cases',()=>{
 for(const f of p.fmaFixtures)assert.equal(m.fusedNativeAnimationFloat32(f.a,f.b,f.c),f.nativeFma);
 const f=p.fmaFixtures[0];assert.notEqual(Math.fround(Math.fround(f.a*f.b)+f.c),f.nativeFma);
 assert.throws(()=>m.fusedNativeAnimationFloat32(Infinity,1,0));
});
test('weight progression matches complete ordinary native update, strict equality and disable boundary',()=>{
 for(const f of p.weightFixtures){
  const r=m.stepNativeLegacyFadeWeight(f.before,f.previousSampleClock,f.currentSampleClock);
  assert.equal(r.weight,f.nativeWeight,`${f.label}/${f.index}`);assert.equal(r.enabled,f.nativeEnabled);assert.equal(r.fading,f.nativeFading);
  if(r.resetClipClock)assert.equal(f.nativeUnwrappedClock,0);
 }
 const exact=p.weightFixtures.find(x=>x.label==='IdleExact'&&x.index===0);assert.equal(exact.nativeWeight,0);assert.equal(exact.nativeEnabled,true);assert.equal(exact.nativeFading,true);
 const next=p.weightFixtures.find(x=>x.label==='IdleExact'&&x.index===1);assert.equal(next.nativeEnabled,false);
 assert.throws(()=>m.stepNativeLegacyFadeWeight(exact.before,2,1));
});
test('per-binding native vector/FMLA/quaternion hemisphere normalization fixtures agree',()=>{
 for(const f of p.blendFixtures)assert.deepEqual(m.blendNativeLegacyLocalChannel(f.attribute,f.contributions),f.nativeOutput,`native accumulation${f.index}`);
 assert.equal(m.blendNativeLegacyLocalChannel('position',[{enabled:true,weight:Math.fround(.0001),values:[1,2,3]}]),null);
});
const profile=m.nativeLegacyPoseProfile.heroes.angela;
const load=name=>{const e=profile.clips.find(x=>x.name===name);return{entry:e,clip:JSON.parse(readFileSync('public/assets/native/heroes/source-animations/'+e.sourceCurveFile))};};
const idle=load('Idle'),spell=load('Spell1');
const target={rootTransform:profile.rootTransform,nodes:Object.entries(profile.nodes).map(([path,source])=>({path,source}))};
function admission(idleWeight,spellWeight){
 const states=profile.clips.map(x=>({enabled:x.name==='Idle',weight:x.name==='Idle'?idleWeight:0,layer:0,blendMode:0,mixingTransformCount:0,clip:x.source}));
 states.push({enabled:true,weight:spellWeight,layer:0,blendMode:0,mixingTransformCount:0,clip:spell.clip.source});
 return {states,completeStateList:true,alreadyWrappedAbsoluteClipTimes:true,conditionalSameLayerControllerPathAdmitted:true,verifiedIdleCurveSha256:idle.entry.sourceCurveSha256,verifiedSpell1CurveSha256:spell.entry.sourceCurveSha256};
}
test('real Angela source channels preserve seven Idle-only local values after contributor deselection',()=>{
 for(const [iw,sw]of [[1,0],[.5,.5],[.00010001,.9999]]){
  const r=m.sampleNativeAngelaIdleSpell1Crossfade(idle.clip,spell.clip,.25,.5,target,admission(iw,sw));assert.equal(r.poses.length,114);assert.equal(r.preserved.length,0);assert.equal(r.skipped.length,3);
 }
 for(const iw of [0,Math.fround(.0001)]){
  const r=m.sampleNativeAngelaIdleSpell1Crossfade(idle.clip,spell.clip,.25,.5,target,admission(iw,1));assert.equal(r.poses.length,107);assert.equal(r.preserved.length,7);assert.equal(r.skipped.length,3);
  assert.ok(r.preserved.some(x=>x.path==='Bip001/Bip001 Pelvis'&&x.attribute==='position'));
 }
});
test('source sampler rejects missing current-state/identity/mixing/clip/time admission',()=>{
 const good=admission(.5,.5);
 for(const bad of [{...good,completeStateList:false},{...good,conditionalSameLayerControllerPathAdmitted:false},{...good,verifiedIdleCurveSha256:'0'.repeat(64)},{...good,states:good.states.map(x=>({...x,mixingTransformCount:x.enabled?1:0}))},{...good,states:good.states.map(x=>({...x,weight:x.enabled?NaN:0}))}])assert.throws(()=>m.sampleNativeAngelaIdleSpell1Crossfade(idle.clip,spell.clip,.25,.5,target,bad));
 assert.throws(()=>m.sampleNativeAngelaIdleSpell1Crossfade(idle.clip,spell.clip,.25,100,target,good));
});
