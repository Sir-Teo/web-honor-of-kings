import test from 'node:test';import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';import {createHash} from 'node:crypto';import {build} from 'esbuild';
const sha=b=>createHash('sha256').update(b).digest('hex'),p=JSON.parse(readFileSync('public/reference/native-combat/flash-fallback-navigation.json'));
const built=await build({stdin:{contents:"export{nativeFlashFallbackNavigationPrepared}from'./src/native-flash-fallback-navigation';",resolveDir:process.cwd()},bundle:true,write:false,format:'esm',platform:'node'});
const{nativeFlashFallbackNavigationPrepared:resolve}=await import('data:text/javascript;base64,'+Buffer.from(built.outputFiles[0].text).toString('base64'));
const admitted={originalFallbackWrapperWithOriginalDisplacement:true,actualFiveMapCoreAndChosenPrimaryGeometry:true,sameInitializedFrame0AndMasks129ZeroZero:true,entityF4TrueE4E7ZeroFAOne:true,actualDefaultMoveDirectionStateNull:true,currentMatchesPhysicalGetterAndParentNull:true,actualHeightTermsAndNonmutatingCallbacks:true};
test('Flash fallback source receipts and captured null state remain exact',()=>{
 for(const r of [p.generator,p.helper,...p.dependencies])assert.equal(sha(readFileSync(r.path)),r.sha256,r.path);
 for(const c of p.code){const b=Buffer.from(c.bytesHex,'hex');assert.equal(b.length,c.length);assert.equal(sha(b),c.sha256);assert.equal(c.instructions.length,c.length/4);}
 const state=Buffer.from(p.capturedState.bytesHex,'hex');assert.equal(state.length,24);assert.equal(state.readBigUInt64LE(0),0n);assert.equal(state.readUInt32LE(8),0);assert.equal(state[23],0x70);
 const older=JSON.parse(readFileSync('public/reference/native-combat/arthur-poststep-navigation.json'));assert.equal(p.capturedState.bytesHex,older.capture.inputs.globalStateHex);
});
test('original wrapper, receiver and navigator all forward the Flash displacement separately from null state',()=>{
 assert.equal(p.emulation.fixtures.length,27);
 for(const f of p.emulation.fixtures){const calls=f.calls.filter(c=>c.kind==='argument-forward');assert.deepEqual(calls.map(c=>[c.rva,c.displacementArgument,c.stateArgument]),[['0x2383444',1,2],['0x23834ec',2,3],['0x2384060',2,4]]);for(const c of calls){assert.deepEqual(c.displacement,f.displacement);assert.equal(c.statePointer,'0x4d6c3f0');}}
 const f=p.emulation.fixtures.find(f=>f.current[0]===-13164);assert.ok(f.calls.some(c=>c.rva==='0x238686c'));
 assert.match(p.contract.arguments,/not zero/);
});
test('Flash fallback helper matches27 whole native geometry/height results for valid and unadmitted starts',()=>{
 for(const f of p.emulation.fixtures){
  const input=Object.fromEntries(['current','displacement','physicalB0','physicalB4','entityHeightTerm80'].map(k=>[k,f[k]])),r=resolve(input,admitted);
  assert.equal(r.status,'resolved',`${JSON.stringify(input)} ${r.reason}`);
  assert.deepEqual({positionRaw:r.positionRaw,outputStatus:r.outputStatus,metadata:r.metadata,ownerE0:r.ownerE0},f.result);
  assert.equal(r.wallHandlerEntered,f.calls.some(c=>c.rva==='0x238686c'));
 }
 const segment=p.emulation.fixtures.find(f=>f.current[0]===-9164);assert.equal(segment.currentPointAccepted,false);assert.ok(segment.calls.some(c=>c.rva==='0x3df4dd8'));
});
test('zero/no-node early paths preserve currentY and rawB0 status without an invented height floor',()=>{
 const zero={current:[0,70,0],displacement:[0,0,0],physicalB0:900,physicalB4:30,entityHeightTerm80:1000};
 const r=resolve(zero,admitted);assert.deepEqual(r.positionRaw,[0,70,0]);assert.equal(r.outputStatus,900);assert.equal(r.ownerE0,1);assert.equal(r.stage,'zero-horizontal-input');
 const outside=resolve({...zero,current:[-90000,37,-90000],displacement:[-5000,0,-5000]},admitted);assert.deepEqual(outside.positionRaw,[-90000,37,-90000]);assert.equal(outside.stage,'no-point-or-segment-node');
 const normal=resolve({...zero,displacement:[4000,0,0],entityHeightTerm80:0},admitted);assert.deepEqual(normal.positionRaw,[4000,30,0]);assert.equal(normal.ownerE0,0);
});
test('Flash fallback refuses unbound state/frame/physical policies and unsupported step domains',()=>{
 const input={current:[0,70,0],displacement:[4000,0,0],physicalB0:70,physicalB4:30,entityHeightTerm80:0};
 for(const key of Object.keys(admitted))assert.throws(()=>resolve(input,{...admitted,[key]:false}),RangeError);
 for(const displacement of [[6001,0,0],[4000,1,0]])assert.equal(resolve({...input,displacement},admitted).status,'unsupported');
 assert.equal(resolve({...input,current:[100001,0,0]},admitted).status,'unsupported');assert.throws(()=>resolve({...input,physicalB0:.5},admitted),RangeError);
});
