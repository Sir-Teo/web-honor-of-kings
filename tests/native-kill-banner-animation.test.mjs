import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {createHash} from 'node:crypto';
import {build} from 'esbuild';
const output=await build({entryPoints:['src/native-kill-banner-animation.ts'],bundle:true,write:false,format:'esm',platform:'node'});
const api=await import(`data:text/javascript;base64,${Buffer.from(output.outputFiles[0].text).toString('base64')}`);
const proofBytes=await readFile('public/reference/native-kill-notify/animation-curves.json');
const proof=JSON.parse(proofBytes),storage=proof.storage;
const property=(sample,path,attribute)=>sample.properties.find(p=>p.path===path&&p.attribute===attribute)?.value;
const composition=(sample,path)=>sample.composition.find(p=>p.path===path);
const near=(a,b,tolerance=1e-6)=>assert.ok(Math.abs(a-b)<tolerance,`${a} != ${b}`);
test('raw source clip hash, binding coverage and polynomial derivative evidence remain bound',async()=>{
 assert.equal(createHash('sha256').update(proofBytes).digest('hex'),api.nativeKillBannerAnimationProof.sha256);
 assert.deepEqual(proof.validation.bindings,20);assert.equal(proof.validation.scalarCurves,26);
 assert.equal(proof.validation.streamedBytesConsumed,proof.validation.streamedByteExtent);
 assert.ok(proof.validation.maxPolynomialEndpointError<1e-6);
 const manifest=JSON.parse(await readFile('public/reference/native-kill-notify/animations.json','utf8'));
 const clip=manifest.animations.flatMap(a=>a.clips).find(c=>c.name==='Common_2Head');
 assert.equal(clip.source.sha256,proof.sourceClip.sha256);assert.equal(clip.source.pathId,proof.sourceClip.pathId);
 const root=storage.streamCurves[6].find(k=>k.time===0);assert.deepEqual(root.polynomial,[-432,108,0,0]);assert.equal(root.outSlope,0);
 near(storage.streamCurves[6].find(k=>k.time>0).inSlopeFromPreviousPolynomial,0,1e-4);
});
test('stored cubic root alpha and right-continuous active keys are evaluated between export frames',()=>{
 const quarter=api.sampleNativeKillBannerAnimation(1/24);near(property(quarter,'','m_Alpha'),.15625);
 // Linear interpolation of existing 30Hz samples would give.166 here, rather than this cubic value.
 assert.ok(Math.abs(property(quarter,'','m_Alpha')-.166)>.005);
 near(property(api.sampleNativeKillBannerAnimation(1/12),'','m_Alpha'),.5);
 near(property(api.sampleNativeKillBannerAnimation(1.75),'','m_Alpha'),.84375,1e-5);
 const before=api.sampleNativeKillBannerAnimation(1.99999),at=api.sampleNativeKillBannerAnimation(2);
 assert.equal(property(before,'KillerHead','m_IsActive'),1);assert.equal(property(at,'KillerHead','m_IsActive'),0);
 assert.equal(property(at,'VictimHead_Frame','m_IsActive'),0);assert.equal(property(at,'','m_Alpha'),0);
 const scale=at.transforms.find(t=>t.path===''&&t.attribute==='scale');assert.deepEqual(scale.values,[1,1,1]);
});
test('all source frame-grid samples agree with retained decoded tracks; off-grid dense values interpolate',async()=>{
 const manifest=JSON.parse(await readFile('public/reference/native-kill-notify/animations.json','utf8'));
 const clip=manifest.animations.flatMap(a=>a.clips).find(c=>c.name==='Common_2Head').decoded;
 for(let frame=0;frame<clip.times.length;frame++){
  const sample=api.sampleNativeKillBannerAnimation(clip.times[frame]);assert.deepEqual(sample.unsupported,[]);
  for(const track of clip.property_tracks)near(property(sample,track.path,track.attribute),track.values[frame],2e-5);
  for(const track of clip.tracks){const actual=sample.transforms.find(t=>t.path===track.path&&t.attribute===track.attribute);assert.ok(actual);for(let i=0;i<track.width;i++)near(actual.values[i],track.values[frame*track.width+i],2e-5);}
 }
 const between=api.sampleNativeKillBannerAnimation(.05);
 assert.deepEqual(between.unsupported,[]);
 const scale=between.transforms.find(t=>t.path==='Red_Trail');assert.ok(scale);
 // Frame1/2 native u16 Y values59046/57534 decode and blend halfway; nearest sampling disagrees.
 const q=storage.dense.quantization[1];const decoded1=Math.fround(q.scale*59046),decoded2=Math.fround(q.scale*57534);
 near(scale.values[1],Math.fround(decoded1+.5*Math.fround(decoded2-decoded1)),1e-7);
 assert.ok(Math.abs(scale.values[1]-decoded1)>.01);assert.equal(property(between,'Red_Trail','m_Alpha'),0);
 assert.equal(composition(between,'Red_Trail').canonicalPngOpacity,0);
});
test('CanvasGroup, animated active hierarchy and baked image alpha remain separate',()=>{
 const sample=api.sampleNativeKillBannerAnimation(1/12),root=property(sample,'','m_Alpha');
 const mask=composition(sample,'KillNotify_Bg2/Img_MaskBg');near(mask.canvasGroupAlphaProduct,root);
 near(mask.effectiveImageAlpha,root*mask.imageColorAlpha);near(mask.canonicalPngOpacity,root);
 assert.ok(mask.effectiveImageAlpha<mask.canonicalPngOpacity);
 const fade=api.sampleNativeKillBannerAnimation(1.98),frame=composition(fade,'KillerHead_Frame');
 near(frame.canonicalPngOpacity,property(fade,'','m_Alpha')*property(fade,'KillerHead_Frame','m_Alpha'));
 const ended=api.sampleNativeKillBannerAnimation(2.01);assert.equal(composition(ended,'KillerHead/KillerImg').animatedAncestorsAllowVisible,false);assert.equal(composition(ended,'KillerHead/KillerImg').canonicalPngOpacity,0);
});
test('queue elapsed time does not alter clip sampling, and unknown wrap is not invented',()=>{
 const sample=api.sampleNativeKillBannerAnimation(.125);api.sampleNativeKillBannerAnimation(2.9);assert.deepEqual(api.sampleNativeKillBannerAnimation(.125),sample);
 assert.equal(api.nativeKillBannerAnimationProof.queueLifetimeApplied,false);
 const atQueueLifetime=api.sampleNativeKillBannerAnimation(2.25);assert.equal(atQueueLifetime.withinClip,true);assert.equal(property(atQueueLifetime,'','m_Alpha'),0);
 for(const time of[-.1,3.1,NaN]){const result=api.sampleNativeKillBannerAnimation(time);assert.equal(result.withinClip,false);assert.deepEqual(result.properties,[]);assert.deepEqual(result.transforms,[]);assert.equal(result.unsupported[0].attribute,'clipTime');}
});

