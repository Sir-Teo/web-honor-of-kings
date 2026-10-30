import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {createHash} from 'node:crypto';
import {build} from 'esbuild';
const bytes=await readFile('public/reference/native-combat/structure-projectiles.json'),proof=JSON.parse(bytes);
const bundled=await build({entryPoints:['src/native-structure-projectile.ts'],bundle:true,write:false,format:'esm',platform:'node'});
const api=await import('data:text/javascript;base64,'+Buffer.from(bundled.outputFiles[0].text).toString('base64'));
const g={selectedTrackConditionsAdmitted:true,actualTrackClockAndActionUpdateAdmitted:true,unchangedFullTemplateDefaults:true,originalFreshChildNoRemapOrOverrides:true,sameCellZeroInteger:true};
const clock=(id,track,previous,current,left=false)=>api.nativeStructureProjectileMovementClock(id,track,previous,current,left,g);
test('six exact structure source roots bind child lifetime and native motion rather than generic680sim speed',async()=>{
 assert.equal(proof.profiles.length,6);assert.equal(proof.placementBindings.length,20);assert.equal(Object.keys(api.NATIVE_STRUCTURE_PROJECTILE_BY_CFG).length,12);
 assert.equal(api.NATIVE_STRUCTURE_PROJECTILE_BY_CFG[1690],50006);assert.equal(api.NATIVE_STRUCTURE_PROJECTILE_BY_CFG[1693],500081);assert.equal(api.NATIVE_STRUCTURE_PROJECTILE_BY_CFG[1696],500071);assert.equal(api.NATIVE_STRUCTURE_PROJECTILE_BY_CFG[16101],500091);assert.equal(api.NATIVE_STRUCTURE_PROJECTILE_BY_CFG[92],50005);assert.equal(api.NATIVE_STRUCTURE_PROJECTILE_BY_CFG[95],500059);assert.equal(api.NATIVE_STRUCTURE_PROJECTILE_SOURCE.sha256,createHash('sha256').update(bytes).digest('hex'));
 for(const p of proof.profiles){assert.equal(p.spawnRootActionMs,0);assert.equal(p.rootDeclaredMs,300);assert.equal(p.childDeclaredMs,5000);assert.deepEqual(p.spawnObjectWindowMs,[0,5000]);
  for(const prefix of ['root','child'])assert.equal(createHash('sha256').update(await readFile('/Users/teodev/Developer/hok-reference/volume-0/'+p[prefix+'Key']+'.bin')).digest('hex'),p[prefix+'Sha256']);
  for(const t of p.movement){assert.equal(t.startMs,p.kind==='tower'?300:0);assert.equal(t.endMs,4950);assert.equal(t.velocityRaw,p.kind==='tower'?15000:12000);assert.equal(t.conditions.length,p.kind==='tower'?(t.trackId===13?4:1):0);}
 }
 for(const d of proof.dependencies)assert.equal(createHash('sha256').update(await readFile('public'+d.url)).digest('hex'),d.sha256);
});
test('tower delay uses movement-track-local relative overshoot and inclusive endpoint, without clamped crossing update',()=>{
 assert.deepEqual(clock(50006,13,0,299),{kind:'inactive',previousRelativeMs:0});assert.deepEqual(clock(50006,13,0,300),{kind:'update',deltaActionMs:0,previousRelativeMs:0});
 assert.deepEqual(clock(50006,13,0,330),{kind:'update',deltaActionMs:30,previousRelativeMs:30});assert.deepEqual(clock(50006,13,30,396),{kind:'update',deltaActionMs:66,previousRelativeMs:96});
 assert.deepEqual(clock(50006,13,4600,4950),{kind:'update',deltaActionMs:50,previousRelativeMs:4650});assert.deepEqual(clock(50006,13,4600,4951),{kind:'leave',previousRelativeMs:4600});
 assert.deepEqual(clock(50006,13,4600,5000,true),{kind:'inactive',previousRelativeMs:4600});
 assert.deepEqual(clock(50005,1,0,66),{kind:'update',deltaActionMs:66,previousRelativeMs:66});
 // A newly admitted conditional track receives full Action delta in that same pass.
 assert.deepEqual(clock(50006,13,0,66),{kind:'inactive',previousRelativeMs:0});
 assert.throws(()=>clock(50006,13,50,330),RangeError);
});
test('tower and crystal travel and XZ arrival agree with unchanged original ARM64 fixtures',()=>{
 for(const f of proof.originalArm64Fixtures){const tower=f.velocityRaw===15000;const out=api.nativeStructureProjectileSpatialStep(tower?50006:50005,tower?13:1,{x:0,y:0,z:0},f.directionRaw,f.deltaActionMs,g);assert.equal(out.distanceRaw,f.distanceRaw);assert.equal(out.arrivalCandidate,f.arrivalCandidate);assert.equal(out.damageDispatchAdmitted,false);if(out.arrivalCandidate)assert.deepEqual(out.requestedPositionRaw,f.directionRaw);}
 const out=api.nativeStructureProjectileSpatialStep(50006,13,{x:0,y:0,z:0},{x:1000,y:1000,z:0},30,g);assert.deepEqual(out.requestedPositionRaw,{x:318,y:318,z:0});
});
test('source spawn affine retains separate blue red and crystal offsets',()=>{
 const p={x:10000,y:500,z:20000},f={x:0,y:0,z:1000};
 assert.deepEqual(api.nativeStructureProjectileBirth(50006,p,f,true).requestedPositionRaw,{x:9800,y:5000,z:20000});
 assert.deepEqual(api.nativeStructureProjectileBirth(500081,p,f,true).requestedPositionRaw,{x:9750,y:4950,z:20000});
 assert.deepEqual(api.nativeStructureProjectileBirth(50005,p,f,true).requestedPositionRaw,{x:10000,y:3500,z:20000});
});
test('arrival publishes source branch request once without substituting uniform AD damage or victim-only candidate set',()=>{
 const request=(id,track,reached,consumed,admit)=>api.nativeStructureProjectileHitRequest(id,track,reached,consumed,admit,g);
 assert.deepEqual(request(50006,13,1,false,true).requests,[{combineId:50000,recipient:'native-selected-candidates',triggerActorId:2}]);
 assert.equal(request(50006,14,1,false,true).requests[0].combineId,50001);assert.equal(request(500081,13,1,false,true).requests[0].combineId,500009);
 const miss=request(50005,1,1,false,false);assert.equal(miss.hitTickConsumed,true);assert.equal(miss.damageCommitted,false);assert.deepEqual(miss.requests,[]);
 assert.deepEqual(request(50005,1,1,true,true).requests,[]);assert.equal(request(50005,1,0,false,true).hitTickConsumed,false);
 assert.ok(proof.recipient.includes('trigger-object query'));assert.ok(proof.limits.some(s=>s.includes('final damage')));
});
test('unproved conditional track, family, coordinate and noninteger track-clock inputs fail closed',()=>{
 assert.throws(()=>api.nativeStructureProjectileMovementClock(50006,13,0,330,false,{...g,selectedTrackConditionsAdmitted:false}),RangeError);
 assert.throws(()=>clock(50005,13,0,330),RangeError);assert.throws(()=>clock(14200,3,0,330),RangeError);assert.throws(()=>clock(50006,13,0,330.5),RangeError);
 assert.throws(()=>api.nativeStructureProjectileSpatialStep(50006,13,{x:0,y:0,z:0},{x:1000,y:0,z:0},5000,g),RangeError);
});
