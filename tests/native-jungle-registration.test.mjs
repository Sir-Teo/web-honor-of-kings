import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {createHash} from 'node:crypto';
import {build} from 'esbuild';
const raw=await readFile('public/reference/native-entities/jungle-registration-entry.json'),p=JSON.parse(raw);
const sha=b=>createHash('sha256').update(b).digest('hex');
const built=await build({entryPoints:['src/native-jungle-registration.ts'],bundle:true,write:false,format:'esm',platform:'node'});
const {nativeJungleRegistrationPrepared:run}=await import('data:text/javascript;base64,'+Buffer.from(built.outputFiles[0].text).toString('base64'));
const guards={actualBaseInitializerOrMapRegisterEntry:true,readableRawCandidateAndOwnerLifetime:true,
 commonClassTrueAfterReviveAndSoldierFalse:true,dictionaryProvidersHaveOnlyDeclaredEffects:true,
 preallocatedNonGrowthVectorCapacity:true,mapObserver2cZero:true,assertionProviderReturnsWithoutMutation:true,
 providersNonreentrantAndPreserveInputs:true};

test('whole original registration/base-initializer fixtures match conditional helper including UID wrap and rejection ordering',()=>{
 assert.equal(p.fixtures.length,42);
 for(const f of p.fixtures){const expected={...f};delete expected.input;delete expected.referenceCountAfter;
  assert.deepEqual(run({...f.input,existingVectorGeneration:f.input.existingVectorGeneration??null},guards),expected);}
 const collision=p.fixtures.find(f=>f.input.operation==='initialize'&&f.input.uid===0&&f.input.uids[0]===1&&f.input.enabled&&f.input.ownerActive);
 assert.equal(collision.uidAfter,1);assert.equal(collision.vectorAfter.length,0);assert.deepEqual(collision.events,[{kind:'uid-lookup',uid:1,present:true}]);
 const disabled=p.fixtures.find(f=>f.input.operation==='initialize'&&f.input.uid===0&&!f.input.enabled);
 assert.equal(disabled.uidAfter,1);assert.equal(disabled.counterAfter,1);assert.deepEqual(disabled.events,[]);
 const directZero=p.fixtures.find(f=>f.input.operation==='register'&&f.input.uid===0&&f.input.enabled&&f.input.ownerActive);
 assert.equal(directZero.uidAfter,0);assert.equal(directZero.events[1].uid,0);
});

test('vector duplicate assertion is distinct from UID gate and raw owner generation is not a validity guard',()=>{
 const duplicate=p.fixtures.find(f=>f.input.existingVectorGeneration===7);
 assert.deepEqual(duplicate.events.at(-1),{kind:'vector-assert',passed:false});assert.equal(duplicate.vectorAfter.length,2);
 const stale=p.fixtures.find(f=>f.input.existingVectorGeneration===8);
 assert.deepEqual(stale.events.at(-1),{kind:'vector-assert',passed:true});
 const owner=p.fixtures.find(f=>f.input.ownerHandleGeneration===999);
 assert.deepEqual(owner.vectorAfter,p.fixtures[0].vectorAfter);
 const uidGate=p.fixtures.find(f=>f.input.operation==='register'&&f.input.uids.includes(f.input.uid)&&f.input.enabled&&f.input.ownerActive);
 assert.equal(uidGate.vectorAfter.length,0);assert.equal(uidGate.events.length,1);
});

test('registration helper rejects missing contracts and unsupported source-shaped inputs',()=>{
 const input={...p.fixtures[0].input,existingVectorGeneration:null};
 for(const k of Object.keys(guards))assert.throws(()=>run(input,{...guards,[k]:false}),/guards/);
 assert.throws(()=>run(input,{}),/guards/);
 assert.throws(()=>run({...input,uid:-1},guards),/uint32/);
 assert.throws(()=>run({...input,counter:4294967296},guards),/uint32/);
 assert.throws(()=>run({...input,uids:[3,3]},guards),/unique/);
 assert.throws(()=>run({...input,operation:'initialize',candidateNull:true},guards),/readable/);
 assert.throws(()=>run({...input,enabled:1},guards),/predicate/);
 assert.throws(()=>run({...input,existingVectorGeneration:undefined},guards),/uint32/);
});

test('registration proof pins exact source and preserves the unresolved initial activation/order boundary',async()=>{
 assert.equal(sha(raw),'77209245df438a969fcc31573cffc6484e9a1b61224d00d680e8c45dc50c5453');
 for(const s of p.source){const b=Buffer.from(s.bytesHex,'hex');assert.equal(b.length,s.length);assert.equal(sha(b),s.sha256);}
 for(const d of [...p.dependencies,p.fixtureProgram,p.helper,...p.fixtureInfrastructure])assert.equal(sha(await readFile(d.path)),d.sha256);
 assert.equal(p.source[0].rva,'0x3d665d0');assert.equal(p.source[0].length,0x1064);
 assert.equal(p.contract.targetCalls,0);assert.equal(p.contract.initialSceneVisitationAdmitted,false);
 assert.equal(p.contract.initialCampSetAdmitted,false);assert.equal(p.contract.initialCampOrderAdmitted,false);
 assert.equal(p.authored.groupCount,35);assert.equal(p.authored.allEnableProbZero,true);
 assert.match(p.authored.orderMeaning,/not native lifecycle/);assert.match(p.limits.join(' '),/Raw candidate/);
});
