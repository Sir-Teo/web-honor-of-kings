import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {createHash} from 'node:crypto';
import {build} from 'esbuild';
const proof=JSON.parse(await readFile('public/reference/native-combat/angela-s3-practice-adapter.json'));
const b=await build({entryPoints:['src/native-angela-s3-practice-pose.ts'],bundle:true,write:false,format:'esm',platform:'node'});
const {nativeAngelaS3OrdinaryBox24Pose:pose}=await import(`data:text/javascript;base64,${Buffer.from(b.outputFiles[0].text).toString('base64')}`);
test('source pose composition matches all ten native normalize/cross/affine fixtures',()=>{
 assert.equal(proof.emulation.targetInvocations,0);assert.equal(proof.fixtures.length,10);
 for(const f of proof.fixtures){const p=pose(f.triggerPositionRaw,f.triggerForwardRaw);for(const k of ['boxCenterRaw','rightAxisRaw','upAxisRaw','forwardAxisRaw','centerNormalRaw'])assert.deepEqual(p[k],f[k],k);assert.deepEqual(p.halfExtentsRaw,{x:1000,y:4000,z:6250});assert.equal(p.boxBoundRaw,8837);}
 assert.deepEqual(pose({x:10000,y:0,z:20000},{x:0,y:0,z:1000}).boxCenterRaw,{x:10000,y:0,z:26000});
 assert.throws(()=>pose({x:0,y:0,z:0},{x:0,y:1,z:1000}),RangeError);
 assert.throws(()=>pose({x:0,y:0,z:0},{x:0,y:0,z:1}),RangeError);
});
test('adapter evidence binds current source and keeps browser follower separate',async()=>{
 for(const [name,sha]of Object.entries(proof.dependencies))assert.equal(createHash('sha256').update(await readFile('public/reference/native-combat/'+name)).digest('hex'),sha);
 assert.equal(proof.practiceAdmission.validConditionalAdapter,true);assert.ok(proof.practiceAdmission.unresolvedNativeObligations.some(s=>s.includes('followparent')));
});
