import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
const read=p=>readFileSync(new URL(`../${p}`,import.meta.url));
const policy=JSON.parse(read('public/reference/native-lighting/shader-globals.json'));
const candidatesRaw=read('public/reference/native-lighting/render-setting-candidates.json');
const candidates=JSON.parse(candidatesRaw);
const code=name=>policy.code.find(c=>c.name===name).assembly.map(x=>x.instruction);
const field=(type,name)=>policy.registeredFields.find(t=>t.name===type).fields.find(f=>f.name===name);

test('body-global reset evidence binds distinct typed static IDs and the named shader strings',()=>{
  assert.equal(field('MaterialSystem','g_ExposureScale').offset,0x6c);
  assert.equal(field('ShaderIDVars','g_ColorMatrix').offset,0x27c);
  assert.deepEqual(policy.literalBindings.map(x=>x.text),['g_ExposureScale','g_ColorMatrix']);
  assert.deepEqual(policy.classBindings.map(x=>x.className),['MaterialSystem','ShaderIDVars','Matrix4x4']);
  for(const name of ['MaterialSystem.ResetGlobalConstants.direct','MaterialSystem.ResetGlobalConstants.commandBuffer']){
    const instructions=code(name);assert.ok(instructions.includes('fmov s3, #-1.00000000'));
    assert.ok(instructions.some(x=>/ldr w[01], \[x8, #0x6c\]/.test(x)));
    assert.ok(instructions.some(x=>/ldr w[01], \[x8, #0x27c\]/.test(x)));
  }
  assert.deepEqual(policy.reset.g_ExposureScale,[0,0,0,-1]);
  assert.deepEqual(policy.reset.g_ColorMatrixColumnMajor,[1,0,0,0,0,1,0,0,0,0,1,0,0,0,0,-1]);
});

test('ordinary setter mode uses Yarp colorspace and renderer enums with source unit conversion',()=>{
  const colors=policy.enums.find(e=>e.name==='YAColorSpace').values;
  assert.deepEqual(colors.map(x=>[x.name,x.value]),[['Gamma',0],['Linear',1]]);
  assert.equal(policy.enums.find(e=>e.name==='RendererType').values.find(x=>x.name==='JuNeiHDD').value,2);
  assert.equal(field('CommonSetting','ColorSpaceMode').offset,0x30);
  assert.equal(field('CameraData','m_renderer').offset,0x11c);
  assert.equal(field('ExposureSetting','ExposureValue').offset,0x34);
  assert.equal(policy.exp2fImport[0].symbol,'exp2f');assert.equal(policy.exp2fImport[0].slotRva,'0xe863c48');
  const instructions=code('MaterialSystem.SetupExposure');
  for(const op of ['ldr w8, [x0, #0x30]','ldr w8, [x20, #0x11c]','cmp w8, #2','fmov s10, #-1.00000000','str s10, [sp, #0x3c]'])assert.ok(instructions.includes(op),op);
  assert.ok(policy.code.every(c=>c.liveCodeMatchesSource));
});

test('typed serialized candidates retain Gamma/EV0 without claiming active battle configuration',()=>{
  assert.equal(createHash('sha256').update(candidatesRaw).digest('hex'),policy.serializedCandidates.sha256);
  const common=candidates.objects.filter(x=>x.script==='CommonSetting');
  const exposure=candidates.objects.filter(x=>x.script==='ExposureSetting');
  assert.equal(common.length,6);assert.equal(exposure.length,7);
  for(const x of common){assert.equal(x.data.ColorSpaceMode,0);assert.equal(x.data.activate,0);assert.ok(x.owner.pathId);assert.match(x.sourceSha256,/^[a-f0-9]{64}$/);}
  for(const x of exposure){assert.equal(x.data.Mode,0);assert.equal(x.data.ExposureValue,0);assert.deepEqual(x.data.LegacyExposureColor,{r:1,g:1,b:1,a:1});}
  assert.equal(policy.serializedCandidates.activeBattleSelectionBound,false);
});

test('plain body program uses mode sentinels rather than a fabricated matrix multiply',()=>{
  const glsl=read('public/assets/native/heroes/shader-programs/6da128789fa09866-9-blob6.glsl').toString();
  assert.match(glsl,/0\.0<hlslcc_mtx4x4g_ColorMatrix\[3\]\.w/);
  assert.match(glsl,/1\.0>=g_ExposureScale\.w/);
  assert.equal(policy.reset.g_ColorMatrixColumnMajor[15]>0,false);
  assert.ok(policy.callers.some(x=>x.slot==='0xec75138'&&x.methods.some(m=>m[0]==='YARenderPipeline'&&m[1]==='RenderInternal')));
  assert.ok(policy.callers.some(x=>x.slot==='0xec75140'&&x.methods.some(m=>m[0]==='JuNeiRenderer'&&m[1]==='OnRender')));
});

test('fallback getter creates requested typed components while retaining unobserved merge boundaries',()=>{
  assert.deepEqual(policy.genericGetterBindings.map(b=>[b.metadataMethodName,b.genericArgumentName,b.genericArgumentTypeDefinition]),[
    ['GetSetting','CommonSetting',46228],['GetSetting','ExposureSetting',46236],
  ]);
  const getter=code('YARenderSettings.GetSettingType');
  assert.ok(getter.includes('ldr x0, [x20, #0x28]'));
  assert.ok(getter.includes('ldr x8, [x8, #0xf98]')); // exact registered GameObject.AddComponent slot
  assert.ok(getter.includes('mov x1, x19')); // preserves requested Type
  const world=code('WorldData.get_renderSettingsVolume');
  assert.ok(world.includes('ldr x8, [x8, #0x548]')); // temp volume getter
  assert.ok(world.includes('str x0, [x19, #0x50]'));
  const reset=code('YARenderSettings.Reset');
  assert.ok(reset.includes('ldr x8, [x8, #0x4e0]')); // separate default settings getter
  assert.ok(reset.includes('fmov s0, #1.00000000'));
  assert.match(policy.fallbackSemantics.unresolved,/pool reuse/);
});

test('compact probe profile is generated from the retained proof and never admits an active world',async()=>{
  const {build}=await import('esbuild');
  const bundle=await build({entryPoints:['src/native-body-output-profile.ts'],bundle:true,write:false,format:'esm',platform:'node'});
  const {NATIVE_BODY_OUTPUT_PROFILE:p}=await import(`data:text/javascript;base64,${Buffer.from(bundle.outputFiles[0].text).toString('base64')}`);
  assert.deepEqual(p.reset.exposureScale,policy.reset.g_ExposureScale);
  assert.deepEqual(p.reset.colorMatrixColumnMajor,policy.reset.g_ColorMatrixColumnMajor);
  assert.deepEqual(p.modes,{gamma:-1,linear:1,linearJuNeiHdd:3});
  assert.equal(p.proof.url,'/reference/native-lighting/shader-globals.json');
  assert.equal(p.proof.sha256,createHash('sha256').update(read('public/reference/native-lighting/shader-globals.json')).digest('hex'));
  assert.match(p.scope,/remain unbound/);
});
