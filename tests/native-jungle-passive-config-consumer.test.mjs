import test from'node:test';import assert from'node:assert/strict';import{readFile}from'node:fs/promises';import{createHash}from'node:crypto';import{build}from'esbuild';
const bytes=await readFile('public/reference/native-entities/jungle-passive-config-consumer.json'),p=JSON.parse(bytes),b=await build({entryPoints:['src/native-jungle-passive-config-consumer.ts'],bundle:true,write:false,format:'esm',platform:'node'}),api=await import('data:text/javascript;base64,'+Buffer.from(b.outputFiles[0].text).toString('base64'));
const guard={actualPostPrecedingCallbackOwnerConfigSkillAndHolder:true,sourceConfigFieldsA4ThroughB4:true,noInterveningOwnerConfigOrObserverMutation:true};
test('whole original five-field consumer preserves request order and literal arguments',()=>{
 for(const f of p.fixtures){const q=api.nativeJunglePassiveConfigRequestsPrepared(f.fieldsA4ThroughB4,f.actorId,guard);assert.deepEqual(q.requests.map(({sourceFieldOffset,...r})=>r),f.requests.map(({holder,...r})=>r));assert.equal(q.allocationOrActivationAdmitted,false);}
});
test('zero alone is skipped; duplicates and signed negative IDs reach the prepared boundary',()=>{
 const q=api.nativeJunglePassiveConfigRequestsPrepared([50028,0,-7,50028,-2147483648],0xffffffff,guard);
 assert.deepEqual(q.requests.map(r=>[r.id,r.sourceFieldOffset]),[[50028,0xa4],[-7,0xac],[50028,0xb0],[-2147483648,0xb4]]);
 assert.equal(q.requests[0].argument3,0xffffffff);
 assert.throws(()=>api.nativeJunglePassiveConfigRequestsPrepared([1,0,0,0,0.5],1,guard),RangeError);
 assert.throws(()=>api.nativeJunglePassiveConfigRequestsPrepared([1,0,0,0,0],1,{...guard,noInterveningOwnerConfigOrObserverMutation:false}),RangeError);
});
test('new source supplement is pinned without promoting packaged config to an installed monster',()=>{
 assert.equal(createHash('sha256').update(bytes).digest('hex'),api.NATIVE_JUNGLE_PASSIVE_CONFIG_CONSUMER_SOURCE.sha256);
 assert.match(p.limits[0],/not joined/);
});
