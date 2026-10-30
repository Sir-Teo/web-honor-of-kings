import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
import {build} from 'esbuild';
const bundle=await build({stdin:{contents:"export * from './src/native-basic-attack-action-speed';export * from './src/native-basic-attack-action-speed-profile';",resolveDir:process.cwd()},bundle:true,write:false,format:'esm',platform:'node'});
const m=await import('data:text/javascript;base64,'+Buffer.from(bundle.outputFiles[0].text).toString('base64'));
const sha=b=>createHash('sha256').update(b).digest('hex');
const p=JSON.parse(readFileSync('public'+m.NATIVE_BASIC_ACTION_SPEED_SOURCE.url));
const good={skillId:14200,ordinaryConfigAndZeroContextC8:true,slotDurationOverrideMs:0,actionDurationMs:1166,effectiveProperty18:500,effectiveProperty27:0,decodedPropertyB4:1,configCoefficient14:0,configBase18:0,noInfluenceAnimationByte:0,auxiliary150Return:0,minimumRate:{numerator:1n,denominator:100n}};
test('source identity, immutable dependencies and all seven selected root animation fixtures authenticate',()=>{
 assert.equal(sha(readFileSync('public'+m.NATIVE_BASIC_ACTION_SPEED_SOURCE.url)),m.NATIVE_BASIC_ACTION_SPEED_SOURCE.sha256);assert.equal(sha(readFileSync(p.helper.path)),p.helper.sha256);
 for(const d of Object.values(p.dependencies))assert.equal(sha(readFileSync('public'+d.url)),d.sha256);
 assert.deepEqual(p.selectedRoots,[14200,14201,14202,16600,16601,16900,16901]);
 assert.deepEqual([...new Set(p.fixtures.managedSpeed.map(f=>f.skillId))],p.selectedRoots);assert.equal(p.emulation.calleeStubs,0);assert.equal(p.admission.initializedGlobalMinimumValue,true);assert.deepEqual(p.observedLowerBound.int64Pair,[100,1000]);
 for(const key of ['selectedCurrentExecutionContextC8','selectedSlot120Producer','selectedProperty27AndAuxiliaryReturn','actualControllerAndCallbackInstallation','wholeAttackCadence'])assert.equal(p.admission[key],false);
});
test('effective property27 normalization preserves original W32 MADD/MUL and denominator-zero branch',()=>{
 for(const f of p.fixtures.normalized27){const result=m.nativePreparedBasicActionRate({...good,effectiveProperty18:10000,effectiveProperty27:f.property27,decodedPropertyB4:f.decodedB4,configCoefficient14:f.coefficient14,configBase18:f.base18});assert.equal(result.numerator,BigInt((20000+f.result)|0));}
});
test('explicit duration override precedes stat contributions and source animation suppression leaves auxiliary rate',()=>{
 const override=m.nativePreparedBasicActionRate({...good,slotDurationOverrideMs:500,actionDurationMs:1166,effectiveProperty18:NaN});assert.deepEqual(override,{numerator:1166n,denominator:500n});
 assert.deepEqual(m.nativePreparedBasicActionRate({...good,noInfluenceAnimationByte:1,auxiliary150Return:700}),{numerator:10700n,denominator:10000n});
 assert.deepEqual(m.nativePreparedBasicActionRate({...good,noInfluenceAnimationByte:2}),{numerator:10500n,denominator:10000n});
});
test('minimum is caller-admitted and lower bound direction matches native rational comparator',()=>{
 for(const f of p.fixtures.rationalLess){const min={numerator:BigInt(f.minimumNumerator),denominator:BigInt(f.minimumDenominator)};const result=m.nativePreparedBasicActionRate({...good,slotDurationOverrideMs:f.denominator,actionDurationMs:f.numerator,minimumRate:min});assert.deepEqual(result,f.result?min:{numerator:BigInt(f.numerator),denominator:BigInt(f.denominator)});}
});
test('clock reproduces original native deltas and loses sub-millisecond remainder each update',()=>{
 for(const f of p.fixtures.clock)assert.equal(m.nativeBasicActionClockStep(f.currentMs,f.deltaMs,{numerator:BigInt(f.numerator),denominator:BigInt(f.denominator)}),f.result);
 const rate={numerator:3n,denominator:2n};assert.equal(m.nativeBasicActionClockStep(m.nativeBasicActionClockStep(0,1,rate),1,rate),2);assert.equal(m.nativeBasicActionClockStep(0,2,rate),3);
 // A 200ms authored threshold is local time, not exactly200/rate wall time.
 let t=0;for(let i=0;i<2;i++)t=m.nativeBasicActionClockStep(t,66,{numerator:14300n,denominator:10000n});assert.equal(t,188);assert.equal(m.nativeBasicActionClockStep(t,66,{numerator:14300n,denominator:10000n}),282);
});
test('native packet and complete managed fixtures preserve legacy duration normalization separately from Arthur',()=>{
 for(const f of p.fixtures.animationPacket)assert.equal(m.nativeBasicAnimationRateCandidate({numerator:BigInt(f.numerator),denominator:BigInt(f.denominator)},f.playSpeed),f.result);
 for(const f of p.fixtures.managedSpeed)assert.equal(m.nativeBasicAnimationSpeed({installedOrdinaryManagedPathAdmitted:true,installedRate:{numerator:14300n,denominator:10000n},playSpeed:1,speedRatio:1,legacy:f.legacy,loop:false,clampedStartSeconds:0,clampedEndSeconds:f.clipLengthSeconds,eventDurationMs:f.eventDurationMs}),f.result);
 assert.ok(p.fixtures.managedSpeed.filter(f=>f.skillId===16600||f.skillId===16601).every(f=>!f.legacy&&f.result===Math.fround(1.43)));
});
test('unadmitted contexts, unsupported roots, zero/negative speed and malformed native values fail closed',()=>{
 for(const change of [{skillId:14210},{ordinaryConfigAndZeroContextC8:false},{slotDurationOverrideMs:1.5},{effectiveProperty18:-10000},{effectiveProperty18:-10001},{effectiveProperty18:1.2},{minimumRate:{numerator:0n,denominator:1n}}])assert.throws(()=>m.nativePreparedBasicActionRate({...good,...change}));
 assert.throws(()=>m.nativeBasicAnimationSpeed({installedOrdinaryManagedPathAdmitted:false}));assert.throws(()=>m.nativeBasicActionClockStep(0,66.1,{numerator:1n,denominator:1n}));
});
test('basic request flags and clamped windows reuse exact cycle/default ledgers without duplicate profile',()=>{
 const cycle=JSON.parse(readFileSync('public/reference/native-combat/basic-attack-cycle.json'));
 const defaults=JSON.parse(readFileSync('public/reference/native-combat/angela-s1-animation.json')).defaults;
 assert.deepEqual(Object.fromEntries(['layer','startTime','endTime','speedType','playSpeed','speedRatio','bLoop','applyActionSpeed','setNormalizeTime'].map(k=>[k,defaults[k]])),{layer:1,startTime:0,endTime:99999,speedType:0,playSpeed:1,speedRatio:1,bLoop:false,applyActionSpeed:true,setNormalizeTime:false});
 let count=0;
 for(const step of cycle.steps){
  const program=cycle.programs.find(program=>program.key===step.programKey);
  for(const animation of step.animations){
   const track=program.tracks.find(track=>track.index===animation.track),props=track.events[0].properties;
   assert.ok(props.every(p=>['targetId','clipName','crossFadeTime','playNextAnim','breakSameLayerAnims'].includes(p.name)));
   const c=animation.retainedSourceClip,clip=JSON.parse(readFileSync('public'+c.url));assert.equal(sha(readFileSync('public'+c.url)),c.sha256);assert.equal(clip.start,0);assert.equal(clip.stop,c.stop);assert.equal(clip.legacy,c.legacy);
   assert.equal(animation.startMs,0);assert.ok(c.stop<defaults.endTime);assert.equal(animation.loop,false);assert.equal(animation.applyActionSpeed,true);count++;
  }
 }
 assert.equal(count,9);
});
