import test from'node:test';import assert from'node:assert/strict';import{readFile}from'node:fs/promises';import{createHash}from'node:crypto';import{build}from'esbuild';
const b=await build({entryPoints:['src/native-basic-attack-birth.ts'],bundle:true,write:false,format:'esm',platform:'node'}),m=await import('data:text/javascript;base64,'+Buffer.from(b.outputFiles[0].text).toString('base64'));
const raw=await readFile('public/reference/native-combat/basic-attack-birth.json'),p=JSON.parse(raw),hash=b=>createHash('sha256').update(b).digest('hex');
const guards={ordinaryA1B1Selected:true,originalFreshChildContext:true,actor0ObjectSpace:true,contextOverride1ea:false,sameCellZeroInteger:true,noAdditionalPositionOverrides:true};const point=v=>({x:v[0],y:v[1],z:v[2]});
test('birth profile binds all five cycle roots and exact source translations/defaults',async()=>{
 assert.equal(hash(raw),m.NATIVE_BASIC_ATTACK_BIRTH_SOURCE.sha256);for(const d of p.dependencies)assert.equal(hash(await readFile('public'+d.url)),d.sha256);
 assert.deepEqual(p.profiles.map(r=>r.admittedRootIds),[[14200,14201,14202],[16900,16901]]);
 assert.deepEqual(p.profiles.map(r=>r.localTranslation),[[0,1000,0],[0,1500,800]]);assert.equal(p.defaults.bRotation,false);
 for(const r of p.profiles)assert.deepEqual(r.spawnTrack.events[0].properties.find(x=>x.name==='translation').value,r.localTranslation);
});
test('native cross/affine host fixtures replay exact quantized enter-pose arithmetic across cycle aliases',()=>{
 for(const f of p.fixtures){const profile=p.profiles.find(p=>p.familySkillId===f.familySkillId);for(const rootId of profile.admittedRootIds){
  const r=m.nativeOrdinaryBasicBirth(rootId,{...guards,parentPositionAtEnterRaw:point(f.parentPositionAtEnterRaw),parentForwardAtEnterRaw:point(f.parentForwardAtEnterRaw)});
  assert.deepEqual(r.requestedPositionRaw,point(f.requestedPositionRaw));assert.deepEqual(r.requestedForwardRaw,point(f.requestedForwardRaw));assert.deepEqual(r.rightRaw,point(f.rightRaw));assert.equal(r.acceptedNativePositionObserved,false);
 }}
});
test('birth uses the supplied enter pose and rejects substituted action/context branches',()=>{
 const a={...guards,parentPositionAtEnterRaw:{x:100,y:20,z:200},parentForwardAtEnterRaw:{x:716,y:0,z:698}};
 assert.deepEqual(m.nativeOrdinaryBasicBirth(16901,a).requestedPositionRaw,{x:673,y:1520,z:758});
 assert.throws(()=>m.nativeOrdinaryBasicBirth(16910,a),/cycle root/);assert.throws(()=>m.nativeOrdinaryBasicBirth(16900,{...a,ordinaryA1B1Selected:false}),/guards/);
 assert.throws(()=>m.nativeOrdinaryBasicBirth(16900,{...a,contextOverride1ea:true}),/guards/);
});
