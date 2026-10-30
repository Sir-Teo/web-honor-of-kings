import test from'node:test';import assert from'node:assert/strict';import{readFile}from'node:fs/promises';import{createHash}from'node:crypto';
const bytes=await readFile('public/reference/native-projectiles/angela-s1-pool-contract.json'),p=JSON.parse(bytes);
test('pool proof preserves distinct ordinary/prepared recycling and same-ID bypass contracts',()=>{
 assert.equal(createHash('sha256').update(bytes).digest('hex'),'289918cfc41dd19cf2236e18c2fa12388a508f4127f01c6de866b392340a5c61');
 assert.equal(p.prior.sha256,'10f6c52a2f3ffe65f5ddfe83730a044334d8280e10ad622131ed9f8c3a81cfaa');
 const wrapper=p.code.find(x=>x.name==='ordinary vs prepared recycle flags').assembly;
 assert.ok(wrapper.includes('7b4bf68: mov w3, wzr'));assert.ok(wrapper.includes('7b4bf80: mov w3, #1'));
 assert.equal(p.admitted.conditionalDetachedOrdinaryReuse,true);assert.equal(p.admitted.genericCheckoutParentIdentity,false);assert.equal(p.admitted.registeredSameIDReset,false);assert.equal(p.admitted.liveS1Instance,false);
 assert.deepEqual(p.checkoutContract.identityQuaternion,[0,0,0,1]);
 for(const x of p.code)assert.equal(createHash('sha256').update(Buffer.from(x.bytesHex,'hex')).digest('hex'),x.sha256);
});
test('exact named Transform descriptor and registrar copy close the prior range-name gap',()=>{
 const t=p.transformRangeIdentity;assert.equal(t.nameLiteralRva,'0x22e3cc');assert.equal(t.serializedClassID,4);assert.equal(Number(t.fastDescriptorRva)+Number(t.rangeOffset),Number(t.exactRangeRva));assert.equal(t.exactRangeRva,'0x1c81440');
 assert.ok(p.code.find(x=>x.name==='registrar copies named ClassInfo to fast descriptor').assembly.includes('c67e70: stp q2, q3, [x23, #0x30]'));assert.equal(p.admitted.namedEmitterTransformRange,true);
});
test('authored callback exclusion stays separate from dynamically added scripts or OnEnable state',()=>{
 assert.equal(p.interfaceAdmission.name,'IPooledMonoBehaviour');assert.equal(p.interfaceAdmission.cellAndClassEndpointsStable,true);
 assert.equal(p.interfaceAdmission.captures.reduce((s,x)=>s+x.length,0),144);
 for(const chain of Object.values(p.interfaceAdmission.typeChainsWithZeroInterfaces))for(const t of chain)assert.equal(t.interfaceCount,0);
 assert.equal(p.sourceManifest.authoredMonoBehaviour.data.m_Script.m_PathID,'-2385859075465787650');
 assert.ok(p.conditionalDetachedReuse.required.some(x=>x.includes('OnEnable')));assert.equal(p.admitted.frameSchedulerOrder,false);
});
