import test from 'node:test';import assert from 'node:assert/strict';import{readFile}from'node:fs/promises';import{createHash}from'node:crypto';import{build}from'esbuild';
const bytes=await readFile('public/reference/native-combat/angela-s2-initial-impact.json'),p=JSON.parse(bytes);
const b=await build({entryPoints:['src/native-angela-s2-initial-impact.ts'],bundle:true,write:false,format:'esm',platform:'node'});const api=await import(`data:text/javascript;base64,${Buffer.from(b.outputFiles[0].text).toString('base64')}`);
test('initial142291 row contains no direct HURT or ordinary spawned hurt chain',()=>{
 assert.equal(api.NATIVE_ANGELA_S2_INITIAL_IMPACT.proofSha256,createHash('sha256').update(bytes).digest('hex'));
 assert.deepEqual(p.initialCombine.functionRecords.map(x=>x.type),[-1,-1,-1,-1]);
 const row=Buffer.from(p.initialCombine.rawRowBytesHex,'hex');assert.equal(row.readInt32LE(0),142291);
 for(let i=0;i<4;i++)assert.equal(row.readInt16LE(0xb8+i*176),-1);
 assert.equal(p.initialCombine.dependCfgId,0);assert.deepEqual(p.initialCombine.overrideCfgIds,[0,0,0,0]);
 assert.equal(p.admission.ordinaryControlProgramHasHurtOrSpawnChain,false);assert.equal(p.admission.notAClaimThatObservedHpCannotChangeAtImpact,true);
});
test('profile refuses other skills, child actions and skin contexts',()=>{
 assert.equal(api.nativeAngelaS2HasDirectInitialHurt(14220,'a6a86f9654e2f1e6',14200),false);
 for(const args of[[14210,'a6a86f9654e2f1e6',14200],[14220,'358860a2070bc182',14200],[14220,'a6a86f9654e2f1e6',14211]])assert.equal(api.nativeAngelaS2HasDirectInitialHurt(...args),undefined);
 assert.deepEqual(p.nativeDefaultAdmission.selfCombines,[0,0,0]);assert.deepEqual(p.nativeDefaultAdmission.targetCombines,[142291,0,0]);
 assert.equal(p.poolBoundary.hurtCombineId,142200);assert.deepEqual(p.poolBoundary.poolGate,{id:8,value:true});
});
test('native template defaults, kind installer and combine-list evidence remain source checked',()=>{
 assert.ok(p.captures.some(c=>c.name==='bullet-layout-installer'));assert.ok(p.captures.some(c=>c.name==='shared-layout-setter'));
 for(const c of p.captures)assert.ok(c.liveEqualsDerivedCode&&createHash('sha256').update(Buffer.from(c.bytesHex,'hex')).digest('hex')===c.sha256);
 const track=p.initialProducer,fields=Object.fromEntries(track.events[0].properties.map(x=>[x.name,x.value]));assert.equal(fields.TargetSkillCombine_1,142291);
 assert.ok(!Object.hasOwn(fields,'TargetSkillCombine_2'));assert.ok(!Object.hasOwn(fields,'SelfSkillCombineID_1'));
});
