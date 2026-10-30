import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {createHash} from 'node:crypto';
import {build} from 'esbuild';
const raw=await readFile('public/reference/native-entities/hero-xp-progression.json'),p=JSON.parse(raw);
const sha=b=>createHash('sha256').update(b).digest('hex');
const bundle=await build({entryPoints:['src/native-hero-xp.ts'],bundle:true,platform:'node',format:'esm',write:false});
const api=await import('data:text/javascript;base64,'+Buffer.from(bundle.outputFiles[0].text).toString('base64'));
const guard={ordinarySoulGrowAndUnchangedXpObservers:true};
test('three configured heroes replay82 original scalar fixtures including carry, zero delta and cap refresh',()=>{
 assert.equal(p.scalarFixtures.length,82);
 for(const hero of [142,166,169])for(const f of p.scalarFixtures){
  const r=api.advanceNativeHeroXpPrepared(hero,{level:f.level,xp:f.xp},f.award,guard);
  assert.equal(r.level,f.nextLevel);assert.equal(r.xp,f.nextXp);assert.equal(r.xpNext,f.nextThreshold);assert.deepEqual(r.levelSetterRequests,f.levelSetterRequests);assert.equal(r.cap,15);assert.equal(r.poolCallbacksExecuted,false);
 }
 assert.deepEqual(api.advanceNativeHeroXpPrepared(169,{level:1,xp:0},180,guard).levelSetterRequests,[2]);
 assert.equal(api.advanceNativeHeroXpPrepared(169,{level:1,xp:0},180,guard).xp,20);
 const cap=api.advanceNativeHeroXpPrepared(169,{level:15,xp:2202},0,guard);assert.deepEqual(cap.levelSetterRequests,[15]);assert.equal(cap.xp,2202);
});
test('threshold and required-for-level utilities match original refresh/aggregate consumers for allthree heroes',()=>{
 assert.equal(p.queryFixtures.length,93);
 for(const f of p.queryFixtures.filter(f=>!f.missingRow&&f.level>=1)){
  assert.equal(f.originalConsumer,true);assert.equal(f.preparedRowLookup,true);
  assert.equal(f.kind==='refresh'?api.nativeHeroXpThreshold(f.hero,f.level):api.nativeHeroXpRequiredForLevel(f.hero,f.level),f.result);
 }
 assert.equal(api.nativeHeroXpRequiredForLevel(142,4),904);assert.equal(api.nativeHeroXpThreshold(166,1),160);
});
test('selected raw rows and guards authenticate group1 separately from contextselector0 and allocation4',async()=>{
 assert.equal(sha(raw),'79fc22e127dcde31d142d9c7950134768f7eab6bc3a76aa52b32c2c1fcb38d2b');assert.equal(api.NATIVE_HERO_XP_SOURCE.sha256,sha(raw));assert.equal(p.profile.groupId,1);assert.equal(p.profile.contextSelectorRaw,0);assert.equal(p.current.remapFlag30,0);
 assert.equal(p.current.selectedRows.length,25);assert.equal(p.table.nativeId,158);assert.equal(p.table.fullCurrentSourceEquality,true);
 for(const r of p.current.selectedRows){const b=Buffer.from(r.rawRowHex,'hex');assert.equal(b.length,48);assert.equal(sha(b),r.sha256);assert.equal(b.readUInt32LE(0),1);assert.equal(b.readUInt32LE(4),r.level);assert.equal(b.readUInt32LE(8),r.threshold);assert.equal(p.profile.thresholds[r.level-1],r.threshold);}
 for(const d of p.dependencies)assert.equal(sha(await readFile(d.path)),d.sha256);
 for(const c of p.code){const b=Buffer.from(c.bytesHex,'hex');assert.equal(b.length,c.length);assert.equal(sha(b),c.sha256);}
 for(const c of Object.values(p.captures)){assert.equal(c.stableUsedBytes,true);assert.equal(c.usedMappingsEqual,true);assert.equal(c.frame5c,428);}
 assert.equal(p.admission.actualNativeXpGrantObserved,false);assert.equal(p.admission.allXpObserversAndModifiersClosed,false);
});
test('prepared source edge fixtures preserve zero-cost/zero-cap and signedword boundaries without admitting invalid normal profiles',()=>{
 const e=p.edgeFixtures;assert.equal(e.length,4);assert.deepEqual(e.find(x=>x.label==='zero-threshold-chain').levelSetterRequests,[2,3,3]);assert.equal(e.find(x=>x.label==='zero-cap-missing-row').nextLevel,0);
 assert.equal(p.scalarFixtures.find(x=>x.xp===150&&x.award===-200).nextXp,-50);assert.equal(p.scalarFixtures.find(x=>x.award===2147483647).nextXp,-2147483489);
 for(const hero of [0,170,NaN])assert.throws(()=>api.nativeHeroXpThreshold(hero,1));
 for(const level of [0,16,1.5,NaN])assert.throws(()=>api.nativeHeroXpRequiredForLevel(169,level));
 for(const value of [2147483648,-2147483649,0.5,Infinity])assert.throws(()=>api.advanceNativeHeroXpPrepared(169,{level:1,xp:0},value,guard));
 assert.throws(()=>api.advanceNativeHeroXpPrepared(169,{level:1,xp:0},1,{ordinarySoulGrowAndUnchangedXpObservers:false}));
});
