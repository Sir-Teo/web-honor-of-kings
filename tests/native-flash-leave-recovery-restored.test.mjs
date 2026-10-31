import test from 'node:test';import assert from 'node:assert/strict';import{readFileSync}from'node:fs';import{createHash}from'node:crypto';import{build}from'esbuild';
const sha=b=>createHash('sha256').update(b).digest('hex'),p=JSON.parse(readFileSync('public/reference/native-combat/flash-leave-recovery-restored.json'));
const built=await build({stdin:{contents:"export{nativeFlashLeaveRecoveryFrozenProfile}from'./src/native-flash-leave-recovery-restored';",resolveDir:process.cwd()},bundle:true,write:false,format:'esm',platform:'node'});
const{nativeFlashLeaveRecoveryFrozenProfile:resolve}=await import('data:text/javascript;base64,'+Buffer.from(built.outputFiles[0].text).toString('base64'));
const geometry={actualFiveMapRegistryResolved:true,key5And6InstalledConversionCopyResolved:true,key13And14ExcludedBySecondaryMask0:true,entityMasks129_0_0Resolved:true,frame0InitializedPoints:true,primaryFrozenGeometryResolved:true,noInterveningRegistryOrTransformMutation:true};
const admission={restoredReferenceRadiusCells10000_30000:true,initializedPhysicsRows928_929And1407_1408:true,unchangedSourceRecoveryAbiAndFrozenGeometry:true};
test('restored-profile source and passive capture receipts remain portable and exact',()=>{
 for(const r of[p.generator,p.helper,...p.dependencies])assert.equal(sha(readFileSync(r.path)),r.sha256,r.path);
 const runtime=p.runtimeBinding;const cb=Buffer.from(runtime.captureBytesHex,'hex');assert.equal(sha(cb),runtime.captureSha256);assert.deepEqual(JSON.parse(cb),runtime.capture);
 const rs=new Map(runtime.receipts.map(r=>[r.name,r]));
 for(const r of runtime.receipts){const b=Buffer.from(r.bytesHex,'hex');assert.equal(b.length,r.bytes);assert.equal(sha(b),r.sha256);if(!r.name.endsWith('-end'))assert.equal(r.bytesHex,rs.get(r.name+'-end').bytesHex);}
 for(const r of runtime.receipts.filter(r=>r.retainedRva)){const source=p.code.find(c=>c.rva===r.retainedRva);assert.ok(source);assert.equal(source.bytesHex.slice(0,r.bytes*2),r.bytesHex);}
 for(const c of p.code){const b=Buffer.from(c.bytesHex,'hex');assert.equal(b.length,c.length);assert.equal(sha(b),c.sha256);}
 assert.equal(runtime.usedMappingsStable,true);assert.equal(runtime.allUsedBytesStable,true);assert.equal(runtime.completeMapsEqual,false);
});
test('captured BSS and valid Physics generation bind10k/30k and all four initialized scalars',()=>{
 const rs=new Map(p.runtimeBinding.receipts.map(r=>[r.name,Buffer.from(r.bytesHex,'hex')]));
 assert.deepEqual([rs.get('recovery-radii').readInt32LE(),rs.get('recovery-radii').readInt32LE(4)],[10000,30000]);
 const h=rs.get('physics-static-members-handle'),s=rs.get('physics-static-members');assert.equal(h.readUInt32LE(8),s.readUInt32LE(12));assert.equal(s.readUInt32LE(12),1);
 assert.deepEqual([16,20,24,28].map(i=>s.readInt32LE(i)),[4000,2000,4000,2000]);assert.equal('0x'+(h.readBigUInt64LE()&0xffffffffffffffn).toString(16),p.runtimeBinding.capture.physicsStaticMembers.pointer);
 for(const r of p.runtimeBinding.vmReceipts){const b=Buffer.from(r.bytesHex,'hex');assert.equal(sha(b),r.sha256);assert.deepEqual(JSON.parse(b),r.receipt);}
 assert.deepEqual(p.runtimeBinding.vmReceipts[0].receipt.copiedWith,['cp','-cR']);assert.equal(p.runtimeBinding.vmReceipts[0].receipt.configuredColdBoot,false);assert.equal(p.runtimeBinding.vmReceipts[1].receipt.changes.length,5);
});
test('frozen-profile helper matches60 original actual-geometry recoveries and projection arguments',()=>{
 assert.equal(p.emulation.fixtures.length,60);assert.equal(p.emulation.projectionOutputStubs,0);
 for(const f of p.emulation.fixtures){const input=Object.fromEntries(['completed','current','initial','direction'].map(k=>[k,f[k]])),r=resolve(input,geometry,admission);assert.equal(r.status,'resolved',`${JSON.stringify(input)} ${r.reason}`);assert.equal(r.success,f.success,JSON.stringify(input));assert.deepEqual(r.positionRaw,f.positionRaw,JSON.stringify(input));assert.deepEqual(r.probes.map(({trial,center})=>({trial,center})),f.calls.filter(c=>c.rva==='0x35b5654').map(({trial,center})=>({trial,center})),JSON.stringify(input));assert.equal(r.restoredProfileOnly,true);assert.equal(r.actualNativeFlashCastObserved,false);assert.equal(r.actorPositionCommitted,false);}
 assert.ok(p.emulation.fixtures.some(f=>f.calls.some(c=>c.radius===30000)));assert.ok(p.emulation.fixtures.some(f=>!f.success));
});
test('restored profile requires explicit admission and preserves unsupported domains',()=>{
 const f=p.emulation.fixtures[0];for(const key of Object.keys(admission))assert.throws(()=>resolve(f,geometry,{...admission,[key]:false}),RangeError);
 assert.equal(resolve({...f,direction:[1000,1,0]},geometry,admission).status,'resolved');assert.throws(()=>resolve({...f,current:[100001,70,0]},geometry,admission),RangeError);
});
