import test from 'node:test';import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';import {createHash} from 'node:crypto';import {build} from 'esbuild';
import {optionalReferenceInputAvailable as available} from './helpers/optional-reference-input.mjs';
const sha=b=>createHash('sha256').update(b).digest('hex'),p=JSON.parse(readFileSync('public/reference/native-combat/flash-initial-target.json'));
const source=JSON.parse(readFileSync('public/reference/native-combat/flash-source.json'));
const built=await build({stdin:{contents:"export * from './src/native-flash-initial-target';",resolveDir:process.cwd()},bundle:true,write:false,format:'esm',platform:'node'});
const{nativeFlashInitialTargetPrepared:request,NATIVE_FLASH_INITIAL_TARGET_SOURCE:profile}=await import('data:text/javascript;base64,'+Buffer.from(built.outputFiles[0].text).toString('base64'));
const admitted={literalFlashType2WithNoDynamicOverrides:true,liveSelfInitializedCommonPhysicalFrame:true,physicalF4EnabledAndNoOtherAbortConditions:true};
const xyz=a=>({x:a[0],y:a[1],z:a[2]});
test('Flash initial-target original bytes, generated profile and dependency receipts remain authenticated',()=>{
 assert.equal(sha(readFileSync('public'+profile.url)),profile.sha256);
 for(const r of [p.generator,...p.dependencies])assert.equal(sha(readFileSync(r.path)),r.sha256);
 if(available(p.nativeSource.path))assert.equal(sha(readFileSync(p.nativeSource.path)),p.nativeSource.sha256);
 for(const c of p.code){const b=Buffer.from(c.bytesHex,'hex');assert.equal(b.length,c.length);assert.equal(sha(b),c.sha256);assert.ok(c.instructions.length>0);}
});
test('original fresh template defaults and exact authored fields select both Flash height variants',()=>{
 const d=Buffer.from(p.constructor.defaultBytesHex,'hex'),a=Buffer.from(p.constructor.ordinaryFlashBytesHex,'hex'),b=Buffer.from(p.constructor.keepYFlashBytesHex,'hex');
 assert.equal(p.constructor.initialMemoryByte,165);assert.equal(d.readInt32LE(0x138),0);assert.equal(d[0x16a],0);
 assert.deepEqual([d.readInt32LE(0xa0),d.readInt32LE(0xa4),d.readInt32LE(0xa8),d.readInt32LE(0xac)],[-1,-1,0,-1]);
 const schema=source.usedSchemas.find(s=>s.eventClass==='AGE::MoveActorDuration');
 const program=source.programs.find(s=>s.key==='909a81a9c2b2056b'),tracks=program.tracks.filter(t=>t.eventClass==='AGE::MoveActorDuration');
 for(const[t,bytes]of [[tracks[0],a],[tracks[1],b]])for(const prop of t.events[0].properties){const f=schema.properties[prop.propertyIndex],v=bytes.subarray(f.nativeFieldOffset,f.nativeFieldOffset+(f.nativeValueTypeName==='bool'?1:4));assert.equal(v.toString('hex'),prop.rawHex.slice(2));}
 assert.equal(a[0x152],0);assert.equal(b[0x152],1);assert.deepEqual(a.subarray(0,0x152),b.subarray(0,0x152));assert.deepEqual(a.subarray(0x153),b.subarray(0x153));
 for(const offset of [0x14a,0x15c,0x16c,0x16e])assert.equal(a[offset],0);
 assert.equal(a.readInt32LE(0x138),0);assert.equal(a.readInt32LE(0xb0),4000);assert.equal(a.readInt32LE(0xd4),1000000);
});
test('Flash pre-projection helper matches25 original native initializer prefixes including fallback, abort and ADDW wrap',()=>{
 assert.equal(p.fixtures.length,25);
 for(const f of p.fixtures){
  const actual=request({current:xyz(f.current),skillDirection:f.skillDirectionFound?xyz(f.skillDirection):null,physicalForward:xyz(f.forward)},admitted);
  if(f.requestedDestination94===null){assert.equal(actual,null);assert.equal(f.stoppedAt,'0x38153ec');}
  else{assert.deepEqual(actual,{retainedDirection58:xyz(f.retainedDirection58),distance38:f.distance38,requestedDestination94:xyz(f.requestedDestination94)});assert.equal(f.stoppedAt,'0x38156fc');}
 }
 assert.ok(p.fixtures.some(f=>!f.skillDirectionFound));assert.ok(p.fixtures.some(f=>f.skillDirection[1]!==0));
 assert.ok(p.fixtures.some(f=>f.current[0]>2147480000&&f.requestedDestination94?.[0]<0));
 assert.match(p.contract.boundary,/no projection/);
});
test('Flash initial target rejects unbound frame, template, actor and raw input paths',()=>{
 const input={current:{x:0,y:0,z:0},skillDirection:{x:1000,y:0,z:0},physicalForward:{x:0,y:0,z:1000}};
 for(const key of Object.keys(admitted))assert.throws(()=>request(input,{...admitted,[key]:false}),RangeError);
 for(const bad of [NaN,Infinity,.5,2147483648])assert.throws(()=>request({...input,current:{...input.current,x:bad}},admitted),RangeError);
 assert.throws(()=>request({...input,skillDirection:{x:1000,y:0x7f800000,z:0}},admitted),RangeError);
});
