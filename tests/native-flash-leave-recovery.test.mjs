import test from 'node:test';import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';import {createHash} from 'node:crypto';import {build} from 'esbuild';
const sha=b=>createHash('sha256').update(b).digest('hex'),p=JSON.parse(readFileSync('public/reference/native-combat/flash-leave-recovery.json'));
const built=await build({stdin:{contents:"export{nativeFlashLeaveRecoveryWithRadii}from'./src/native-flash-leave-recovery';",resolveDir:process.cwd()},bundle:true,write:false,format:'esm',platform:'node'});
const{nativeFlashLeaveRecoveryWithRadii:resolve}=await import('data:text/javascript;base64,'+Buffer.from(built.outputFiles[0].text).toString('base64'));
const geometry={actualFiveMapRegistryResolved:true,key5And6InstalledConversionCopyResolved:true,key13And14ExcludedBySecondaryMask0:true,entityMasks129_0_0Resolved:true,frame0InitializedPoints:true,primaryFrozenGeometryResolved:true,noInterveningRegistryOrTransformMutation:true};
test('Leave recovery source receipts bind separate Physics rows928/929 and keep BSS radii unbound',()=>{
 for(const r of[p.generator,p.helper,...p.dependencies])assert.equal(sha(readFileSync(r.path)),r.sha256,r.path);
 for(const c of p.code){const b=Buffer.from(c.bytesHex,'hex');assert.equal(b.length,c.length);assert.equal(sha(b),c.sha256);assert.equal(c.instructions.length,c.length/4);}
 assert.equal(p.recoveryRadii.valuesRecovered,false);assert.deepEqual(p.globalTable.rows.map(r=>[r.id,r.value]),[[928,4000],[929,2000]]);
 for(const r of p.globalTable.rows){const b=Buffer.from(r.rawHex,'hex');assert.equal(b.readUInt32LE(),r.id);assert.equal(b.readInt32LE(4),r.value);}
 assert.equal(p.pointerFixups['0x4a58528'],'0x4c01878');assert.equal(p.pointerFixups['0x4a584c8'],'0x4c0187c');
});
test('conditional helper matches42 complete original recovery executions through actual five-map projection',()=>{
 assert.equal(p.emulation.fixtures.length,42);assert.equal(p.emulation.projectionOutputStubs,0);
 for(const f of p.emulation.fixtures){const input=Object.fromEntries(['completed','current','initial','direction','radiusA','radiusB'].map(k=>[k,f[k]])),r=resolve(input,geometry);assert.equal(r.status,'resolved',r.reason);assert.deepEqual(r.positionRaw,f.positionRaw,JSON.stringify(input));assert.equal(r.success,f.success,JSON.stringify(input));assert.equal(r.actorPositionCommitted,false);assert.equal(r.radiiSource,'caller-supplied-unbound-BSS');
  const q=f.calls.filter(c=>c.rva==='0x35b5654');assert.deepEqual(r.probes.map(({trial,center})=>({trial,center})),q.map(({trial,center})=>({trial,center})),JSON.stringify(input));
 }
});
test('completed recovery first probes backward; incomplete recovery clamps initial94 forward',()=>{
 const fs=p.emulation.fixtures.filter(f=>f.radiusA===1000&&f.current[0]===-9164&&f.direction[0]===1000);
 const a=fs.find(f=>f.completed),b=fs.find(f=>!f.completed);assert.deepEqual(a.calls[0].candidate,[-10164,70,77]);assert.deepEqual(b.calls[0].candidate,[-5164,70,77]);
 assert.deepEqual(a.positionRaw,[-9668,0,76]);assert.equal(a.success,true);
 const outside=p.emulation.fixtures.find(f=>!f.completed&&f.current[0]===-90000&&f.radiusA===1000);assert.equal(outside.success,false);assert.notDeepEqual(outside.positionRaw,outside.current);assert.ok(outside.calls.some(c=>c.rva==='0x237fa68'));
});
test('unbound radius values have no default, and alternate policies remain unsupported',()=>{
 const f=p.emulation.fixtures[0];assert.throws(()=>resolve({...f,radiusA:undefined},geometry),RangeError);
 assert.equal(resolve({...f,radiusA:0},geometry).status,'unsupported');assert.equal(resolve({...f,direction:[1000,1,0]},geometry).status,'unsupported');
 assert.throws(()=>resolve(f,{...geometry,entityMasks129_0_0Resolved:false}),RangeError);
});
