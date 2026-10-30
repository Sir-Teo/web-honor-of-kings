import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {createHash} from 'node:crypto';
import {build} from 'esbuild';
const raw=await readFile('public/reference/native-combat/attack-search-reach.json'),p=JSON.parse(raw),sha=b=>createHash('sha256').update(b).digest('hex');
const bundle=await build({entryPoints:['src/native-attack-search-reach.ts'],bundle:true,write:false,format:'esm',platform:'node'});
const api=await import(`data:text/javascript;base64,${Buffer.from(bundle.outputFiles[0].text).toString('base64')}`);
const input=f=>({originRaw:f.originRaw,candidateRaw:f.candidateRaw,effectiveSlotRangeRaw:f.effectiveSlotRangeRaw,commonNativeFrame:true});
test('source range provenance and complete original predicate bytes remain pinned',async()=>{
 assert.equal(sha(raw),api.NATIVE_ATTACK_SEARCH_REACH_PROOF.sha256);
 assert.equal(sha(await readFile(p.dependency.path)),p.dependency.sha256);
 assert.equal(sha(Buffer.from(p.capture.codeBytesHex,'hex')),p.capture.codeSha256);
 assert.deepEqual(p.sourceConfiguredRanges,{'142':6500,'166':2800,'169':8250});assert.equal(p.fixtures.length,118);
});
test('all118 original ARM64 controls match exact center predicate including integer-wrap domain',()=>{
 for(const f of p.fixtures)assert.equal(api.nativeAttackSearchCenterPredicateS32(input(f)),f.inSearchReach,JSON.stringify(f));
 const wrapped=p.fixtures.find(f=>f.deltaWrapped&&f.effectiveSlotRangeRaw===1);
 assert.equal(wrapped.inSearchReach,true,'native SUBW aliases extreme coordinates to delta1');
 assert.throws(()=>api.nativeAttackSearchReachRaw(input(wrapped)),/wrap/);
});
test('ordinary helper preserves six configured range boundaries and ignores height/radius',()=>{
 for(const f of p.fixtures.filter(f=>!f.deltaWrapped&&f.effectiveSlotRangeRaw>=0))assert.equal(api.nativeAttackSearchReachRaw(input(f)),f.inSearchReach);
 const q={originRaw:[0,0,0],candidateRaw:[6500,2147483647,0],effectiveSlotRangeRaw:6500,commonNativeFrame:true};
 assert.equal(api.nativeAttackSearchReachRaw(q),true);
 assert.equal(api.nativeAttackSearchReachRaw({...q,candidateRaw:[6500,0,1]}),false,'no collision radius inflation');
 assert.equal(api.nativeAttackSearchReachRaw({...q,candidateRaw:[3,0,4],effectiveSlotRangeRaw:5}),true);
 assert.equal(api.nativeAttackSearchReachRaw({...q,candidateRaw:[3,0,5],effectiveSlotRangeRaw:5}),false);
});
test('unadmitted frame/float/negative ordinary ranges fail closed',()=>{
 const q={originRaw:[0,0,0],candidateRaw:[1,0,0],effectiveSlotRangeRaw:1,commonNativeFrame:true};
 assert.throws(()=>api.nativeAttackSearchReachRaw({...q,commonNativeFrame:false}));
 assert.throws(()=>api.nativeAttackSearchReachRaw({...q,effectiveSlotRangeRaw:-1}));
 assert.throws(()=>api.nativeAttackSearchReachRaw({...q,candidateRaw:[.5,0,0]}));
 assert.throws(()=>api.nativeAttackSearchReachRaw({...q,originRaw:[2147483648,0,0]}));
});
