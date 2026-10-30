import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {createHash} from 'node:crypto';
import {build} from 'esbuild';
const buildResult=await build({entryPoints:['src/native-legacy-pose.ts'],bundle:true,write:false,format:'esm',platform:'node'});
const api=await import(`data:text/javascript;base64,${Buffer.from(buildResult.outputFiles[0].text).toString('base64')}`);
const proofBytes=await readFile('public/reference/native-hero-animation/legacy-pose-policy.json'),proof=JSON.parse(proofBytes);
async function fixture(hero,name){
 const profile=proof.profiles[hero],entry=profile.clips.find(c=>c.name===name);
 const sourceBytes=await readFile('public/assets/native/heroes/source-animations/'+entry.sourceCurveFile);
 assert.equal(createHash('sha256').update(sourceBytes).digest('hex'),entry.sourceCurveSha256);
 const clip=JSON.parse(sourceBytes);
 const target={rootTransform:structuredClone(profile.rootTransform),nodes:Object.entries(profile.nodes).map(([path,source])=>({path,source:structuredClone(source)}))};
 const admission={verifiedSourceCurveSha256:entry.sourceCurveSha256,completeStateList:true,states:[{enabled:true,weight:1,layer:0,blendMode:0,mixingTransformCount:0,clip:clip.source}],alreadyWrappedAbsoluteClipTime:true,sourceAbsentPathPolicy:'report-native-skips'};
 return {profile,clip,target,admission};
}
const near=(a,b,e=1e-6)=>assert.ok(Math.abs(a-b)<=e,`${a} != ${b}`);
test('ordinary normalization uses float32 pairwise squared norm and native strict threshold',()=>{
 assert.equal(createHash('sha256').update(proofBytes).digest('hex'),api.nativeLegacyPoseEvidence.sha256);
 assert.equal(proof.normalization.squaredEpsilonBits,'0x0da24260');
 assert.deepEqual(api.normalizeNativeOrdinaryQuaternion([0,0,0,0]),[0,0,0,1]);
 assert.deepEqual(api.normalizeNativeOrdinaryQuaternion([1e-16,0,0,0]),[0,0,0,1]);
 assert.deepEqual(api.normalizeNativeOrdinaryQuaternion([0,0,0,-2]),[0,0,0,-1]);
 const q=api.normalizeNativeOrdinaryQuaternion([2,-3,4,-5]);near(Math.hypot(...q),1);assert.ok(q[0]>0&&q[1]<0&&q[3]<0);
 assert.throws(()=>api.normalizeNativeOrdinaryQuaternion([1,0,0,NaN]),RangeError);
 const lines=proof.code.flatMap(c=>c.assembly);
 for(const line of['138d310: cbnz w15, #0x138d334','138d7c0: cmp w14, #2','138dbd4: fsqrt v1.4s, v0.4s','138dbe0: fcmgt v0.4s, v0.4s, v2.4s','138dbf4: str q0, [x9, #0x10]','138e90c: b.ne #0x138e8f0'])assert.ok(lines.includes(line),line);
 assert.ok(proof.runtimeCode.every(c=>c.retainedCodeEqualsRuntime));
});
test('live169 passive packet equality and single-state fields support only their captured scope',()=>{
 assert.equal(proof.tutorial.managedClassName,'Animation');assert.equal(proof.tutorial.states.length,14);
 const enabled=proof.tutorial.states.filter(s=>s.enabled);assert.equal(enabled.length,1);
 assert.deepEqual([enabled[0].name,enabled[0].weight,enabled[0].layer,enabled[0].blendMode,enabled[0].mixingTransformCount],['Idle',1,0,0,0]);
 assert.deepEqual(proof.tutorial.packetEquality.map(p=>[p.name,p.length,p.completeResidentEquality]),[['streamed',17988,true],['dense-u16',4216,true],['constants',1368,true]]);
 assert.ok(proof.tutorial.receipts.every(r=>r.method==='existing su0 procfs read; no ptrace or target invocation'));
});
test('Angela complete source-bound overrides preserve local vectors and normalize raw rotation channels',async()=>{
 const f=await fixture('angela','Spell1'),before=structuredClone(f);
 const result=api.sampleNativeLegacySingleClipPose('angela',f.clip,.05,f.target,f.admission);
 assert.equal(result.admitted,true);assert.equal(result.coverage.skippedBindings,0);assert.equal(result.coverage.appliedBindings,f.clip.bindings.length);assert.deepEqual(result.skipped,[]);
 assert.ok(result.poses.some(p=>p.attribute==='rotation'));for(const p of result.poses.filter(p=>p.attribute==='rotation'))near(Math.hypot(...p.values),1);
 assert.deepEqual(f,before);
});
test('HouYi source-absent paths are explicit and match native null-target binding coverage',async()=>{
 const f=await fixture('hou-yi','Idle'),result=api.sampleNativeLegacySingleClipPose('hou-yi',f.clip,.123,f.target,f.admission);
 assert.equal(result.admitted,true);assert.deepEqual(result.coverage,{sourceBindings:161,appliedBindings:128,skippedBindings:33,allSourceBindingsPresent:false});
 assert.deepEqual(result.skipped.map(x=>[x.bindingIndex,x.path,x.attribute]),proof.tutorial.compiledBindings.filter(b=>b.sourcePathAbsent).map(b=>[b.bindingIndex,b.path,b.attribute]));
 assert.ok(result.skipped.some(b=>b.path==='Bone041'));assert.ok(f.target.nodes.some(n=>n.path.endsWith('/Bone041')));assert.equal(result.poses.some(p=>p.path.endsWith('/Bone041')),false);
 f.admission.sourceAbsentPathPolicy='reject';assert.equal(api.sampleNativeLegacySingleClipPose('hou-yi',f.clip,.123,f.target,f.admission).admitted,false);
});
test('root, exact path, source identity and duplicate/missing target admission fail closed',async()=>{
 for(const mutate of[
  f=>f.target.rootTransform.pathId='wrong',
  f=>f.target.nodes[1].source.fileKey='wrong',
  f=>f.target.nodes.push(structuredClone(f.target.nodes[0])),
  f=>{const path=f.clip.bindings.find(b=>b.path!=='').path;f.target.nodes=f.target.nodes.filter(n=>n.path!==path);},
  f=>f.target.nodes[1].path='guessed-suffix/'+f.target.nodes[1].path,
  f=>f.clip.source.sha256='wrong',
 ]){const f=await fixture('angela','Spell1');mutate(f);const result=api.sampleNativeLegacySingleClipPose('angela',f.clip,.05,f.target,f.admission);assert.equal(result.admitted,false);assert.ok(result.reasons.length);assert.deepEqual(result.poses,[]);}
});
test('blend/layer/mask/time/Mecanim assumptions are rejected without implicit wrap or silent fallback',async()=>{
 for(const mutate of[
  f=>f.admission.verifiedSourceCurveSha256='wrong',
  f=>f.admission.completeStateList=false,
  f=>f.admission.states.push({...f.admission.states[0]}),
  f=>f.admission.states[0].weight=.5,
  f=>f.admission.states[0].layer=1,
  f=>f.admission.states[0].blendMode=1,
  f=>f.admission.states[0].mixingTransformCount=1,
  f=>f.admission.alreadyWrappedAbsoluteClipTime=false,
  f=>f.clip.legacy=false,
 ]){const f=await fixture('angela','Spell1');mutate(f);assert.equal(api.sampleNativeLegacySingleClipPose('angela',f.clip,.05,f.target,f.admission).admitted,false);}
 const f=await fixture('angela','Spell1');for(const time of[-.1,f.clip.stop+.1,NaN])assert.equal(api.sampleNativeLegacySingleClipPose('angela',f.clip,time,f.target,f.admission).admitted,false);
 assert.equal(api.sampleNativeLegacySingleClipPose('arthur',f.clip,.05,f.target,f.admission).admitted,false);
});
