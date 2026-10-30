import test from'node:test';import assert from'node:assert/strict';import{readFile}from'node:fs/promises';import{createHash}from'node:crypto';import{build}from'esbuild';
const bytes=await readFile('public/reference/native-combat/angela-s2-lifecycle.json'),p=JSON.parse(bytes);const built=await build({entryPoints:['src/native-angela-s2-lifecycle.ts'],bundle:true,write:false,platform:'node',format:'esm'});const api=await import(`data:text/javascript;base64,${Buffer.from(built.outputFiles[0].text).toString('base64')}`);
test('S2 source lifecycle keeps authored clocks, control and pool hurt distinct',()=>{
 assert.equal(api.NATIVE_ANGELA_S2_LIFECYCLE_PROOF.sha256,createHash('sha256').update(bytes).digest('hex'));const s=api.NATIVE_ANGELA_S2_LIFECYCLE;
 assert.equal(s.rootSkillId,14220);assert.equal(s.rootSpawnAuthoredMs,200);assert.equal(s.rootSpawnImmediateFlag,true);assert.deepEqual(s.initialObject.targetCombineIds,[142291]);assert.deepEqual(s.poolObject.targetCombineIds,[142200,142290]);
 assert.equal(s.absolutePoolStartMs,null);assert.equal(s.actualPoolTickCount,null);assert.equal(s.conditionalClockOrigin,null);assert.deepEqual(s.poolObject.condition,{id:8,value:true});
});
test('pool collision uses native omitted type1 sphere rather than authored unused box size',()=>{
 const s=p.profile;assert.equal(s.initialObject.collision.eventType,0);assert.equal(s.initialObject.collision.runtimeShapeKind,1);assert.deepEqual(s.initialObject.collision.halfExtentsRaw,[750,4000,750]);
 assert.equal(s.poolObject.collision.eventTypeOmittedDefault,1);assert.equal(s.poolObject.collision.runtimeShapeKind,2);assert.equal(s.poolObject.collision.radiusRaw,2200);
 assert.deepEqual([...Buffer.from(p.native.defaultCollisionLiteral.bytesHex,'hex')],[255,255,255,255,1,0,0,0]);
 const t=p.childTracks.find(t=>t.index===11),f=Object.fromEntries(t.events[0].properties.map(q=>[q.name,q.value]));assert.ok(!Object.hasOwn(f,'type'));assert.equal(f.Radius,2200);
});
test('Depend3 low-byte result does not equate all eliminated modes to hit',()=>{
 for(const f of p.fixtures)assert.equal(api.nativeAngelaS2Depend3Result(f.hitComponent335,f.hitComponent33b,f.movementComponent1e5),f.result);
 assert.equal(api.nativeAngelaS2Depend3Result(0,2,0),false);assert.equal(api.nativeAngelaS2Depend3Result(0,1,0),true);assert.equal(api.nativeAngelaS2Depend3Result(0,0,1),true);
 for(const bad of[-1,256,NaN,.5])assert.throws(()=>api.nativeAngelaS2Depend3Result(bad,0,0),/native result byte/);
 for(const c of p.native.captures)assert.ok(c.liveEqualsDerivedCode&&createHash('sha256').update(Buffer.from(c.bytesHex,'hex')).digest('hex')===c.sha256);
});
