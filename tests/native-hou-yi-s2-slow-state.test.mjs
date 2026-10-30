import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {createHash} from 'node:crypto';
import {build} from 'esbuild';
const raw=await readFile('public/reference/native-combat/hou-yi-s2-slow-state.json'),p=JSON.parse(raw),sha=b=>createHash('sha256').update(b).digest('hex');
const bundle=await build({entryPoints:['src/native-hou-yi-s2-slow-state.ts'],bundle:true,write:false,format:'esm',platform:'node'});
const api=await import(`data:text/javascript;base64,${Buffer.from(bundle.outputFiles[0].text).toString('base64')}`);
test('prepared state proof stays independent from selected live immunity/lifecycle',async()=>{
 assert.equal(sha(raw),api.NATIVE_HOU_YI_S2_SLOW_STATE_PROOF.sha256);
 for(const d of Object.values(p.dependencies))assert.equal(sha(await readFile(d.path)),d.sha256);
 for(const c of p.code)assert.equal(sha(Buffer.from(c.bytesHex,'hex')),c.sha256);
 assert.equal(p.completeSlowLifecycleAdmitted,false);
});
test('all original suppression controls preserve zero/nonzero counter and context bypass polarity',()=>{
 for(const f of p.suppressionFixtures)assert.equal(api.nativeHouYiS2PreparedSlowSuppressed(f.counter10c,f.contextBypass),f.suppressed);
});
test('exit restores saved applied amount despite changed amount/resistance inputs',()=>{
 for(const f of p.exitFixtures){
  assert.deepEqual(f.addArguments,[f.savedApplied]);
  assert.equal(api.nativeHouYiS2PreparedSlowExit({previousPercent64:f.previousPercent64,recordedAppliedAmount114:f.savedApplied,ordinaryPercentMode:true,admittedSingleEffectExit:true}),f.nextPercent64);
 }
 assert.equal(p.exitFixtures[1].resistanceProperty44,9000);assert.equal(p.exitFixtures[1].savedApplied,1250);assert.equal(p.exitFixtures[1].nextPercent64,0);
 assert.throws(()=>api.nativeHouYiS2PreparedSlowExit({previousPercent64:-1250,recordedAppliedAmount114:1250,ordinaryPercentMode:true,admittedSingleEffectExit:false}));
});
test('registered duration leave preserves same-context state2 dispatch with snapshot admission limits',async()=>{
 const rawLeave=await readFile('public/reference/native-combat/hou-yi-s2-slow-leave.json'),leave=JSON.parse(rawLeave);
 assert.equal(sha(rawLeave),'64e5db004243a17891371adf7872653807b7c527009b297165ef689446383e7a');
 for(const d of Object.values(leave.dependencies))assert.equal(sha(await readFile(d.path)),d.sha256);
 for(const c of leave.code)assert.equal(sha(Buffer.from(c.bytesHex,'hex')),c.sha256);
 const body=leave.code.find(c=>c.name==='concrete leave body');
 assert.equal(Buffer.from(body.bytesHex,'hex').readUInt32LE(0x2eae3dc-0x2eae3b0),0x52800041,'native MOV w1,#2');
 assert.equal(leave.completeSlowLifecycleAdmitted,false);
});