test('shipped native instructions bind modff frame selection and scalar/vector fused interpolation',async()=>{
 const bytes=await readFile('public/reference/native-kill-notify/dense-evaluator.json'),evidence=JSON.parse(bytes);
 const digest=createHash('sha256').update(bytes).digest('hex');
 assert.equal(digest,api.nativeKillBannerAnimationProof.denseEvaluatorSha256);assert.equal(digest,proof.denseEvaluator.sha256);
 assert.equal(evidence.registration[1].name,'UnityEngine.AnimationClip::SampleAnimation');assert.equal(evidence.registration[1].functionRva,'0xa3793c');
 assert.equal(evidence.modff.relocationSymbol,'modff');
 assert.deepEqual(evidence.serializedFields.map(x=>x.name),['m_FrameCount','m_CurveCount','m_SampleRate','m_BeginTime','m_SampleOptArray','m_SampleCurveInfoArray']);
 const instructions=evidence.ranges.flatMap(r=>r.assembly);
 for(const instruction of ['13d0f7c: bl #0x141c7b8','141db18: bl #0x1be9180','141db28: fcvtzs w8, s1','141dbbc: fmla v1.4s, v2.4s, v0.4s','141dcb0: fmla v5.4s, v1.4s, v0.4s'])assert.ok(instructions.includes(instruction));
 // Exactly half between frames17/18 crosses the authored alpha jump continuously.
 const halfway=api.sampleNativeKillBannerAnimation(17.5/30);assert.deepEqual(halfway.unsupported,[]);near(property(halfway,'Red_Trail','m_Alpha'),.5,1e-7);
 // Binary32 multiplication occurs before interval selection;0.6f*30 rounds exactly18.
 const boundary=api.sampleNativeKillBannerAnimation(.6);near(property(boundary,'Red_Trail','m_Alpha'),1,1e-7);
 const before=api.sampleNativeKillBannerAnimation(.5999999);assert.ok(property(before,'Red_Trail','m_Alpha')<1&&property(before,'Red_Trail','m_Alpha')>.9999);
 for(const time of[0,.017,.05,.125,.583333,.6,.731,1.234,1.9999,2,2.99,3])assert.deepEqual(api.sampleNativeKillBannerAnimation(time).unsupported,[]);
});
