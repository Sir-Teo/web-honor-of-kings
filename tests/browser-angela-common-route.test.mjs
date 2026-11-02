import test from 'node:test';
import assert from 'node:assert/strict';
import{readFile}from'node:fs/promises';
import{createHash}from'node:crypto';
import{compileSimulation}from'../scripts/simulation.mjs';
const{NATIVE_ANGELA_COMMON_ROUTE_SOURCE:S,NATIVE_ANGELA_COMMON_CACHE_SOURCE:C}=await compileSimulation("export*from'./native-angela-common-cache-profile';");
const raw=await readFile('public'+S.url),proof=JSON.parse(raw),sha=b=>createHash('sha256').update(b).digest('hex');
const row=kind=>proof.fixtures.find(f=>f.kind===kind);
test('common command joins actual factory constructors and ordinary14200 configuration to compiled dispatch',async()=>{
 assert.equal(sha(raw),S.sha256);assert.equal(sha(await readFile('public'+C.url)),C.sha256);
 for(const f of [proof.generator,proof.harness])assert.equal(sha(await readFile(f.path)),f.sha256);
 for(const d of proof.dependencies)assert.equal(sha(await readFile('public'+d.url)),d.sha256,d.url);
 for(const c of proof.code){const b=Buffer.from(c.bytesHex,'hex');assert.equal(b.length,c.length);assert.equal(sha(b),c.sha256);}
 assert.equal(proof.classBindings['0x4a167e0'],'0x2db5970');assert.equal(proof.classBindings['0x4a167c0'],'0x2db6c34');assert.equal(proof.classBindings['0x474c330'],'0x2db5f38');assert.equal(proof.classBindings['0x474c450'],'0x2db6b14');
 const b=Buffer.from(proof.row.bytesHex,'hex');assert.equal(b.length,1088);assert.equal(sha(b),proof.row.sha256);assert.equal(b.readUInt32LE(),14200);assert.equal(b[0x89],0);assert.equal(b.readUInt32LE(0x268),0);assert.equal(proof.fixtures.length,29);
});
for(const f of proof.fixtures)test(`original common route ${f.skillId}: ${f.kind} ready${Number(f.ready)} mode${f.inputMode} payload${f.payload}`,()=>{
 const a=f.after,kinds=f.calls.map(c=>c.kind),ordinary=['ordinary','closed-cache','request-release'].includes(f.kind),stored=ordinary&&f.kind!=='closed-cache';
 assert.equal(a.inputFrameKind,132);assert.equal(a.commonAC,stored);assert.equal(a.cacheFrameIsInput,stored);assert.equal(kinds.filter(k=>k==='original-common-store').length,Number(ordinary));
 if(f.kind==='ordinary'){
  assert.equal(a.strategy,0);assert.equal(a.currentFrameIsInput,true);assert.ok(kinds.indexOf('owner-request')<kinds.indexOf('ordinary-strategy-request'));assert.ok(kinds.indexOf('ordinary-strategy-request')<kinds.indexOf('original-common-replay'));assert.ok(kinds.indexOf('original-common-replay')<kinds.indexOf('original-common-store'));
 }
 if(ordinary)assert.deepEqual(f.calls.filter(c=>c.kind==='mask-query').map(c=>c.reason),f.ready?[0]:[]);
 if(!['missing-actor','stale-actor-info','state1'].includes(f.kind)){assert.equal(a.manualIntent,[7,8].includes(f.inputMode)?0:f.payload);assert.equal(a.historicalIntent,a.manualIntent);assert.equal(a.modeByte,f.inputMode);}
 assert.deepEqual(a.normalCommandKinds,['missing-actor','stale-actor-info','state1'].includes(f.kind)?[]:[132]);
});
test('a distinct mode0 frame preserves the earlier cached intent and clears release flags',()=>{
 const f=row('request-release'),r=f.released;assert.ok(r.calls.some(c=>c.kind==='ordinary-release'));assert.equal(r.after.cacheFrameIsInput,true);assert.equal(r.after.cachedInputMode,1);assert.equal(r.after.commonAC,true);assert.equal(r.after.cacheFlagE4,false);assert.equal(r.after.cacheFlagAB,false);assert.equal(r.after.manualIntent,42);assert.deepEqual(r.after.normalCommandKinds,[132,132]);
});
test('source command recording does not certify cache retention or ordinary strategy selection',()=>{
 for(const kind of ['stale-owner','stale-controller','stale-basic-slot','closed-cache','alternate-config']){const f=row(kind);assert.deepEqual(f.after.normalCommandKinds,[132]);assert.equal(f.after.commonAC,false);}
 const alternate=row('alternate-config');assert.equal(alternate.after.strategy,1);assert.ok(alternate.calls.some(c=>c.kind==='alternate-strategy-endpoint'));assert.ok(!alternate.calls.some(c=>c.kind==='ordinary-strategy-request'));
});
