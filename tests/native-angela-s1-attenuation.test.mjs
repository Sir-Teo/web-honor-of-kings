import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {createHash} from 'node:crypto';
import {build} from 'esbuild';
const bytes=await readFile('public/reference/native-combat/angela-s1-attenuation.json'),p=JSON.parse(bytes);
const sha=b=>createHash('sha256').update(b).digest('hex');
const bundle=await build({entryPoints:['src/native-angela-s1-attenuation.ts'],bundle:true,write:false,format:'esm',platform:'node'});
const api=await import(`data:text/javascript;base64,${Buffer.from(bundle.outputFiles[0].text).toString('base64')}`);
const bits=x=>{const b=Buffer.alloc(4);b.writeFloatLE(x);return b.readUInt32LE().toString(16).padStart(8,'0');};
const call=x=>api.prepareNativeAngelaS1Attenuation({preparedNativeRayDistance:x,distancePolicy:'explicit-native-ray-scalar',fpcr:0});
test('selected source distance table converts authored log values to linear factors',async()=>{
 assert.equal(sha(bytes),api.NATIVE_ANGELA_S1_ATTENUATION_PROOF.sha256);
 assert.equal(p.sourceBinding.rawAttenuationPropertyId,315234292);assert.equal(p.sourceBinding.coneEnabled,false);
 assert.deepEqual(p.sourceBinding.curveToUseRaw,[0,0,0,-1,-1,1,-1]);
 assert.equal(p.tables[0].nativeScaling,0);assert.equal(p.tables[0].nativePoints[1][1],1);assert.equal(p.tables[0].nativePoints[5][1],0);
 assert.equal(p.tables[1].nativePoints[1][1],100,'separate table is not silently interpreted as gain');
 assert.equal(sha(await readFile('public/assets/native/audio/mei-lin/wwise-plan.json')),p.sources.plan.sha256);
 for(const c of p.code)assert.equal(sha(Buffer.from(c.bytesHex,'hex')),c.sha256);
});
test('guarded source gain arithmetic matches all114 original ARM64 selected-channel fixtures',()=>{
 assert.equal(p.hostFixtures.length,114);
 for(const fixture of p.hostFixtures){
  const out=call(fixture.preparedRayDistance);
  assert.deepEqual([out.rayFactor30,out.rayFactor34,out.rayFactor38].map(bits),fixture.factorBits,`native ray distance${fixture.preparedRayDistance}`);
 }
 assert.equal(call(0).rayFactor30,1);assert.equal(call(20).rayFactor30,0);assert.equal(call(100).rayFactor30,0);
});
test('unproved browser-distance/listener/mix state cannot be silently admitted',()=>{
 assert.equal(p.admission.liveDistanceOrListener,false);assert.equal(p.admission.finalMix,false);assert.equal(p.admission.playback,false);
 for(const v of [NaN,Infinity,-1])assert.throws(()=>call(v));
 assert.throws(()=>api.prepareNativeAngelaS1Attenuation({preparedNativeRayDistance:10,distancePolicy:'browser-world-distance',fpcr:0}));
 const out=call(10);assert.equal(out.liveDistanceObserved,false);assert.equal(out.playbackAdmitted,false);assert.equal(out.finalMix,false);
});
