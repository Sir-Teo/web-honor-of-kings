import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {createHash} from 'node:crypto';
import {build} from 'esbuild';
const compiled=await build({stdin:{contents:"export * from './src/native-wave-profile';",resolveDir:process.cwd()},bundle:true,write:false,format:'esm',platform:'node'});
const api=await import(`data:text/javascript;base64,${Buffer.from(compiled.outputFiles[0].text).toString('base64')}`);
const reference=JSON.parse(await readFile('public/reference/native-entities/wave-profile.json','utf8'));
const source=JSON.parse(await readFile('public/reference/native-entities/entity-bindings.json','utf8'));
const scene=source.scenes.find(s=>s.sourceKey===reference.provenance.sceneSourceKey);
const proof=JSON.parse(await readFile('public/reference/native-entities/wave-scheduler/proof.json','utf8'));
const digest=b=>createHash('sha256').update(b).digest('hex');
test('six native chains preserve all eighteen waves and thirty-one source unit configurations',()=>{
 assert.deepEqual(api.NATIVE_WAVE_PROFILE,reference.profiles);assert.deepEqual(api.NATIVE_WAVE_UNITS,reference.units);
 const initial={blue:{top:162320,mid:162322,bottom:162324},red:{top:162326,mid:162328,bottom:162330}};
 for(const[team,lanes]of Object.entries(api.NATIVE_WAVE_PROFILE))for(const[lane,p]of Object.entries(lanes)){
  assert.equal(p.initialWaveId,initial[team][lane]);assert.equal(p.waves.length,3);
  assert.deepEqual(p.waves.map(w=>w.repeatNum),[8,11,0]);assert.deepEqual(p.waves.map(w=>w.startWaitSeconds),[10,0,0]);
  assert.deepEqual(p.waves.map(w=>w.rawUnitCount),lane==='mid'?[4,3,3]:[3,3,3]);
  assert.equal(p.sourceFlags.bForceCompleteSpawn,1);assert.equal(p.sourceFlags.allDeadSpawnNext,0);
  for(let i=0;i<p.waves.length;i++){
   const w=p.waves[i],s=scene.reachableWaves.find(s=>s.waveId===w.waveId);
   assert.equal(w.nextWaveId,i<2?p.waves[i+1].waveId:0);assert.equal(w.repeatIndefinitely,w.repeatNum===0);
   assert.equal(w.intervalTick,s.intervalTick);assert.equal(w.intervalSeconds,33);assert.equal(w.spawnInterval,0);assert.equal(w.effectiveSpawnIntervalTick,1000);
   for(const slot of w.slots){const raw=s.soldiers[slot.slotIndex];assert.equal(slot.cfgId,raw.dwSoldierID);assert.equal(slot.count,raw.dwSoldierNum);assert.equal(slot.bornPositionIndex,raw.bBornPosIdx);}
  }
 }
 assert.equal(Object.keys(api.NATIVE_WAVE_UNITS).length,31);assert.equal(new Set(Object.values(api.NATIVE_WAVE_UNITS).map(u=>u.templateId)).size,16);
});
test('every reachable unit retains the actual quality4 source root and canonical exported assets',async()=>{
 const rows=scene.reachableWaves.flatMap(w=>w.soldiers.flatMap(s=>s.monsterRows));
 for(const unit of Object.values(api.NATIVE_WAVE_UNITS)){
  const row=rows.find(r=>r.cfgId===unit.cfgId&&r.difficulty===unit.difficulty),lod=row.exactRenderTemplate.lodSlots.find(l=>l.index===4);
  assert.equal(unit.templateId,lod.template.templateId);assert.deepEqual(unit.registryRoot,{fileKey:lod.fileKey,gameObjectPathId:lod.rootGameObjectPathId});
  assert.equal(unit.actorInfoKey,row.exactRenderTemplate.actorInfoKey);assert.equal(unit.soldierType,row.soldierType);
  const rig=JSON.parse(await readFile('public'+unit.rig,'utf8')),roots=rig.nodes.filter(n=>n.parent<0);assert.equal(roots.length,1);assert.equal(roots[0].id,unit.animationRootTransformPathId);assert.equal(roots[0].gameObjectId,unit.registryRoot.gameObjectPathId);
  const animations=JSON.parse(await readFile('public'+unit.animations,'utf8'));assert.equal(animations.clips.find(c=>c.name==='Dead').duration,unit.deathClipSeconds);
 }
});
test('timing and repeat claims retain bounded native instructions plus named millisecond UI/event proof',async()=>{
 assert.equal(api.NATIVE_WAVE_TICKS_PER_SECOND,1000);assert.equal(proof.eventStruct.fields[3].name,'NextDuration');assert.equal(proof.eventStruct.durationByteOffset,12);
 for(const method of proof.methods){const b=await readFile('public/reference/native-entities/wave-scheduler/'+method.file);assert.equal(digest(b),method.sha256);assert.equal(b.length,method.length);for(let i=0;i<method.assembly.length;i++)assert.equal(b.subarray(i*4,i*4+4).toString('hex'),method.assembly[i].bytes);}
 const instructions=label=>proof.methods.find(m=>m.label===label).assembly.map(i=>i.instruction);
 assert.ok(instructions('wave-update').includes('add w8, w8, w20'));assert.ok(instructions('wave-update').includes('cmp w8, w9'));
 assert.ok(instructions('region-update').includes('b.le #0x3674bdc'));assert.ok(instructions('clock-update-and-fps').includes('udiv w9, w9, w0'));
 assert.equal(proof.semantics.repeatClockOrigin,'batch enqueue, before queued actors physically spawn');assert.equal(proof.semantics.intervalFactorDefault,100);
 const b=await readFile('public/reference/native-entities/wave-scheduler/'+proof.spawnDefaultLiteral.file);assert.equal(digest(b),proof.spawnDefaultLiteral.sha256);assert.equal(b.readUInt32LE(4),1000);
 // The shipped countdown's signed magic multiply/shift is integer division by1000.
 for(const n of[1000,10000,33000,241000])assert.equal(Number((BigInt(n)*0x10624dd3n)>>38n),Math.floor(n/1000));
 assert.equal(proof.timeUnit.directActiveBattleDeltaObserved,false);
});
test('all generated wave input hashes still match the recorded source/asset snapshots',async()=>{
 for(const[path,hash]of Object.entries(reference.provenance.inputs))assert.equal(digest(await readFile(path)),hash,path);
});
test('source nullsync references select the native one-route gate and native birth-request offset is zero',async()=>{
 const spawn=JSON.parse(await readFile('public/reference/native-entities/wave-scheduler/spawn-semantics.json','utf8'));
 assert.deepEqual(spawn.routeGate.selectedMap,{});assert.equal(spawn.reflectedFields.RouteID,0xa8);assert.equal(spawn.reflectedFields.allDeadSpawnNext,0x124);assert.equal(spawn.reflectedFields.bForceCompleteSpawn,0x1a7);
 for(const region of spawn.sceneSelection){assert.equal(region.syncUpdateSR.m_PathID,'0');assert.deepEqual(region.specifyBornPosArr,[]);assert.notEqual(region.regionGameObjectPathId,region.attackRouteGameObjectPathId);assert.equal(api.NATIVE_WAVE_PROFILE[region.team][region.lane].sourceFlags.syncUpdateSR.m_PathID,'0');}
 const declaration=JSON.parse(await readFile('public/reference/native-entities/wave-scheduler/soldier-native-schemas.json','utf8'));
 for(const field of declaration.schema.classes.find(c=>c.name==='SoldierRegion').members){assert.equal(Buffer.from(field.rawMemberBytesHex,'hex').readInt32LE(76),field.nativeFieldOffset);assert.equal(Buffer.from(field.nameBytesHex,'hex').toString('utf8'),field.name);}
 for(const method of spawn.methods){const b=await readFile('public/reference/native-entities/wave-scheduler/'+method.file);assert.equal(digest(b),method.sha256);assert.equal(b.length,method.length);}
 const init=spawn.methods.find(m=>m.label==='selected-sync-route-map').assembly.map(i=>i.instruction);
 assert.ok(init.includes('ldr x0, [x8, #0xe0]'));assert.ok(init.includes('cbz x0, #0x3d68a98'));
 const b=await readFile('public/reference/native-entities/wave-scheduler/'+spawn.birthPosition.zeroOffsetFile);assert.equal(digest(b),spawn.birthPosition.zeroOffsetSha256);assert.deepEqual([b.readInt32LE(0),b.readInt32LE(4),b.readInt32LE(8)],[0,0,0]);
});
