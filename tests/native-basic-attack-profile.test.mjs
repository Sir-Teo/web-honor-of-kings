import test from'node:test';import assert from'node:assert/strict';import{readFile}from'node:fs/promises';import{createHash}from'node:crypto';import{build}from'esbuild';
const result=await build({entryPoints:['src/native-basic-attack-profile.ts'],bundle:true,write:false,format:'esm',platform:'node'});
const m=await import('data:text/javascript;base64,'+Buffer.from(result.outputFiles[0].text).toString('base64'));
const raw=await readFile('public/reference/native-combat/basic-attack-core.json'),proof=JSON.parse(raw);
const guards={ordinaryBaseAction:true,sameCoordinateTags:true,noRuntimeMovementOverrides:true,targetStillValid:true};
test('ordinary basic input profile binds exact AGE routes and source executable proof',async()=>{
 assert.equal(createHash('sha256').update(raw).digest('hex'),m.NATIVE_BASIC_ATTACK_CORE_SOURCE.sha256);
 for(const d of proof.dependencies)assert.equal(createHash('sha256').update(await readFile('public'+d.url)).digest('hex'),d.sha256);
 for(const source of proof.ordinaryProjectiles){
  const profile=m.NATIVE_ORDINARY_BASIC_ATTACK_INPUTS[source.skillId];assert.equal(profile.velocityRaw,source.velocityRaw);assert.equal(profile.childKey,source.childKey);
  const child=proof.programs.find(p=>p.key===profile.childKey),move=child.tracks.find(t=>t.eventClass==='AGE::MoveBulletDuration');
  assert.equal(move.events[0].properties.find(p=>p.name==='velocity').value,profile.velocityRaw);
  assert.equal(move.events[0].durationMs,profile.moveWindowMs);
  const root=proof.programs.find(p=>p.logicalPath.endsWith('/A1')&&p.logicalPath.includes(source.heroId===142?'142_CaiWenJi':'169_HouYi'));
  assert.equal(root.tracks.find(t=>t.eventClass==='AGE::SpawnBulletTick').events[0].startMs,200);
 }
 assert.equal(proof.melee.projectile,false);assert.equal(proof.attackSpeed.effectiveTotalAdmitted,false);
});
test('complete native ARM64 scalar/arrival fixtures replay inclusive flat candidate boundary',()=>{
 for(const f of proof.fixtures.filter(f=>f.directionRaw.y===0)){
  const skillId=f.velocityRaw===12000?14200:16900;
  const got=m.nativeOrdinaryBasicAttackStep({...guards,skillId,positionRaw:{x:0,y:0,z:0},destinationRaw:f.directionRaw,deltaActionMs:f.deltaActionMs});
  assert.equal(got.distanceRaw,f.distanceRaw);assert.equal(got.arrivalCandidate,f.arrivalCandidate);assert.equal(got.damageDispatchAdmitted,false);
  if(got.arrivalCandidate)assert.deepEqual(got.positionRaw,f.directionRaw);
 }
});
test('ordinary candidate preserves shared integer direction arithmetic and rejects unproved branches',()=>{
 const input={...guards,skillId:16900,positionRaw:{x:100,y:0,z:-100},destinationRaw:{x:1100,y:0,z:900},deltaActionMs:66};
 const r=m.nativeOrdinaryBasicAttackStep(input);assert.equal(r.arrivalCandidate,false);assert.deepEqual(r.positionRaw,{x:940,y:0,z:740});
 assert.throws(()=>m.nativeOrdinaryBasicAttackStep({...input,skillId:16910}),/Only ordinary/);
 assert.throws(()=>m.nativeOrdinaryBasicAttackStep({...input,targetStillValid:false}),/guards/);
 assert.throws(()=>m.nativeOrdinaryBasicAttackStep({...input,destinationRaw:{x:1100,y:1,z:900}}),/equalY/);
 assert.throws(()=>m.nativeOrdinaryBasicAttackStep({...input,deltaActionMs:3001}),/window/);
});
