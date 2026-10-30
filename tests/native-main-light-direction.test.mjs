import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
import {build} from 'esbuild';
const raw=readFileSync(new URL('../public/reference/native-lighting/main-light-direction.json',import.meta.url));
const p=JSON.parse(raw);
const code=name=>p.code.find(c=>c.name===name).assembly.map(x=>x.instruction);
const f32bits=value=>{const b=Buffer.alloc(4);b.writeFloatLE(value);return b.readUInt32LE();};

test('authored HIGH light preserves exact owner and ancestor DOM bytes with world R1 semantics',()=>{
  assert.deepEqual(p.artistDom.hierarchy.map(x=>x.name),['Artist','Directional Light']);
  assert.ok(p.artistDom.lightComponents.includes('CustomLighting'));
  const [artist,light]=p.artistDom.hierarchy.map(x=>x.transform.attributes);
  assert.deepEqual(artist.R1.littleEndianInt32View,[0,0,0,1000000]);
  assert.deepEqual(artist.S.littleEndianInt32View,[1000,1000,1000]);
  assert.equal(light.R,undefined);
  assert.deepEqual(light.R1.littleEndianInt32View,p.R1Binding.rawQuaternion);
  assert.equal(light.R1.rawHex,'ab210400ab0c0b008806f8ff0384faff');
  assert.match(p.R1Binding.setter,/set_rotation \(world\)/);
  const bind=slot=>p.pointerBindings.find(x=>x.slotRva===slot).targetRva;
  assert.equal(bind('0xec347a8'),'0xbedc0f0');
  assert.equal(bind('0xe9da730'),'0x5d94ee8');
  assert.equal(p.R1Binding.text,'R1');assert.equal(p.R1Binding.literalIndex,41959);
  const create=p.code.find(c=>c.name==='StreamSceneLoader.CreateGameObjectSelf.parentBeforeDeserialize').assembly;
  assert.ok(create.some(x=>x.rva==='0x5b665b4'&&x.instruction==='blr x8'));
  assert.ok(create.some(x=>x.rva==='0x5b66610'&&x.instruction==='blr x8'));
});

test('fixed quaternion uses native float32 scaling and native world setter normalization',()=>{
  assert.equal(p.R1Binding.scalarMultiplierBits,'0x358637bd');
  const f=p.arithmetic.fixtures.find(f=>f.name==='authored');
  assert.deepEqual(f.decodedBits,p.R1Binding.rawQuaternion.map(x=>f32bits(Math.fround(Math.fround(x)*p.R1Binding.scalarMultiplier))));
  assert.notDeepEqual(f.decodedBits,f.normalizedBits,'native setter normalization must not be skipped');
  assert.deepEqual(f.normalizedBits,f.getterWorldBits,'source identity parent preserves normalized world rotation');
  const setter=code('Transform.SetWorldRotation.normalize');
  assert.ok(setter.includes('fsqrt v2.4s, v1.4s'));
  assert.ok(setter.includes('fdiv v0.4s, v0.4s, v2.4s'));
  assert.ok(setter.includes('bif v0.16b, v2.16b, v1.16b'));
  assert.ok(p.code.every(x=>x.passiveVerification.sourceBytesEqual));
});

test('native icall registration proves the name/function pair rather than guessing a nearby native body',()=>{
  assert.equal(p.nativeIcall.name,'UnityEngine.Transform::set_rotation_Injected');
  assert.equal(p.nativeIcall.count,3850);assert.equal(p.nativeIcall.index,2850);
  assert.equal(p.nativeIcall.targetRva,'0x9c7ab0');
  assert.equal(parseInt(p.nativeIcall.nameArrayRva)+2850*8,parseInt(p.nativeIcall.nameCellRva));
  assert.equal(parseInt(p.nativeIcall.functionArrayRva)+2850*8,parseInt(p.nativeIcall.functionCellRva));
  const registration=code('UnityEngineCoreModule.icallRegistration');
  for(const instruction of ['cmp x21, #0xf0a','ldr x19, [x22, x8]','ldr x20, [x25, x8]'])assert.ok(registration.includes(instruction));
});

test('authored negative-forward fixture reaches the exact named global without scale or extra parent rotation',()=>{
  assert.equal(p.shaderNameBinding.value,'_MainLightDir');assert.equal(p.shaderNameBinding.fieldOffset,'0x290');
  assert.equal(p.shaderNameBinding.literalIndex,67750);
  assert.deepEqual(p.arithmetic.authoredMainLightDir,[0.8035510778427124,0.5622569918632507,0.19537901878356934,0]);
  assert.ok(Math.abs(Math.hypot(...p.arithmetic.authoredMainLightDir.slice(0,3))-1)<1e-6);
  for(const fixture of p.arithmetic.fixtures.filter(x=>x.name!=='authored')){
    assert.equal(fixture.negativeForwardBits[0],0x80000000);assert.equal(fixture.negativeForwardBits[1],0x80000000);assert.equal(fixture.negativeForward[2],-1);
  }
  const setter=code('CustomLighting.SetLighting.direction');
  for(const op of ['fneg s0, s0','fneg s1, s1','fneg s2, s2','movi d3, #0000000000000000'])assert.ok(setter.includes(op));
  assert.ok(p.limits.some(x=>x.includes('own scale does not enter')));
  assert.ok(p.limits.some(x=>x.includes('not an observed battle')));
});

test('compact direction profile carries the exact source digest and selected-world qualification',async()=>{
  const bundle=await build({entryPoints:['src/native-hero-light-direction-profile.ts'],bundle:true,write:false,format:'esm',platform:'node'});
  const {NATIVE_HERO_LIGHT_DIRECTION_PROFILE:f}=await import(`data:text/javascript;base64,${Buffer.from(bundle.outputFiles[0].text).toString('base64')}`);
  assert.deepEqual(f.authoredHigh.mainLightDir,p.arithmetic.authoredMainLightDir.slice(0,3));
  assert.deepEqual(f.authoredHigh.mainLightDirVector4,p.arithmetic.authoredMainLightDir);
  assert.equal(f.proof.sha256,createHash('sha256').update(raw).digest('hex'));
  assert.equal(f.proof.url,'/reference/native-lighting/main-light-direction.json');
  assert.match(f.scope,/Final selected battle light.*remain unbound/);
});
