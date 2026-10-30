import test from'node:test';import assert from'node:assert/strict';import fs from'node:fs';import{createHash}from'node:crypto';import{build}from'esbuild';
const raw=fs.readFileSync('public/reference/native-combat/angela-s1-targeting.json'),p=JSON.parse(raw),sha=b=>createHash('sha256').update(b).digest('hex');
const out=await build({entryPoints:['src/native-angela-targeting.ts'],bundle:true,write:false,format:'esm',platform:'node'}),m=await import('data:text/javascript;base64,'+Buffer.from(out.outputFiles[0].text).toString('base64'));
const pt=a=>({x:a[0],y:a[1],z:a[2]});
test('S1 targeting joins exact source row339, hero slot1 and receipt bytes',()=>{
 assert.equal(sha(raw),m.NATIVE_ANGELA_TARGETING.proofSha256);
 for(const[path,h]of Object.entries(p.dependencies))assert.equal(sha(fs.readFileSync(path)),h,path);
 for(const c of Object.values(p.captures))assert.equal(sha(Buffer.from(c.bytesHex,'hex')),c.receipt.sha256);
 assert.equal(p.source.heroSlot.skillId,14210);assert.equal(p.source.table.row,339);
 for(const n of['iFixedDistance','iGuideDistance','iMaxAttackDistance','iGreaterAttackDistance','iMaxSearchDistance'])assert.equal(p.source.fields[n].value,11000);
});
test('separate kind3 endpoint matches retained native direction scaling fixtures',()=>{
 for(const f of p.isolatedEndpointFixtures)assert.deepEqual(m.nativeAngelaS1Kind3AimEndpointRaw(pt(f.origin),pt(f.direction),0),pt(f.endpoint));
 assert.equal(m.nativeAngelaS1ConfiguredRangeRaw(1000),12000);
 assert.deepEqual(m.nativeAngelaS1Kind3AimEndpointRaw(pt([0,0,0]),pt([600,0,800]),0),m.nativeAngelaS1Kind3AimEndpointRaw(pt([0,0,0]),pt([6000,0,8000]),0));
});
test('route-specific ground admission preserves inclusive boundary and supplied threshold',()=>{
 for(const f of p.isolatedGroundAdmissionFixtures)assert.equal(m.nativeAngelaS1GroundRequestWithinThresholdRaw(pt([0,7,0]),pt([f.dx,999,f.dz]),f.effectiveThreshold),f.nativeAccepted);
 assert.equal(m.nativeAngelaS1GroundRequestWithinThresholdRaw(pt([0,0,0]),pt([12000,0,0]),13000),true);
 assert.throws(()=>m.nativeAngelaS1ConfiguredRangeRaw(.5),RangeError);
});
test('ordinary kind2 implication and unjoined UI/search/commit policies stay explicit',()=>{
 assert.equal(p.conclusion.ordinaryHeroRequestGateRequiresKind,2);assert.equal(p.conclusion.kind3EndpointIsSelectedS1Default,false);
 assert.equal(p.conclusion.nativeUIClampProved,false);assert.equal(p.conclusion.selectedS1SearchConsumerProved,false);
 assert.equal(p.conclusion.unconditionalCommitThresholdProved,false);assert.equal(p.conclusion.selectedActiveRootKindObserved,false);
});
