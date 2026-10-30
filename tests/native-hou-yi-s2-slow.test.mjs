import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {createHash} from 'node:crypto';
import {build} from 'esbuild';
const raw=await readFile('public/reference/native-combat/hou-yi-s2-slow.json'),p=JSON.parse(raw),sha=b=>createHash('sha256').update(b).digest('hex');
const bundle=await build({entryPoints:['src/native-hou-yi-s2-slow.ts'],bundle:true,write:false,format:'esm',platform:'node'});
const api=await import(`data:text/javascript;base64,${Buffer.from(bundle.outputFiles[0].text).toString('base64')}`);
test('type7 is an explicit additional registration; complete slow lifecycle remains unadmitted',async()=>{
 assert.equal(sha(raw),api.NATIVE_HOU_YI_S2_SLOW_PROOF.sha256);
 for(const d of Object.values(p.dependencies))assert.equal(sha(await readFile(d.path)),d.sha256);
 assert.deepEqual(p.registration.additionalTypes,[7]);assert.equal(p.registration.selectedBattleDispatchObserved,false);
 assert.equal(api.NATIVE_HOU_YI_S2_SLOW_PROOF.completeSlowLifecycleAdmitted,false);
 for(const c of p.code)assert.equal(sha(Buffer.from(c.bytesHex,'hex')),c.sha256);
 for(const c of Object.values(p.captures))assert.equal(sha(Buffer.from(c.hex,'hex')),c.receipt.sha256);
});
test('original generic handler fixtures preserve resistance truncation and percent subtraction',()=>{
 for(const f of p.fixtures){
  const result=api.nativeHouYiS2PreparedSlowPercent({resolvedOrdinarySlotLevel:1+(f.sourceAmount-1250)/250,resistanceProperty44:f.resistanceProperty44,previousPercent64:f.previousPercent64,sourceOverlayOne:true,ordinaryPercentMode:true,controllerAllowsMutation:true});
  assert.equal(result.removedAmount,f.removeArguments[0]);assert.equal(result.nextPercent64,f.nextPercent64);
 }
});
test('immunity/arbitration admission is required; source durations are not silently collapsed',()=>{
 const input={resolvedOrdinarySlotLevel:1,resistanceProperty44:0,previousPercent64:0,sourceOverlayOne:true,ordinaryPercentMode:true,controllerAllowsMutation:true};
 assert.throws(()=>api.nativeHouYiS2PreparedSlowPercent({...input,controllerAllowsMutation:false}));
 assert.throws(()=>api.nativeHouYiS2PreparedSlowPercent({...input,resistanceProperty44:10001}));
 assert.equal(p.modifier.sourceRowDurationRaw,2000);assert.equal(p.modifier.authoredAgeDurationMs,5000);
});
test('selected2000ms replaces authored5000 only under explicit zero duration modifiers',async()=>{
 const rawDuration=await readFile('public/reference/native-combat/hou-yi-s2-slow-duration.json'),d=JSON.parse(rawDuration);
 assert.equal(sha(rawDuration),'623cd176d8ca66713c7210107288b5ba8c134a8f8e43be61f3b648a6579e4599');
 for(const dependency of Object.values(d.dependencies))assert.equal(sha(await readFile(dependency.path)),dependency.sha256);
 for(const c of d.code)assert.equal(sha(Buffer.from(c.bytesHex,'hex')),c.sha256);
 assert.equal(d.conditionalResult.durationMs,2000);assert.equal(d.conditionalResult.authoredAgeTrackMs,5000);
 assert.deepEqual(d.initialDurationFixtures.map(f=>f.originalRowDurationResult),[2000,2000,2000,2000]);
 assert.deepEqual(d.recipientModifierFixtures.map(f=>f.result),[2000,2000,2000,1333,1500]);
 assert.ok(d.remaining.some(s=>s.includes('immunity')));
});
