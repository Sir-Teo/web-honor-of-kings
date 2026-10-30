import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {createHash} from 'node:crypto';
import {build} from 'esbuild';
const proof=JSON.parse(await readFile('public/reference/native-combat/angela-s2-movement-order.json'));
const b=await build({entryPoints:['src/native-angela-s2-update-order.ts'],bundle:true,write:false,format:'esm',platform:'node'});
const api=await import(`data:text/javascript;base64,${Buffer.from(b.outputFiles[0].text).toString('base64')}`);
test('15 actual ARM64 wrapper fixtures match external-outcome ordering compositor',()=>{
 assert.equal(proof.emulation.fixtures,15);assert.equal(proof.emulation.targetInvocations,0);
 for(const fixture of proof.fixtures){const result=api.composeNativeS2BulletUpdate(fixture.input);for(const key of['calls','previousMovementRelativeMs','flags','stopGateLatched','dependentResult'])assert.deepEqual(result[key],fixture[key],`${key} at${fixture.input.relativeMs}`);}
});
test('midpoint is queried once;0/1ms and elimination-byte2 are not flattened into normal end-frame hits',()=>{
 const fixture=proof.fixtures.find(f=>f.input.relativeMs===1),result=api.composeNativeS2BulletUpdate(fixture.input);
 assert.deepEqual(result.calls,[{kind:'motion',deltaMs:0,movementRelativeMs:0},{kind:'hit',relativeMs:0},{kind:'motion',deltaMs:1,movementRelativeMs:1}]);
 assert.equal(api.nativeS2DependentResult3({movementStopped:false,hitAcceptedByte:0,eliminationByte:2}),false);
 assert.equal(api.nativeS2DependentResult3({movementStopped:false,hitAcceptedByte:0,eliminationByte:1}),true);
 assert.throws(()=>api.composeNativeS2BulletUpdate({...fixture.input,relativeMs:859}),RangeError);
 assert.throws(()=>api.composeNativeS2BulletUpdate({...fixture.input,motionResults:[]}),RangeError);
 assert.throws(()=>api.composeNativeS2BulletUpdate({...fixture.input,hitResult:undefined}),RangeError);
});
test('protected selector receipt and source dependencies retain distinct scope',async()=>{
 assert.equal(proof.stopSelector.hex,'00030a11');assert.equal(proof.stopSelector.targets[3],'0x2f58344');
 assert.equal(proof.pointerFixups['0x4ae0248'],'0x2ef44bc');
 for(const [name,hash]of Object.entries(proof.dependencies))assert.equal(createHash('sha256').update(await readFile(`public/reference/native-combat/${name}`)).digest('hex'),hash);
});
