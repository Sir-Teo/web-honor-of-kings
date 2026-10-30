import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
const base=new URL('../public/',import.meta.url);
const read=p=>readFileSync(new URL(p.replace(/^\//,''),base));
const hash=b=>createHash('sha256').update(b).digest('hex');
const p=JSON.parse(read('/reference/native-projectiles/angela-s1-particle-color.json'));
test('only active ColorModule keys contribute; all min/max RGB and alpha keys are1',()=>{
  const m=JSON.parse(read(p.source.manifestUrl));assert.equal(hash(read(p.source.manifestUrl)),p.source.manifestSha256);
  const prefab=m.prefabs.find(x=>x.registry.suffix==='_LOD4');
  const source=prefab.objects.find(o=>o.pathId===p.source.particlePathId).data;
  assert.equal(source.ColorModule.enabled,true);assert.equal(source.ColorModule.gradient.minMaxState,1);
  for(const [name,g]of Object.entries(p.colorOverLifetime.gradients)){
    const native=source.ColorModule.gradient[name];
    assert.equal(g.activeColors.length,native.m_NumColorKeys);assert.equal(g.activeAlphas.length,native.m_NumAlphaKeys);
    for(let k=0;k<g.activeColors.length;k++){
      assert.deepEqual(g.activeColors[k],{timeRaw:native[`ctime${k}`],rgb:['r','g','b'].map(c=>native[`key${k}`][c])});
      assert.deepEqual(g.activeColors[k].rgb,[1,1,1]);
    }
    for(let k=0;k<g.activeAlphas.length;k++)assert.deepEqual(g.activeAlphas[k],{timeRaw:native[`atime${k}`],alpha:1});
    assert.equal(native.key2.a,0);assert.equal(g.alphaKeyCount,2);
    assert.deepEqual(g.constantRgba,[1,1,1,1]);
  }
  assert.deepEqual(p.colorOverLifetime.constantMultiplierRgba,[1,1,1,1]);
  assert.equal(p.window.particleAgeEndMs/(source.InitialModule.startLifetime.scalar*1000),p.window.normalizedAgeEnd);
});
test('serialized startColor is exact float32 and final GPU quantization stays unbound',()=>{
  const b=Buffer.from(p.startColor.serializedBytesHex,'hex');assert.equal(b.length,16);
  assert.deepEqual([0,4,8,12].map(i=>b.readFloatLE(i)),p.startColor.rgbaFloat32);
  assert.equal(p.startColor.objectRelativeByteOffset,232);
  assert.equal(p.packingBoundary.nativeParticleStreamQuantization,null);
  assert.match(p.packingBoundary.unresolved,/Do not silently replace/);
  const setter=p.code.find(c=>c.name==='Particle managed startColor setter');
  assert.deepEqual(setter.assembly,['bf55864: str w1, [x0, #0x60]','bf55868: ret ']);
  for(const c of p.code)assert.equal(hash(Buffer.from(c.bytesHex,'hex')),c.sha256);
});
test('generated caller profile pins source admissions and keeps native stream packing disabled',()=>{
  const source=readFileSync(new URL('../src/native-projectile-particle-input-profile.ts',import.meta.url),'utf8');
  const profile=JSON.parse(source.match(/ = (.*) as const;/)[1]);
  assert.equal(profile.proofSha256,hash(read(profile.proofUrl)));
  assert.equal(profile.flyAdmissionProofSha256,hash(read(profile.flyAdmissionProofUrl)));
  assert.equal(profile.nativeStreamPackingAdmitted,false);
  assert.equal(profile.allFiveBaseFlyAdmitted,true);
  assert.equal(profile.flyTracks.length,5);
  assert.deepEqual(profile.startColorRgba,p.startColor.rgbaFloat32);
  const m=JSON.parse(read(p.source.manifestUrl));const prefab=m.prefabs.find(x=>x.registry.suffix==='_LOD4');
  const particle=prefab.objects.find(o=>o.pathId===p.source.particlePathId);
  assert.equal(profile.startSize,particle.data.InitialModule.startSize.scalar);
  for(const t of [profile.rootTransform,profile.particleTransform]){
    const source=prefab.objects.find(o=>o.pathId===t.pathId);
    assert.deepEqual(t.position,source.data.m_LocalPosition);
    assert.deepEqual(t.rotation,source.data.m_LocalRotation);
    assert.deepEqual(t.scale,source.data.m_LocalScale);
  }
});
