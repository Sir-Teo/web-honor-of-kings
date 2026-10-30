import test from 'node:test';import assert from 'node:assert/strict';import{readFile}from'node:fs/promises';import{createHash}from'node:crypto';import{build}from'esbuild';
const bytes=await readFile('public/reference/native-projectiles/angela-s1-stretched-geometry.json'),proof=JSON.parse(bytes);
const b=await build({entryPoints:['src/native-angela-s1-stretched-geometry.ts','src/native-particle-float32.ts'],bundle:true,write:false,platform:'node',format:'esm',outdir:'out'});
const load=async name=>import(`data:text/javascript;base64,${Buffer.from(b.outputFiles.find(x=>x.path.endsWith(name+'.js')).text).toString('base64')}`);
const api=await load('native-angela-s1-stretched-geometry'),arith=await load('native-particle-float32');
const chosen={preparedIdentityWorkingFrame:true,nativeSizeClampInactive:true,rawParticleGuard3c8:0};
const same=(a,b,label)=>{assert.equal(a.length,b.length);for(let i=0;i<a.length;i++)assert.ok(a[i]===b[i],`${label}[${i}] ${a[i]} != ${b[i]}`);};
test('prepared geometry exactly matches original complete simple mode1 writer fixtures',()=>{
 assert.equal(proof.fixtures.length,9);
 for(const fixture of proof.fixtures){const o=api.prepareNativeAngelaS1StretchedGeometry({...fixture.inputs,...chosen},'unity-native');
  same(o.head,fixture.head,'head');same(o.tail,fixture.tail,'tail');same(o.halfWidth,fixture.halfWidth,'width');same(o.positions,fixture.positions.flat(),'positions');
  assert.equal(o.proof.sha256,createHash('sha256').update(bytes).digest('hex'));assert.equal(o.selectedCameraPreparationAdmitted,false);assert.equal(o.particleSimulation,false);
 }
});
test('source shape preserves12cutout positions and exact estimate rather than square corners',()=>{
 const f=proof.fixtures[0],o=api.prepareNativeAngelaS1StretchedGeometry({...f.inputs,...chosen},'unity-native');
 assert.equal(o.positions.length,36);assert.equal(o.tail[0],1.0219961404800415);assert.notEqual(o.tail[0],Math.fround(Math.fround(.85)*Math.fround(1.2)));
 same([...o.positions.slice(0,3)],[.007984344847500324,-.17929686605930328,2],'first cutout vertex');
 same(o.positions,api.nativeParticleMode1CutoutPositions(f,'unity-native'),'standalone final source stage');
});
test('reflection is applied after all native geometry arithmetic',()=>{
 const f=proof.fixtures[3],a=api.prepareNativeAngelaS1StretchedGeometry({...f.inputs,...chosen},'unity-native'),r=api.prepareNativeAngelaS1StretchedGeometry({...f.inputs,...chosen},'reflected-x');
 for(let i=0;i<a.positions.length;i++)assert.equal(r.positions[i],i%3===0?-a.positions[i]:a.positions[i]);
});
test('unsupported frame, clipping, guard or missing input cannot silently become a source-world claim',()=>{
 const f=proof.fixtures[0];for(const change of[{preparedIdentityWorkingFrame:false},{nativeSizeClampInactive:false},{rawParticleGuard3c8:101}])assert.throws(()=>api.prepareNativeAngelaS1StretchedGeometry({...f.inputs,...chosen,...change},'unity-native'),/Explicit identity/);
 assert.throws(()=>api.prepareNativeAngelaS1StretchedGeometry({...f.inputs,...chosen,velocity:undefined},'unity-native'),/Explicit prepared/);
 assert.throws(()=>api.prepareNativeAngelaS1StretchedGeometry({...f.inputs,...chosen},'world'),/coordinate/);
 assert.throws(()=>arith.nativeParticleRsqrtEstimate(0),/normal/);assert.throws(()=>arith.nativeParticleRsqrtEstimate(-1),/normal/);
});
test('estimate proof retains exhaustive mantissas and all normal exponent bin edges',()=>{
 assert.equal(proof.reciprocalSqrtEstimate.fullMantissasValidated,16777216);assert.equal(proof.reciprocalSqrtEstimate.exponentBinEdgeValidationCount,130048);
 assert.equal(arith.nativeParticleRsqrtEstimate(1),.998046875);assert.equal(arith.nativeParticleRsqrtEstimate(4),.4990234375);
 assert.equal(proof.sourceRoute.selectedSimpleMode1Rva,'0x1a7e94c');assert.equal(proof.admitted.selectedNativeCameraPreparation,false);assert.equal(proof.admitted.liveDraw,false);
});

test('source index writer triangulates the exact three cutout groups with no guessed winding',()=>{
 const expected=[0,1,2,0,2,3,4,5,6,4,6,7,8,9,10,8,10,11];
 assert.deepEqual([...api.nativeAngelaS1CutoutIndices()],expected);assert.deepEqual(proof.indexBuffer.selectedThreeQuadIndices,expected);
 for(const f of proof.indexBuffer.fixtures)assert.deepEqual(f.indices.slice(0,Math.min(18,f.indices.length)),expected.slice(0,Math.min(18,f.indices.length)));
 assert.equal(proof.indexBuffer.actualDrawCountObserved,false);
});
