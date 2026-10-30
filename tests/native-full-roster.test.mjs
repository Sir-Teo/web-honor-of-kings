import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {createHash} from 'node:crypto';
const hash=b=>createHash('sha256').update(b).digest('hex');
const readUrl=async url=>readFile('public'+url);
const indexBytes=await readFile('public/assets/native/full-roster/index.json');
const index=JSON.parse(indexBytes);
const models=[];
for(const entry of index.models){const bytes=await readUrl(entry.url);assert.equal(hash(bytes),entry.sha256);models.push(JSON.parse(bytes));}

test('additional roster models retain exact source identities and independent renderer primitives',()=>{
 assert.deepEqual(models.map(m=>m.nativeHeroId),[105,106,109,110,112,114,117,118,123,129,152,153,167,174,184,193,537,538]);
 assert.equal(models.reduce((s,m)=>s+m.renderers.length,0),41);
 assert.equal(models.flatMap(m=>m.renderers).filter(r=>r.kind==='skinned').length,24);
 assert.equal(models.flatMap(m=>m.renderers).filter(r=>r.kind==='static').length,17);
 assert.deepEqual(models.find(m=>m.nativeHeroId===105).aliasConfigIds,[105,158,512,516,520,535,544,548,552]);
 assert.ok(models.every(m=>m.source.authoredLodSlots.includes(4)));
});

test('shared hierarchy remapping preserves separate bone lists, geometry and source visibility',async()=>{
 let inactive=0;
 for(const m of models){
  assert.equal(new Set(m.nodes.map(n=>n.fileKey+':'+n.id)).size,m.nodes.length);
  for(let i=0;i<m.nodes.length;i++){
   const n=m.nodes[i];assert.equal(typeof n.active,'boolean');assert.equal(n.active,!!n.sourceGameObject.rawValue);if(!n.active)inactive++;
   const seen=new Set([i]);let p=n.parent;while(p>=0){assert.ok(p<m.nodes.length&&!seen.has(p));seen.add(p);p=m.nodes[p].parent;}
  }
  for(const r of m.renderers){
   assert.equal(typeof r.enabled,'boolean');assert.equal(r.enabledSourceField,'m_Enabled');assert.ok(r.meshNode>=0&&r.meshNode<m.nodes.length);
   assert.equal(r.indices.length,r.submeshes.reduce((s,g)=>s+g.count,0));assert.equal(r.indices.length%3,0);
   assert.ok(r.indices.every(v=>Number.isInteger(v)&&v>=0&&v<r.positions.length/3));
   if(r.kind==='skinned'){
    const raw=await readFile(`public/assets/native/full-roster/${r.id}.rig.json`);const rig=JSON.parse(raw);assert.equal(hash(raw),r.sourceRigSha256);
    assert.deepEqual(r.positions,rig.positions);assert.deepEqual(r.indices,rig.indices);assert.deepEqual(r.skinIndices,rig.skinIndices);assert.deepEqual(r.skinWeights,rig.skinWeights);assert.deepEqual(r.bindPoses,rig.bindPoses);
    assert.equal(r.bindPoses.length,16*r.bones.length);assert.ok(r.bones.includes(r.rootBone));
    for(let i=0;i<r.bones.length;i++)assert.equal(m.nodes[r.bones[i]].id,rig.nodes[rig.bones[i]].id);
    for(let i=0;i<r.skinWeights.length;i+=4){assert.ok(Math.abs(r.skinWeights.slice(i,i+4).reduce((a,b)=>a+b,0)-1)<1e-6);for(let k=0;k<4;k++)assert.ok(r.skinIndices[i+k]>=0&&r.skinIndices[i+k]<r.bones.length);}
   }
  }
 }
 assert.equal(inactive,2,'Source hidden Garuda wing and Kaizer suit must not become visible by default');
});

test('source shader states distinguish multiplicative static primitives from body passes',()=>{
 let staticMaterials=0;
 for(const m of models)for(const r of m.renderers)for(const mat of r.materials){
  assert.ok(mat.shader.source.sha256);assert.ok(mat.shader.subshaders.length>0);
  if(r.kind==='static'){
   staticMaterials++;assert.equal(mat.shader.subshaders.length,1);const passes=mat.shader.subshaders[0].passes;assert.equal(passes.length,1);const s=passes[0].state;
   assert.equal(s.rtBlend0.srcBlend.val,0);assert.equal(s.rtBlend0.destBlend.val,3);assert.equal(s.zWrite.val,0);assert.equal(s.rtBlend0.colMask.val,14);
  }
 }
 assert.equal(staticMaterials,17);
});

test('all source clip data is exported while incomplete LOD/property bindings remain explicit',async()=>{
 let count=0,bound=0,properties=0,unbound=0;
 for(const m of models)for(const c of m.clips){
  count++;assert.ok(c.url&&!c.error);const bytes=await readUrl(c.url);assert.equal(hash(bytes),c.sha256);const clip=JSON.parse(bytes);
  assert.ok(c.animationOwner.rootNode>=0&&c.animationOwner.rootNode<m.nodes.length);
  assert.equal(m.nodes[c.animationOwner.rootNode].id,c.animationOwner.rootTransformId);
  assert.equal(c.supportedTransformBinding,!c.pathValidation.unboundTransformTracks.length&&!c.pathValidation.unresolvedTransformHashTracks);
  if(c.supportedTransformBinding)bound++;if(c.unsupportedPropertyTrackCount)properties++;if(c.pathValidation.unboundTransformTracks.length)unbound++;
  assert.equal(clip.times.length*3,clip.tracks.find(t=>t.width===3)?.values.length??clip.times.length*3);
 }
 assert.equal(count,296);assert.equal(bound,205);assert.equal(properties,44);assert.ok(unbound>0,'Missing native LOD channels must remain qualified');
});
