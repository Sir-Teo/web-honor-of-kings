import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
const root=new URL('../',import.meta.url);
const read=url=>readFileSync(new URL('public'+url,root));
const hash=b=>createHash('sha256').update(b).digest('hex');
const proof=JSON.parse(read('/reference/native-projectiles/angela-s1-fly-admission.json'));

test('all five original children retain exact base fly resource and independent condition producers',()=>{
  for(const s of Object.values(proof.source))assert.equal(hash(read(s.url)),s.sha256);
  const graph=JSON.parse(read(proof.source.graph.url));
  assert.equal(proof.branches.length,5);
  for(const [i,b]of proof.branches.entries()){
    const p=graph.programs.find(p=>p.key===b.programKey);
    assert.equal(p.sourceSha256,b.sourceSha256);
    assert.deepEqual(p.tracks.find(t=>t.index===b.flyTrack.index),b.flyTrack);
    assert.equal(b.flyTrack.index,[4,8,7,8,8][i]);
    assert.equal(b.flyTrack.kind,11);
    assert.deepEqual(b.flyTrack.skinOrAvatarIds,[14211]);
    assert.deepEqual(b.flyTrack.events[0].properties.find(p=>p.name==='resourceName').value,'prefab_skill_effects/hero_skill_effects/142_caiwenji/meilin_fly_spell01');
    assert.equal(b.default14200FlyAdmitted,true);
    if(i===0){assert.equal(b.conditionProducer,null);assert.deepEqual(b.flyTrack.conditions,[]);continue;}
    const t=b.conditionProducer.track;
    assert.deepEqual(t,p.tracks.find(q=>q.index===t.index));
    assert.equal(t.kind,0);assert.equal(t.events[0].startMs,0);
    assert.deepEqual(b.flyTrack.conditions,[{id:t.index,value:false}]);
    assert.deepEqual(Object.fromEntries(t.events[0].properties.map(p=>[p.name,p.value])),{targetId:0,bSelectSkinID:true,skinIDs:[14206,14210]});
    assert.equal(b.conditionProducer.default14200Result,false);
  }
});

test('miss polarity is distinct from kind11 inversion and checked against exact native instructions/default stores',()=>{
  for(const c of proof.native.captures){
    assert.equal(hash(Buffer.from(c.bytesHex,'hex')),c.sha256);
    assert.equal(c.sha256,c.receipt.sha256);
    assert.equal(c.runtimeEqualsRetainedLiveCode,true);
  }
  const helper=proof.native.captures.find(c=>c.name==='filter-skin-helper').assembly;
  for(const instruction of [
    '2c57ba8: cmn w0, #1','2c57bac: cset w21, eq',
    '2c57cb0: mov w20, wzr','2c57cfc: cbz w8, #0x2c57d3c',
    '2c57d3c: orr w8, w21, w20','2c57d40: tbnz w8, #0, #0x2c57d08',
    '2c57d08: strb wzr, [x19, #0x2e]',
  ])assert.ok(helper.includes(instruction),instruction);
  const constructor=proof.native.captures.find(c=>c.name==='filter-skin-defaults').assembly;
  assert.ok(constructor.includes('3da20c4: add x8, x19, #0x113'));
  assert.ok(constructor.includes('3da20d4: stp q0, q0, [x8]'));
  const members=proof.native.captures.find(c=>c.name==='filter-skin-membership-code').assembly;
  assert.ok(members.includes('3603e24: mov w0, #-1'));
  for(const f of proof.fixtures){
    assert.equal(f.membershipIndex,f.skinIDs.indexOf(f.effectiveKey));
    assert.equal(f.skinMiss,f.membershipIndex===-1);
    assert.equal(f.clearsResult,f.skinMiss||f.avatarMiss);
  }
  assert.equal(proof.fixtures.find(f=>f.effectiveKey===14200).clearsResult,true);
  assert.equal(proof.fixtures.find(f=>f.effectiveKey===14206).clearsResult,false);
});

test('LOD4 authored caller inputs are tied to exact source objects without claiming final particle streams',()=>{
  const a=proof.lod4AuthoredInputs;
  assert.equal(hash(read(a.manifest.url)),a.manifest.sha256);
  const manifest=JSON.parse(read(a.manifest.url));
  const prefab=manifest.prefabs.find(p=>p.registry.suffix==='_LOD4');
  const particle=prefab.objects.find(o=>o.pathId===a.particleIdentity.pathId);
  const initial=particle.data.InitialModule;
  assert.deepEqual(a.startColor,initial.startColor.maxColor);
  assert.equal(a.startSize,initial.startSize.scalar);
  assert.equal(a.startColorMode,0);assert.equal(a.startSizeMode,0);assert.equal(a.size3D,false);
  assert.deepEqual(a.transforms,prefab.objects.filter(o=>o.type==='Transform'));
  for(const t of a.transforms)assert.deepEqual(t.data.m_LocalScale,{x:1,y:1,z:1});
  assert.match(a.qualification,/gradient/);
  assert.match(proof.scope,/Not observed active cast/);
});
