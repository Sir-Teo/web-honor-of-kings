import test from'node:test';import assert from'node:assert/strict';import fs from'node:fs';import crypto from'node:crypto';import{build}from'esbuild';
const b=await build({stdin:{contents:"export*from'./src/native-particle-age-initial-stage';export*from'./src/native-particle-stream-subset';export*from'./src/native-angela-s3-particle-stage-profile';",resolveDir:process.cwd()},bundle:true,write:false,format:'esm',platform:'node'});
const api=await import('data:text/javascript;base64,'+Buffer.from(b.outputFiles[0].text).toString('base64'));
const hash=b=>crypto.createHash('sha256').update(b).digest('hex');const ref=api.NATIVE_ANGELA_S3_PARTICLE_TRANSFORM_PROOF;const bytes=fs.readFileSync('public'+ref.url),p=JSON.parse(bytes);
const code=name=>p.code.find(c=>c.name===name).assembly;
test('native event scaling and independent rootScale map to exact unboxed managed Info fields',()=>{
 assert.equal(hash(bytes),ref.sha256);
 for(const c of p.code)assert.equal(hash(Buffer.from(c.bytesHex,'hex')),c.sha256);
 assert.ok(code('template scaling20 to Info ac').includes('2c89048: add x3, x0, #0x10c'));
 assert.ok(code('template scaling20 to Info ac').includes('2c89074: add x8, x22, #0xac'));
 assert.ok(code('template rootScale69 to Info d0').includes('2c89b60: add x3, x0, #0x118'));
 assert.ok(code('template rootScale69 to Info d0').includes('2c89b8c: add x8, x22, #0xd0'));
 assert.equal(p.managedInfo.selectedFields.scaling.ageWrapperOffset,'0x1fc');
 assert.equal(p.managedInfo.selectedFields.rootScale.ageWrapperOffset,'0x220');
 assert.equal(p.selectedEvent.rootScaleSerialized,false);assert.deepEqual(p.templateFactory.omittedDefaults.rootScale,[1,1,1]);assert.equal(p.templateFactory.admitted,true);assert.equal(p.admitted.resolvedRootScale,false);
 assert.ok(p.managedPointerSlots.find(s=>s.slotRva==='0xec3b5b8').registeredMethods.some(m=>m.name==='set_startSize'));
});
test('AGE initial stage uses scaling x for size and localScale, y for lifetime and z for speed',()=>{
 const s=api.NATIVE_ANGELA_S3_FRESH_AGE_STAGE;
 const r=api.nativeParticleAgeInitialStage({startSize:s.inputStartSize,startLifetime:s.inputStartLifetime,startSpeed:s.inputStartSpeed,localScale:s.inputChildLocalScale,scaling:s.scaling});
 assert.equal(r.startSize,s.stageStartSize);assert.equal(r.startSize,17.600000381469727);assert.equal(r.startLifetime,24);assert.equal(r.startSpeed,0);assert.deepEqual(r.localScale,s.stageChildLocalScale);assert.equal(r.finalParticleOrDrawState,false);
 const different=api.nativeParticleAgeInitialStage({startSize:11,startLifetime:15,startSpeed:2,localScale:[1,2,3],scaling:[2,3,4]});
 assert.equal(different.startSize,22);assert.equal(different.startLifetime,45);assert.equal(different.startSpeed,8);assert.deepEqual(different.localScale,[2,4,6]);
 assert.throws(()=>api.nativeParticleAgeInitialStage({startSize:NaN,startLifetime:1,startSpeed:0,localScale:[1,1,1],scaling:[1,1,1]}),/Finite/);
});
test('host-executed source scalingMode2 cache strips scale basis but retains parent-scaled node translation',()=>{
 const [base,child,parent]=p.conditionalTransformCache.fixtures;
 assert.deepEqual(child.cachedMatrix3cColumnMajor,base.cachedMatrix3cColumnMajor);
 assert.deepEqual(parent.cachedMatrix3cColumnMajor.slice(0,12),base.cachedMatrix3cColumnMajor.slice(0,12));
 assert.deepEqual(parent.cachedMatrix3cColumnMajor.slice(12),[0,1.6160000562667847,.8159999847412109,1]);
 for(const f of [base,child,parent]){
  assert.deepEqual(f.cachedParticleScale154,[1,1,1]);assert.equal(f.finalDrawMatrixAdmitted,false);
  assert.equal(f.cachedMatrix3cColumnMajor[6],1.0000001192092896);
 }
 assert.equal(p.admitted.finalMeshInstanceMatrix,false);assert.equal(p.admitted.finalMeshColor0,false);assert.equal(p.admitted.activeNativeLODOrParticle,false);
});

