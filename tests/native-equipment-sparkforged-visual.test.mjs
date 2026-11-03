import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {createHash} from 'node:crypto';

const read=path=>readFileSync(new URL('../'+path,import.meta.url));
const sha=bytes=>createHash('sha256').update(bytes).digest('hex');
const p=JSON.parse(read('public/reference/native-equipment/sparkforged-visual.json'));

test('Sparkforged visual proof retains the active child program and separate disabled mover particle',()=>{
  for(const dep of p.dependencies)assert.equal(sha(read(dep.path)),dep.sha256);
  assert.equal(p.beam.selectedSource.key,'7790c8cdc504625d');
  assert.equal(p.beam.selectedSource.sha256,p.assets.program.e3.sha256);
  assert.equal(p.beam.selectedSource.track.eventClass,'AGE::MoveBeamDuration');
  assert.deepEqual(p.beam.selectedSource.track.events.map(e=>[e.startMs,e.durationMs]),[[0,500]]);
  assert.equal(p.assets.program.e2DisabledParticle.enabled,false);
  assert.equal(p.targetCalls,0);assert.equal(p.fixtureContract.runtimeVisualIntegration,false);
  assert.equal(p.fixtureContract.nativeAllocation,false);
});

test('Sparkforged original NEW factory registers the presentation ID before reset while reuse preserves it',()=>{
  const cases=p.beam.poolCallerFixtures;
  assert.deepEqual(cases.map(f=>[f.newAllocation,f.registrationGate,f.initialId,f.idAfter]),[
    [true,true,0,123],[true,false,0,0],[false,true,123,123],
  ]);
  assert.ok(cases[0].calls.indexOf('virtual40 registration')<cases[0].calls.indexOf('base null reset'));
  assert.ok(!cases[2].calls.includes('virtual40 registration'));
  assert.equal(p.beam.registration.callerRva,'0x39b4d80');
  assert.equal(p.beam.registration.callerThunkRva,'0x451b508');
  const controls=p.beam.requestControls;
  assert.deepEqual(controls.map(f=>f.calls.filter(c=>c.kind==='presentation request').map(c=>c.mode)),[[],[2,1],[],[2,1]]);
  for(const control of [controls[1],controls[3]]){
    const [enter,leave]=control.calls.filter(c=>c.kind==='presentation request');
    assert.equal(enter.eventId,leave.eventId);
    assert.deepEqual([enter.sourceHandle,enter.targetHandle],['0x204000','0x205000']);
    assert.deepEqual(enter.property6Tuple,[0,1500,0]);assert.deepEqual(enter.property7Tuple,[0,1500,0]);
    assert.equal(enter.property14,true);
  }
  assert.ok(p.beam.selectedIndexOffsetJoins.every(j=>j.typedNameAuthenticated===false));
});

test('Sparkforged target-child clone retains the supplied original source and replaces the old recipient',()=>{
  assert.equal(p.actorRoles.fixtures.length,6);
  for(const f of p.actorRoles.fixtures){
    assert.equal(f.execution130,f.source);assert.equal(f.execution118,f.target);
    assert.notEqual(f.oldTarget,f.target);assert.notEqual(f.execution130,f.oldTarget);
    assert.deepEqual(f.actorComponents,['0x20b000','0x20d000']);
    assert.equal(f.origin224,1135);assert.deepEqual([f.parent190,f.parent194],[f.count,f.count]);
  }
  assert.deepEqual(p.actorRoles.relocations.map(r=>r.targetRva),['0x2fdb714','0x2fdb874','0x2fdd9dc','0x2f8f288']);
  assert.equal(p.fixtureContract.actorArrayFragmentOnly,true);
});

test('Sparkforged full64 registry and PPtr graph identify dynamic line assets and typed sprite scripts',()=>{
  assert.equal(p.assets.prefabs.length,4);assert.equal(p.assets.currentRuntimeLod,null);
  assert.deepEqual(p.assets.retainedLods,['_LOD3','_LOD4']);
  for(const prefab of p.assets.prefabs.filter(f=>f.join.kind==='beam')){
    assert.ok(prefab.join.registryValueHex.startsWith(prefab.join.fileKey));
    assert.equal(prefab.objects.filter(o=>o.type==='LineRenderer').length,1);
    assert.equal(prefab.objects.filter(o=>o.type==='Mesh'||o.type==='MeshFilter').length,0);
    const line=prefab.objects.find(o=>o.type==='LineRenderer').data;
    assert.equal(line.m_Parameters.widthMultiplier,2);assert.equal(line.m_Parameters.numCapVertices,0);
    assert.equal(line.m_UseWorldSpace,true);
  }
  assert.equal(p.assets.edges.length,13);assert.equal(Object.keys(p.assets.materials).length,3);
  assert.equal(Object.keys(p.assets.textures).length,3);
  for(const script of Object.values(p.assets.scripts)){
    assert.equal(script.propertyHash,script.componentOldTypeHash);
    assert.equal(script.scriptData.m_ClassName,'NcSpriteAnimation');
  }
  assert.equal(p.assets.sourceShaderIdentity.name,'S_Game_Effects/Additive');
});

