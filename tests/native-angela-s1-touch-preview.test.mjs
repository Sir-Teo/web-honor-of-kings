import test from'node:test';import assert from'node:assert/strict';import fs from'node:fs';import{createHash}from'node:crypto';import{build}from'esbuild';
const raw=fs.readFileSync('public/reference/native-combat/angela-s1-touch-preview.json'),p=JSON.parse(raw),sha=b=>createHash('sha256').update(b).digest('hex');const out=await build({entryPoints:['src/native-angela-touch-preview.ts'],bundle:true,write:false,platform:'node',format:'esm'}),m=await import('data:text/javascript;base64,'+Buffer.from(out.outputFiles[0].text).toString('base64'));const pt=a=>({x:a[0],y:a[1],z:a[2]});
test('touch-preview source receipts and immutable effective-range dependency remain bound',()=>{
 assert.equal(sha(raw),m.NATIVE_ANGELA_TOUCH_PREVIEW.proofSha256);
 for(const[path,h]of Object.entries(p.dependencies))assert.equal(sha(fs.readFileSync(path)),h,path);
 for(const c of Object.values(p.captures))assert.equal(sha(Buffer.from(c.bytesHex,'hex')),c.receipt.sha256);
 assert.equal(p.conclusion.touchInvokesExtensionRefreshEstablished,false);assert.equal(p.conclusion.upstreamPreparedInputMappingClosed,false);
});
test('selected prepared multiply and conditional reference addition match native fixtures',()=>{
 for(const q of p.isolatedPreparedFixtures){assert.deepEqual(m.nativeAngelaS1PreparedTouchOffsetWorld(q.preparedX,q.preparedZ,0),pt(q.nativeOffset));assert.deepEqual(m.nativeAngelaS1PreparedTouchCandidateWorld(pt(q.reference),q.preparedX,q.preparedZ,0),pt(q.nativeCandidate));}
 assert.equal(m.nativeAngelaS1PreparedTouchOffsetWorld(2,0,0).x,22);assert.equal(m.nativeAngelaS1PreparedTouchOffsetWorld(1,0,1000).x,12);
 assert.throws(()=>m.nativeAngelaS1PreparedTouchOffsetWorld(NaN,0,0),RangeError);
});
test('extension refresh inside expansion preserves exact strict comparisons',()=>{
 for(const q of p.isolatedRefreshBranchFixtures)assert.equal(m.nativeAngelaS1GuideRefreshRescaleNeeded(q.distanceRaw,q.guideRaw,q.oldGuideRaw),q.nativeRescale);
 assert.equal(m.nativeAngelaS1GuideRefreshRescaleNeeded(9800,11000,10000),false);assert.equal(m.nativeAngelaS1GuideRefreshRescaleNeeded(9801,11000,10000),true);
 assert.equal(m.nativeAngelaS1GuideRefreshRescaleNeeded(11000,11000,11000),false);
});
