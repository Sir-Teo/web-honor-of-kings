import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
import {isAbsolute} from 'node:path';
import {build} from 'esbuild';
import {optionalReferenceInputAvailable} from './helpers/optional-reference-input.mjs';
const sha=b=>createHash('sha256').update(b).digest('hex');
const proof=JSON.parse(readFileSync('public/reference/native-combat/world-provider-geometry.json'));
const bundle=await build({entryPoints:['src/native-world-provider-geometry.ts'],bundle:true,write:false,format:'esm',platform:'node'});
const api=await import(`data:text/javascript;base64,${Buffer.from(bundle.outputFiles[0].text).toString('base64')}`);
const admission={actualProviderClassAndGeometryResolved:true,currentParentlessGeometryCacheResolved:true,sameInitializedNativeCell:true,neutralEntityFilters50And44Resolved:true};
const geometry=shape=>shape==='circle'?{kind:'circle',center:[0,500,0],radius:100}:{kind:'rect',corners:[[-100,0,-100],[-100,0,100],[100,0,100],[100,0,-100]],cachedBounds:[-100,-100,100,100]};
test('concrete world provider code, class and extraction receipts remain current',()=>{
 for(const r of [proof.generator,proof.helper,proof.nativeSource,proof.classNameSource,...proof.dependencies])if(!isAbsolute(r.path)||optionalReferenceInputAvailable(r.path))assert.equal(sha(readFileSync(r.path)),r.sha256,r.path);
 for(const c of proof.code){const b=Buffer.from(c.bytesHex,'hex');assert.equal(b.length,c.length);assert.equal(sha(b),c.sha256);}
 assert.equal(proof.registeredClasses.length,5);
 for(const c of proof.registeredClasses){const b=Buffer.from(c.descriptorBytesHex,'hex');assert.equal(sha(b),c.descriptorSha256);assert.equal('0x'+((b.readBigUInt64LE(0x160)&0xffffffffffffffn)-0x72faec6000n).toString(16),c.factoryRva);}
 assert.equal(proof.factoryChains.length,5);
 for(const chain of proof.factoryChains)for(const slot of chain.slots)assert.equal(sha(Buffer.from(slot.bytesHex,'hex')),slot.sha256);
 assert.equal(proof.virtualBindings['0x48f2770'],'0x38733c8');assert.equal(proof.virtualBindings['0x48f2820'],'0x38737b0');assert.equal(proof.virtualBindings['0x48f28d0'],'0x3874b80');
 assert.equal(proof.virtualBindings['0x4a46c70'],'0x2288500');
});
test('matches216 whole original Area/Block/Enhanced and Circle/Rect predicate fixtures',()=>{
 assert.equal(proof.fixtures.length,216);assert.equal(proof.emulation.geometryStubs,0);
 for(const f of proof.fixtures){
  const result=api.nativeWorldPreparedProviderPredicate({...f,geometry:geometry(f.shape)},admission);
  assert.equal(result.accepted,f.accepted,JSON.stringify(f));assert.equal(result.geometryCalled,f.geometryCalls.length!==0);
  if(result.geometryCalled)assert.equal(result.geometryContains,f.sourceGeometryContains);
  assert.equal(result.actorPositionCommitted,false);assert.equal(result.navigationSolvedByHelper,false);
 }
});
test('raw mode and E5 behavior do not become an IgnoreCollision semantic alias',()=>{
 const base={kind:'block',geometry:geometry('circle'),point:[0,999999,0],mode:1,providerMode40:1,entityRawE4:0,entityRawE5:0,geometryGenerationValid:true};
 assert.equal(api.nativeWorldPreparedProviderPredicate(base,admission).accepted,false);
 const skipped=api.nativeWorldPreparedProviderPredicate({...base,entityRawE5:1},admission);
 assert.equal(skipped.accepted,true);assert.equal(skipped.geometryCalled,false);
 assert.equal(api.nativeWorldPreparedProviderPredicate({...base,providerMode40:2},admission).geometryCalled,false);
 assert.equal(api.nativeWorldPreparedProviderPredicate({...base,providerMode40:2,kind:'enhancedBlock'},admission).geometryCalled,true);
 assert.match(proof.contract.entity,/No semantic IgnoreCollision alias/);
 assert.match(proof.limits.join(' '),/Actual refreshed candidate provider identities/);
 assert.match(proof.limits.join(' '),/Projection geometry90 implementations.*static routes only/);
});
test('requires resolved concrete geometry, current cache and neutral entity-filter inputs',()=>{
 const input={kind:'area',geometry:geometry('rect'),point:[0,0,0],mode:1,providerMode40:1,entityRawE4:0,entityRawE5:0,geometryGenerationValid:true};
 for(const key of Object.keys(admission))assert.throws(()=>api.nativeWorldPreparedProviderPredicate(input,{...admission,[key]:false}),RangeError);
 assert.throws(()=>api.nativeWorldPreparedProviderPredicate({...input,point:[.5,0,0]},admission),RangeError);
 assert.throws(()=>api.nativeWorldPreparedProviderPredicate({...input,kind:'empty'},admission),RangeError);
});