test('Sparkforged original atlas UV indexing retains float32 row arithmetic',()=>{
  assert.deepEqual(p.sprite.uvFixtures.map(f=>f.offset),[
    [0,0.6666666269302368],[0.5,0.6666666269302368],
    [0,0.333333283662796],[0.5,0.333333283662796],
    [0,-5.960464477539063e-8],[0.5,-5.960464477539063e-8],
  ]);
  for(const f of p.sprite.uvFixtures)assert.deepEqual(f.scale,[0.5,0.3333333432674408]);
  assert.equal(p.sprite.meshUvPredicateFixtures.length,6);
  for(const f of p.sprite.meshUvPredicateFixtures){assert.deepEqual(f.returnValues,[0]);assert.equal(f.absentMeshQueries,1);}
});

test('Sparkforged original sprite delay, end behavior and native timer preserve distinct clock admissions',()=>{
  assert.equal(p.sprite.delayFixtures[0].events.length,0);
  assert.deepEqual(p.sprite.timerSequence.map(f=>f.after.lastIndex),[0,0,1,2,3,4,5,5,5,5]);
  assert.equal(p.sprite.timerSequence.at(-2).after.enabled,false);
  assert.deepEqual(p.sprite.jumpFixtures.map(f=>f.after.lastIndex),[5,0,0]);
  assert.deepEqual(p.sprite.jumpFixtures.map(f=>f.after.enabled),[true,false,false]);
  assert.deepEqual(p.sprite.nativeTimerFixtures.map(f=>f.elapsed),[1.0132789611816406e-6,0.06250101327896118,0.3750010132789612]);
  assert.ok(p.sprite.nativeTimerFixtures[0].start.elapsed>0);
});

test('Sparkforged original two-point ribbon preserves native vertex words and indices under prepared matrices',()=>{
  assert.equal(p.line.fixtures.length,6);
  assert.equal(p.line.icallRegistrations.find(r=>r.name==='UnityEngine.LineRenderer::BakeMesh').targetRva,'0x9656f8');
  for(const f of p.line.fixtures){
    const bytes=Buffer.from(f.vertexBytesHex,'hex');assert.equal(bytes.length,96);
    assert.equal(sha(bytes),f.vertexBytesSha256);assert.deepEqual(f.indices,[0,1,2,1,3,2]);
    assert.equal(Buffer.from(f.indexBytesHex,'hex').length,12);
    f.vertices.forEach((vertex,i)=>{
      assert.deepEqual(vertex.wordsU32,Array.from({length:6},(_,j)=>bytes.readUInt32LE(i*24+j*4)));
      assert.equal(vertex.colorU32,0xffffffff);
    });
  }
  const base=p.line.fixtures[0];assert.deepEqual(base.vertices.map(v=>v.uv),[[0,1],[0,0],[1,1],[1,0]]);
  assert.equal(base.vertices[0].position[1],0.500001847743988);
  assert.equal(base.vertices[2].position[1],0.5151481032371521);
  assert.match(p.line.preparedInputs.gradient,/white/);assert.match(p.line.preparedInputs.matrixAdmission,/not live/);
});

test('Sparkforged visual native code carriers retain hashes, bounds and explicit unexecuted publication limits',()=>{
  for(const section of [p.beam,p.actorRoles,p.sprite,p.line])for(const code of section.code){
    const bytes=Buffer.from(code.bytesHex,'hex');assert.equal(bytes.length,code.length);assert.equal(sha(bytes),code.sha256);
    if(code.fdeLength!==undefined)assert.equal(code.length,code.fdeLength);
  }
  const release=p.line.endpoints.freeAbiEvidence,releaseBytes=Buffer.from(release.bytesHex,'hex');
  assert.equal(releaseBytes.length,release.length);assert.equal(sha(releaseBytes),release.sha256);
  for(const f of p.line.fixtures)for(const event of f.events.filter(e=>e.kind==='free request')){
    assert.equal(event.allocatorHandleX0,'0x1');assert.equal(event.memoryX1,'0x40000000');
  }
  assert.equal(p.fixtureContract.nativePresentationService,false);assert.equal(p.fixtureContract.actualEngineCamera,false);
  assert.equal(p.fixtureContract.actualParticleSimulation,false);assert.match(p.limits.join(' '),/audio/);
});
