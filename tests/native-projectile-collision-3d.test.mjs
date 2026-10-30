import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {createHash} from 'node:crypto';
import {build} from 'esbuild';
const built=await build({stdin:{contents:"export * from './src/native-projectile-collision-3d'; export * from './src/native-projectile-collision'; export * from './src/native-projectile-collision-3d-profile';",resolveDir:process.cwd()},bundle:true,write:false,format:'esm',platform:'node'});
const api=await import(`data:text/javascript;base64,${Buffer.from(built.outputFiles[0].text).toString('base64')}`);
const proofBytes=await readFile('public/reference/native-combat/angela-s1-hit3d.json'),proof=JSON.parse(proofBytes);
const input=fixture=>({...fixture,halfExtentsRaw:{x:750,y:4000,z:750},boxBoundRaw:5656,installedTriggerKind:1,installedTargetKind:2,triggerShapeFlags:0,targetShapeFlags:0,alreadyUpdatedGeometry:true,initializedCommonFrame:true});
test('3D fallback proof binds false2D caller, optional projection guard and selected pair virtual dispatch',()=>{
 assert.equal(createHash('sha256').update(proofBytes).digest('hex'),api.NATIVE_PROJECTILE_COLLISION_3D_SOURCE.proofSha256);
 assert.equal(proof.emulation.targetInvocations,0);assert.equal(proof.dispatch.callbacks[1],'0x3e2a7a4');assert.ok(proof.dispatch.masks[2]&(1<<1));
 const lines=proof.code.flatMap(c=>c.instructions.map(i=>`${i.rva}: ${i.mnemonic} ${i.operands}`));
 for(const line of['0x2f4ac88: tbz w0, #0, #0x2f4ab2c','0x2f4ac08: cset w2, eq','0x38862b4: tbnz w8, #3, #0x38862c4','0x38862c0: tbz w8, #3, #0x388639c','0x3e2a7ac: ldr x2, [x8, #0xc0]','0x3888fb4: ldr x8, [x8, #0xd0]','0x3892df4: cset w0, le'])assert.ok(lines.includes(line),line);
 assert.equal(proof.slots['0x4b517b0'],'0x3892c64');assert.equal(proof.slots['0x4b51940'],'0x3893eb4');
});
test('all57 exact native ARM64 host fixtures match fullXYZ closest points and overlap, including wrapping',()=>{
 assert.equal(proof.fixtures.length,57);
 for(const fixture of proof.fixtures){const value=input(fixture);assert.deepEqual(api.nativeAngelaS1BoxClosestPoint3D(value),fixture.closestPointRaw,`closest fixture${fixture.index}`);assert.equal(api.nativeAngelaS1BoxSphere3D(value),fixture.overlap3D,`overlap fixture${fixture.index}`);}
});
test('height participates in3D fallback; tangency passes while vertical separation can reject a2D success',()=>{
 const base=input(proof.fixtures[0]);
 const run=(point,radius)=>api.nativeAngelaS1BoxSphere3D({...base,sphereCenterRaw:point,effectiveSphereRadiusRaw:radius});
 assert.equal(run({x:0,y:4100,z:0},100),true);assert.equal(run({x:0,y:4101,z:0},100),false);
 assert.equal(run({x:810,y:4080,z:750},100),true);assert.equal(run({x:811,y:4080,z:750},100),false);
 assert.equal(api.nativeAngelaS1BoxSphere2D({boxCenterRaw:{x:0,z:0},rightAxisRaw:{x:1000,z:0},forwardAxisRaw:{x:0,z:1000},sphereCenterRaw:{x:0,z:0},effectiveSphereRadiusRaw:100}),true);
 // A successful2D native caller returns immediately; its later3D fallback is not an AND constraint.
});
test('ordinary safe horizontal false2D fixtures stay false through3D, without making a universal overflow claim',()=>{
 for(const fixture of proof.fixtures.filter(f=>f.upAxisRaw.x===0&&f.upAxisRaw.y===1000&&f.upAxisRaw.z===0&&f.effectiveSphereRadiusRaw<10000&&Math.abs(f.sphereCenterRaw.x)<100000)){
  const value=input(fixture),two=api.nativeAngelaS1BoxSphere2D({boxCenterRaw:{x:value.boxCenterRaw.x,z:value.boxCenterRaw.z},rightAxisRaw:{x:value.rightAxisRaw.x,z:value.rightAxisRaw.z},forwardAxisRaw:{x:value.forwardAxisRaw.x,z:value.forwardAxisRaw.z},sphereCenterRaw:{x:value.sphereCenterRaw.x,z:value.sphereCenterRaw.z},effectiveSphereRadiusRaw:value.effectiveSphereRadiusRaw});
  if(!two)assert.equal(api.nativeAngelaS1BoxSphere3D(value),false);
 }
});
test('installed kind, projection/update/frame and source geometry admission remain distinct from configuration',()=>{
 const base=input(proof.fixtures[0]);
 for(const change of[{installedTriggerKind:0},{installedTargetKind:0},{triggerShapeFlags:8},{targetShapeFlags:8},{triggerShapeFlags:1},{alreadyUpdatedGeometry:false},{initializedCommonFrame:false},{halfExtentsRaw:{x:750,y:750,z:750}},{boxBoundRaw:1500},{effectiveSphereRadiusRaw:-1},{rightAxisRaw:{x:1,y:0,z:0}},{sphereCenterRaw:{x:1.5,y:0,z:0}}])assert.throws(()=>api.nativeAngelaS1BoxSphere3D({...base,...change}),RangeError);
 const copy=structuredClone(base);api.nativeAngelaS1BoxSphere3D(base);assert.deepEqual(base,copy);
});