test('selected alignment2 uses emitter quaternion basis and preserves conditional packed color with absent mesh colors',()=>{
 const f=api.NATIVE_ANGELA_S3_CONDITIONAL_ALIGNMENT2_FIXTURE;
 assert.deepEqual(f.cachedWorldQuaternion7c,[.7071068286895752,0,0,.7071068286895752].map((v,i)=>i===1||i===2?-0:v));
 assert.equal(f.conditionalInstanceMatrixColumnMajor[6],17.60000228881836);
 assert.equal(f.conditionalInstanceMatrixColumnMajor[9],-17.60000228881836);
 assert.equal(f.conditionalInstanceMatrixColumnMajor[13],1.0099999904632568);
 assert.deepEqual(f.hostMode4WhiteMeshColorOutputRgba,[255,234,223,198]);
 assert.equal(p.meshColorStage.missingMeshColorFallbackWord,'0xffffffff');
 const input=JSON.parse(fs.readFileSync('public'+p.dependencies.authoredInputs.url));
 const c=input.preparedMeshSubset.constantInitialInputs.startColor.maxColor;
 assert.deepEqual(api.nativeParticleConstantColorBytes([c.r,c.g,c.b,c.a]),f.hostMode4WhiteMeshColorOutputRgba);
 assert.equal(p.alignmentDispatch.jumpTableBytesHex,'00010206');assert.equal(p.alignmentDispatch.selectedRawAlignment,2);
 assert.ok(code('mesh packed color multiply').includes('1a930c0: str w9, [x16, #0x1c]'));
 assert.ok(code('mode4 alignment dispatch').includes('1a6fac8: b #0x1a872bc'));
 assert.equal(f.finalDrawMatrixAdmitted,false);
});

test('ordinary CPU callbacks pass captured identity through actual GLES matrix state and named GL upload',()=>{
 const d=p.drawBridge;
 assert.deepEqual(d.cpuDrawMatrixCapturedColumns,[1,0,0,0,0,1,0,0,0,0,1,0,0,0,0,1]);
 assert.equal(parseInt(d.glesDispatchBaseOffset)+parseInt(d.namedGlMatrixDispatchOffset),parseInt(d.glesMatrixGlDispatchPointerOffset));
 assert.ok(code('particle ordinary draw sets matrix').includes('15e0500: add x1, x1, #0xb80'));
 assert.ok(code('device common draw-matrix dispatch').includes('1030a50: ldr x8, [x8, #0x128]'));
 assert.ok(code('GLES stores draw matrix').includes('11f3978: mov w10, #0x1d94'));
 assert.ok(code('named GL matrix loader').includes('11ef784: str x8, [x19, #0x198]'));
 assert.ok(code('GLES direct matrix upload').includes('11fd2f4: mov x3, x20'));
 assert.equal(d.uploadCount,1);assert.equal(d.uploadTranspose,false);
 assert.equal(d.uniformNameToLocationRowBindingAdmitted,true);assert.equal(d.drawObjectToWorldUpload.matrix,'identity');assert.equal(d.drawObjectToWorldUpload.actualDrawObserved,false);
 const dep=p.dependencies.objectMatrixBinding;assert.equal(hash(fs.readFileSync('public'+dep.url)),dep.sha256);
});

