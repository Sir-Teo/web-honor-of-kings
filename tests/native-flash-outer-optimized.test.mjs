import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
import {build} from 'esbuild';
const p=JSON.parse(readFileSync('public/reference/native-combat/flash-outer-optimized.json'));
const sha=b=>createHash('sha256').update(b).digest('hex');
const bundle=await build({stdin:{contents:"export * from './src/native-flash-outer-optimized';",resolveDir:process.cwd()},bundle:true,write:false,format:'esm',platform:'node'});
const api=await import('data:text/javascript;base64,'+Buffer.from(bundle.outputFiles[0].text).toString('base64'));
const geometry={actualFiveMapRegistryResolved:true,key5And6InstalledConversionCopyResolved:true,key13And14ExcludedBySecondaryMask0:true,entityMasks129_0_0Resolved:true,frame0InitializedPoints:true,primaryFrozenGeometryResolved:true,noInterveningRegistryOrTransformMutation:true,currentPrimaryHeightReceiverWorldY0Resolved:true};
const admission={originalOptimizedWrapperAndLiteralTrueOptimization:true,originalRadiusZeroAndInitialized4000Ratio2000Cap:true,actualPhysicalB0B4AndCurrentTransformResolved:true,sameInitializedFrame0AndNonmutatingCallbacks:true,frozenTrigAndEmptyExcludedFrames:true};
test('whole Flash outer source receipts preserve independent height and fallback bindings',()=>{
 for(const r of [p.generator,p.helper,...p.dependencies])assert.equal(sha(readFileSync(r.path)),r.sha256,r.path);
 for(const c of p.code){const b=Buffer.from(c.bytesHex,'hex');assert.equal(b.length,c.length);assert.equal(sha(b),c.sha256);assert.equal(c.instructions.length,c.length/4);}
 assert.equal(p.pointerFixups['0x4a54c68'],'0x2385b30');assert.equal(p.pointerFixups['0x4a54bc8'],'0x2383444');
 assert.equal(p.pointerFixups['0x4b2c698'],'0x35b3e24');assert.equal(p.pointerFixups['0x4a54cc0'],'0x2388848');
 for(const key of ['groundOutputStubs','searchOutputStubs','pointPredicateStubs','fallbackOutputStubs','targetInvocations'])assert.equal(p.emulation[key],0);
});
test('real five-map ground callback preserves false metadata and overwrites height seed with pointY',()=>{
 for(const f of p.emulation.groundFixtures){
  const r=api.nativeFlashOuterGroundOutputPrepared({point:f.point,metadataSeed:f.metadataSeed},geometry);
  assert.equal(r.status,'resolved');assert.equal(r.callbackAccepted,f.accepted);assert.equal(r.height,f.height);assert.equal(r.metadata,f.metadata);
  if(!f.accepted){assert.equal(f.height,f.point[1]);assert.equal(f.metadata,27);}
  else{assert.equal(f.height,0);assert.equal(f.metadata,0);}
 }
 assert.equal(p.emulation.groundFixtures.filter(f=>!f.accepted).length,2);
});
test('complete native wrapper outputs match direct, searched and fallback routes without aB0/B4 maximum shortcut',()=>{
 assert.equal(p.emulation.fixtures.length,5);
 for(const f of p.emulation.fixtures){
  let fallbackCalls=0;
  const r=api.nativeFlashOuterOptimizedPrepared(f,args=>{
   fallbackCalls++;assert.deepEqual(args,{current:f.current,displacement:f.displacement});
   // This selected original fallback result is explicit. No generic identity provider.
   assert.ok(f.branches.includes('0x2383444'));
   return{status:'resolved',positionRaw:f.positionRaw,metadata:f.metadata,ownerE0:f.ownerE0After};
  },geometry,admission);
  assert.equal(r.status,'resolved');assert.deepEqual(r.positionRaw,f.positionRaw);assert.equal(r.metadata,f.metadata);assert.equal(r.ownerE0,f.ownerE0After);assert.equal(r.actorPositionCommitted,false);
  if(f.branches.includes('0x2383444')){
   assert.equal(r.route,'fallback');assert.equal(fallbackCalls,1);assert.equal(r.groundCallbackInvoked,false);assert.equal(f.ownerE0After,1);
   const wrapper=f.events.find(e=>e.kind==='fallback-wrapper-entry'),navigator=f.events.find(e=>e.kind==='fallback-navigator-entry');
   assert.deepEqual(wrapper.argumentX1,f.displacement);assert.equal(wrapper.argumentX2Pointer,'0x4d6c3f0');
   assert.deepEqual(navigator.argumentX2,f.displacement);assert.equal(navigator.argumentX3Pointer,'0x4d6c3f0');
  }else{
   assert.equal(fallbackCalls,0);assert.equal(r.route,f.branches.includes('0x238096c')?'search':'accepted');assert.equal(r.groundCallbackInvoked,true);
   assert.equal(f.ownerE0After,199);assert.equal(f.positionRaw[1],f.physicalB4);
   assert.equal(f.events[0].heightSeed,f.physicalB0);assert.equal(f.events[1].height,0);
  }
 }
 assert.deepEqual(p.emulation.fixtures.map(f=>f.positionRaw[1]),[30,-30,30,30,37]);
});
test('unresolved original fallback or missing physical/geometry admissions stays unsupported',()=>{
 const f=p.emulation.fixtures.at(-1);
 const r=api.nativeFlashOuterOptimizedPrepared(f,()=>({status:'unsupported',reason:'no-actual-original-displacement-nav-output'}),geometry,admission);
 assert.equal(r.status,'unsupported');assert.equal(r.reason,'no-actual-original-displacement-nav-output');
 for(const key of Object.keys(admission))assert.throws(()=>api.nativeFlashOuterOptimizedPrepared(f,()=>{throw Error('must not query');},geometry,{...admission,[key]:false}),RangeError);
 assert.throws(()=>api.nativeFlashOuterGroundOutputPrepared({point:[0,0,0],metadataSeed:0},{...geometry,currentPrimaryHeightReceiverWorldY0Resolved:false}),RangeError);
});
