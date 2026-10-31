import test from 'node:test';import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';import {createHash} from 'node:crypto';import {build} from 'esbuild';
import {optionalReferenceInputAvailable as available} from './helpers/optional-reference-input.mjs';
const p=JSON.parse(readFileSync('public/reference/native-combat/flash-postprocessor.json')),sha=b=>createHash('sha256').update(b).digest('hex');
const bundle=await build({stdin:{contents:"export * from './src/native-flash-postprocessor';",resolveDir:process.cwd()},bundle:true,write:false,format:'esm',platform:'node'});
const{nativeFlashPostprocessPrepared:processPoint}=await import('data:text/javascript;base64,'+Buffer.from(bundle.outputFiles[0].text).toString('base64'));
const admitted={actualWorldAndProjectionOutcomesResolved:true,actualNavigationAndMetadataOutcomesResolved:true,unchangedEntityCategory129AndSecondaryMask0:true,sharedInitializedFrame0:true,noInterveningProviderMutation:true};
test('Flash postprocessor addendum authenticates native whole functions and leaves earlier proof bytes frozen',()=>{
 for(const r of [p.generator,...p.dependencies])assert.equal(sha(readFileSync(r.path)),r.sha256,r.path);
 if(available(p.nativeSource.path))assert.equal(sha(readFileSync(p.nativeSource.path)),p.nativeSource.sha256);
 for(const c of p.code){const bytes=Buffer.from(c.bytesHex,'hex');assert.equal(bytes.length,c.length);assert.equal(sha(bytes),c.sha256);assert.equal(c.instructions.length,c.length/4);}
 assert.equal(p.pointerFixups['0x4a54c40'],'0x23854ec');assert.equal(p.pointerFixups['0x4a54c58'],'0x2385768');
 assert.match(p.correction.finding,/not a height setter/);assert.match(p.contract.mutation,/No physical commit/);
});
function providers(f,calls){
 const i=f.input;
 return{
  validateWorld:point=>{calls.push({kind:'world',point,flags:[0,0]});return{status:'resolved',accepted:i.worldAccepted};},
  metadata:(point,seed)=>{
   if(i.query==='invalid-navigation')return{status:'resolved',metadata:seed};
   calls.push({kind:'metadata',point,masks:[129,0]});
   return{status:'resolved',metadata:i.query==='no-node'?0:i.query==='node-different-metadata'&&point.every((n,k)=>n===i.destination[k])?5:3};
  },
  primaryProjection:(current,destination)=>{calls.push({kind:'primary',current,destination,flags:[0,0,0]});return{status:'resolved',accepted:i.primaryAccepted,position:i.primary};},
  validateNavigation:point=>{calls.push({kind:'navigation',point,flags:0});return{status:'resolved',accepted:i.navigationAccepted};},
  secondaryProjection:destination=>{calls.push({kind:'secondary',destination});return{status:'resolved',accepted:i.secondaryAccepted,position:i.secondary};},
 };
}
test('prepared postprocessor matches20 original whole executions including metadata/query and both projection failures',()=>{
 assert.equal(p.fixtures.length,20);
 for(const f of p.fixtures){
  const calls=[],input={current:f.input.current,destination:f.input.destination,metadata:f.input.metadata},before=structuredClone(input);
  const actual=processPoint(input,providers(f,calls),admitted);assert.equal(actual.status,'resolved');assert.deepEqual(actual.position,f.result.position);assert.equal(actual.metadata,f.result.metadata);assert.deepEqual(calls,f.calls);
  assert.deepEqual(input,before);assert.deepEqual(input.current,f.result.currentAfter);assert.deepEqual(input.destination,f.result.destinationAfter);
  assert.equal(actual.actorPositionCommitted,false);assert.equal(actual.metadataChangesXYZ,false);
 }
 const allFail=p.fixtures.find(f=>!f.input.worldAccepted&&!f.input.primaryAccepted&&!f.input.secondaryAccepted);
 assert.deepEqual(allFail.result.position,allFail.input.destination);
 const accepted=p.fixtures.find(f=>f.input.worldAccepted);assert.equal(accepted.result.position[1],850);
 const changedMeta=p.fixtures.filter(f=>f.input.query==='node-different-metadata');assert.deepEqual(changedMeta.map(f=>f.result.metadata),[5,3,3,3,5]);
});
test('postprocessor refuses unresolved provider outcomes and admissions instead of inventing a valid point',()=>{
 const f=p.fixtures[1],input={current:f.input.current,destination:f.input.destination,metadata:17};
 for(const key of Object.keys(admitted))assert.throws(()=>processPoint(input,providers(f,[]),{...admitted,[key]:false}),RangeError);
 for(const key of ['validateWorld','metadata','primaryProjection','validateNavigation']){
  const supplied=providers(f,[]);supplied[key]=()=>({status:'unsupported',reason:key});const result=processPoint(input,supplied,admitted);
  assert.deepEqual(result,{status:'unsupported',reason:key,actorPositionCommitted:false});
 }
 const supplied=providers(p.fixtures[3],[]);supplied.secondaryProjection=()=>({status:'unsupported',reason:'secondary'});
 assert.deepEqual(processPoint(input,supplied,admitted),{status:'unsupported',reason:'secondary',actorPositionCommitted:false});
 assert.throws(()=>processPoint({...input,metadata:256},providers(f,[]),admitted),RangeError);
});