test('AGE stage consumes a lazy once-established multiplier cache without claiming an observed birth',()=>{
 const c=p.upstreamCachedInitialState;
 assert.equal(c.cacheInitialStateValidFlagOffset,'0x8');assert.equal(c.firstInitializationIsLazy,true);
 assert.ok(code('cache lazy initial-state getter').includes('7b5e158: ldrb w8, [x0, #8]'));
 assert.ok(code('cache initial-state flag completion').includes('7b5dffc: strb w8, [x19, #8]'));
 for(const name of ['get_startSizeMultiplier','get_startLifetimeMultiplier','get_startSpeedMultiplier'])assert.ok(p.managedPointerSlots.some(s=>s.registeredMethods.some(m=>m.name===name)));
 assert.equal(p.admitted.activeNativeLODOrParticle,false);assert.equal(p.admitted.finalMeshInstanceMatrix,false);
});

test('uninitialized encoded MethodInfo still binds the source default post-scaling Play handler without invocation',()=>{
 const h=p.defaultPostScalingPlay,v=BigInt(h.capturedEncodedValue);
 assert.equal(Number((v>>29n)&7n),3);assert.equal(Number((v>>1n)&0xfffffffn),240962);
 assert.equal(h.methodName,'Global_PlayAllParticles');assert.equal(h.declaringTypeDefinitionIndex,43319);
 assert.equal(hash(Buffer.from(h.methodRowHex,'hex')),h.methodRowSha256);
 assert.equal(h.registrationEvent,2);assert.equal(h.sourceDefaultHandlerBindingAdmitted,true);
 assert.equal(h.runtimeInitializedMethodPointerObserved,false);assert.equal(h.currentParticleBirthObserved,false);
 assert.ok(code('HOK event2 invoked after scaling').includes('5c2a430: mov w1, #2'));
});
test('retained downgrade script association excludes main particle only at authored source level',()=>{
 const s=JSON.parse(fs.readFileSync('public/reference/native-projectiles/angela-s3-downgrade-script.json'));
 assert.equal(s.script.catalogMonoScriptCount,5419);assert.equal(s.script.uniquePropertiesHashMatch,true);
 assert.equal(s.script.matches[0].className,'DowngradeSetting');assert.deepEqual(s.script.metadataImages,['Scripts.Plugins.dll']);
 const h=Object.values(s.script.source.data.m_PropertiesHash);assert.equal(Buffer.from(h).toString('hex'),s.component.serializedTypeHash);
 assert.deepEqual(s.authoredDowngradeParticleIdentities,['3b588b958961f619:8171162631153087830']);
 assert.equal(s.registeredFields.particleListOffset,'0x30');assert.equal(s.conditionalSourceCanDowngradeMain,false);assert.equal(s.authoredMainInDowngradeList,false);assert.equal(s.mainCanDowngradeAtRuntime,null);assert.equal(s.external.engineVirtualContextRemapProved,false);
});

test('exact source main particle plays after setup under either downgrade flag',()=>{
 assert.equal(api.nativePooledParticlePlayDecision(false,false),'play');assert.equal(api.nativePooledParticlePlayDecision(true,false),'play');
 assert.equal(api.nativePooledParticlePlayDecision(false,true),'play');assert.equal(api.nativePooledParticlePlayDecision(true,true),'stop');
 assert.equal(p.defaultPostScalingPlay.conditionalMainPlaybackDecision.sourceCanDowngrade,false);
 assert.equal(p.defaultPostScalingPlay.conditionalMainPlaybackDecision.actualCacheValueObserved,false);
 const dep=p.dependencies.downgradeScript;assert.equal(hash(fs.readFileSync('public'+dep.url)),dep.sha256);
});
