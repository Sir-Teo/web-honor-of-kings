import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {createHash} from 'node:crypto';
import {build} from 'esbuild';
const bytes=await readFile('public/reference/native-combat/angela-s1-rtpc-curves.json'),p=JSON.parse(bytes);
const sha=b=>createHash('sha256').update(b).digest('hex');
const bundle=await build({entryPoints:['src/native-angela-s1-rtpc-curves.ts'],bundle:true,write:false,format:'esm',platform:'node'});
const api=await import(`data:text/javascript;base64,${Buffer.from(bundle.outputFiles[0].text).toString('base64')}`);
const bits=x=>{const b=Buffer.alloc(4);b.writeFloatLE(x);return b.readUInt32LE().toString(16).padStart(8,'0');};
test('parser installs exact source HIRC curve ID/parameter/scaling and padded endpoints',()=>{
 assert.equal(sha(bytes),api.NATIVE_ANGELA_S1_RTPC_CURVE_PROOF.sha256);
 assert.equal(p.curves.length,2);
 assert.deepEqual(p.curves.map(c=>c.installationArguments.parameterId),[39,0]);
 assert.deepEqual(p.curves.map(c=>c.installationArguments.curveId),[223869751,228533585]);
 for(const c of p.curves){
  assert.equal(c.installationArguments.rtpcId,1221953477);assert.equal(c.nativeScaling,2);
  assert.equal(c.nativePointCount,6);assert.equal(c.initialCachedIndex,1);
  assert.equal(c.contextRegistration.registeredSubscriberIdentityMatches,true);assert.equal(c.contextRegistration.notificationReturned,true);assert.equal(c.contextRegistration.proxySubscriberCount,0);assert.equal(c.contextRegistration.actualSelectedContextObserved,false);
  assert.equal(c.nativePoints[0][0],-3.4028234663852886e38);assert.equal(c.nativePoints[5][0],3.4028234663852886e38);
  assert.equal(c.nativePoints[0][1],c.nativePoints[1][1]);assert.equal(c.nativePoints[4][1],c.nativePoints[5][1]);
 }
 for(const c of p.code)assert.equal(sha(Buffer.from(c.bytesHex,'hex')),c.sha256);
});
test('guarded arithmetic matches all native host fixtures within admitted input interval',()=>{
 for(const c of p.curves)for(const f of c.evaluationFixtures.filter(f=>f.preparedDefault>=0&&f.preparedDefault<=1)){
  const out=api.prepareNativeAngelaS1RtpcCurve({parameterId:c.installationArguments.parameterId,effectiveRtpcValue:f.preparedDefault,contextPolicy:'explicit-prepared-value',fpcr:0});
  assert.equal(bits(out.rawAggregate),f.outputBits,`parameter${c.installationArguments.parameterId} input${f.preparedDefault}`);
  assert.equal(out.playbackAdmitted,false);assert.equal(out.finalMixGain,false);
 }
});
test('no current-context resolution or playable-route permission is inferred',()=>{
 assert.equal(p.admission.selectedLiveOverrideContext,false);assert.equal(p.admission.playback,false);
 const call=x=>api.prepareNativeAngelaS1RtpcCurve({parameterId:0,effectiveRtpcValue:x,contextPolicy:'explicit-prepared-value',fpcr:0});
 for(const v of [NaN,Infinity,-1,2])assert.throws(()=>call(v));
 assert.throws(()=>api.prepareNativeAngelaS1RtpcCurve({parameterId:39,effectiveRtpcValue:0,contextPolicy:'packaged-default-is-live',fpcr:0}));
 assert.equal(call(0).rawAggregate,0);
 assert.equal(api.prepareNativeAngelaS1RtpcCurve({parameterId:39,effectiveRtpcValue:0,contextPolicy:'explicit-prepared-value',fpcr:0}).rawAggregate,-764.6162109375);
});
