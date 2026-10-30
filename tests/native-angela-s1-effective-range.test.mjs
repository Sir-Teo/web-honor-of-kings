import test from'node:test';import assert from'node:assert/strict';import fs from'node:fs';import{createHash}from'node:crypto';import{build}from'esbuild';
const raw=fs.readFileSync('public/reference/native-combat/angela-s1-effective-range.json'),p=JSON.parse(raw),sha=b=>createHash('sha256').update(b).digest('hex');
const out=await build({entryPoints:['src/native-angela-effective-range.ts'],bundle:true,write:false,format:'esm',platform:'node'}),m=await import('data:text/javascript;base64,'+Buffer.from(out.outputFiles[0].text).toString('base64'));const pt=a=>({x:a[0],y:a[1],z:a[2]});
test('effective range retains source, receipt and prior targeting identity',()=>{
 assert.equal(sha(raw),m.NATIVE_ANGELA_EFFECTIVE_RANGE.proofSha256);
 for(const[path,h]of Object.entries(p.dependencies))assert.equal(sha(fs.readFileSync(path)),h,path);
 for(const c of Object.values(p.captures))assert.equal(sha(Buffer.from(c.bytesHex,'hex')),c.receipt.sha256);
 assert.deepEqual(p.globalTable.records.map(r=>[r.id,r.value]),[[1119,12000],[1121,240]]);assert.equal(p.globalTable.residentEqualsSource,true);
});
test('effective commit threshold matches isolated native arithmetic including MULW wrap',()=>{
 for(const f of p.isolatedCommitFixtures)assert.equal(m.nativeAngelaS1EffectiveCommitThresholdRaw(f.slotExtensionRaw,f.cachedMovementSpeedRaw??undefined,{ratio:f.ratio,time:f.time}),f.nativeThreshold);
 assert.equal(m.nativeAngelaS1EffectiveCommitThresholdRaw(0,9170),13200);assert.equal(m.nativeAngelaS1EffectiveCommitThresholdRaw(0,9171),13201);
 assert.throws(()=>m.nativeAngelaS1EffectiveCommitThresholdRaw(0,-1),RangeError);
});
test('outside guide candidate matches exact retained float32 arithmetic',()=>{
 for(const f of p.isolatedOutsideGuideFixtures){const r=m.nativeAngelaS1OutsideGuideCandidateWorld(pt(f.point),pt(f.reference),f.guideExtensionRaw);assert.equal(r.distanceRaw,f.distanceRaw);assert.equal(r.scale,f.scale);assert.deepEqual(r.candidate,pt(f.nativeCandidate));}
 assert.throws(()=>m.nativeAngelaS1OutsideGuideCandidateWorld(pt([1,0,0]),pt([0,0,0]),0),RangeError);
 assert.throws(()=>m.nativeAngelaS1OutsideGuideCandidateWorld(pt([Infinity,0,0]),pt([0,0,0]),0),RangeError);
});
test('commit and conditional guide scopes cannot silently become a universal clamp',()=>{
 assert.equal(m.nativeAngelaS1EffectiveCommitThresholdRaw(0,3600),13200);assert.equal(m.NATIVE_ANGELA_EFFECTIVE_RANGE.configuredGuideDistanceRaw,11000);
 assert.equal(p.conclusion.universalInputClampClosed,false);assert.equal(p.conclusion.activeS1ContextObserved,false);assert.equal(p.conclusion.searchConsumerClosed,false);
 assert.match(p.guideRefresh.insideLimit,/expand/);assert.match(p.guideRefresh.activationLimit,/invocation/i);
});
