import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {createHash} from 'node:crypto';
import {build} from 'esbuild';
const b=await build({entryPoints:['src/native-navigation-query.ts'],bundle:true,write:false,format:'esm',platform:'node'});
const m=await import('data:text/javascript;base64,'+Buffer.from(b.outputFiles[0].text).toString('base64'));
const p=JSON.parse(await readFile('public/reference/native-navigation/query-boundary.json'));
test('triangle mask helper matches isolated captured ARM64 branches including signed exclusion',()=>{
 assert.equal(p.fixtures.length,336);
 for(const f of p.fixtures)assert.equal(m.nativeNavigationLayerAdmitted(f.flags,f.include,f.exclude),f.accepted,JSON.stringify(f));
 assert.throws(()=>m.nativeNavigationLayerAdmitted(1,.5,0),RangeError);
});
test('query proof binds source bytes and avoids active mesh/radius assertions',async()=>{
 for(const c of p.sourceCode)assert.equal(createHash('sha256').update(Buffer.from(c.bytesHex,'hex')).digest('hex'),c.sha256);
 assert.equal(createHash('sha256').update(await readFile('public'+p.dependency.url)).digest('hex'),p.dependency.sha256);
 assert.equal(p.admission.triangleLayerFlagMaskEstablished,true);
 for(const k of ['activeReceiverTypeEstablished','primaryNavVsNav2SelectedForWalkEstablished','actorRadiusOrDynamicCutHandlingEstablished','activeNavVID9Established'])assert.equal(p.admission[k],false);
});
