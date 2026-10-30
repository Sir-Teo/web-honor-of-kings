import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
import {build} from 'esbuild';
const p=JSON.parse(readFileSync('public/reference/native-navigation/player-request-routes.json'));
const b=await build({entryPoints:['src/native-navigation-selection.ts'],bundle:true,write:false,platform:'node',format:'esm'});
const m=await import('data:text/javascript;base64,'+Buffer.from(b.outputFiles[0].text).toString('base64'));
test('instance selection matches96 captured ARM64 leaf fixtures and does not invent array bounds',()=>{
 assert.equal(p.selectorFixtures.length,96);
 for(const f of p.selectorFixtures)assert.deepEqual(m.nativeNavigationInstanceRoute(f),{branch:f.branch,arrayIndex:f.arrayIndex});
 assert.deepEqual(m.nativeNavigationInstanceRoute({extraValid:false,otherValid:false,flagE4:false,flagE7:false,arrayCount:3,indexFA:255}),{branch:'array58',arrayIndex:255});
 assert.throws(()=>m.nativeNavigationInstanceRoute({arrayCount:0,indexFA:256}),RangeError);
});
test('destination admission is kept distinct from joystick and collision claims',()=>{
 assert.equal(p.admission.destinationRequestPrimaryInstanceSelectionEstablished,true);
 assert.equal(p.admission.destinationRequestEntity1e0RawEstablished,true);
 assert.equal(p.admission.destinationRequestRadiusRawEstablished,false);
 assert.equal(p.admission.ordinaryDirectionBypassesPreparedPathControllerEstablished,true);
 assert.equal(p.admission.ordinaryJoystickNativePathQueryEstablished,false);
 assert.equal(p.admission.exactPlayerJoystickQueueToUniformCausalChainEstablished,false);
 assert.equal(p.admission.nativeCollisionOrAstarPortEstablished,false);
});
test('request route source and fresh byte receipts stay hash bound',()=>{
 const sha=b=>createHash('sha256').update(b).digest('hex');
 for(const c of p.sourceCode)assert.equal(sha(Buffer.from(c.bytesHex,'hex')),c.sha256);
 for(const c of Object.values(p.captures))assert.equal(sha(Buffer.from(c.bytesHex,'hex')),c.receipt.sha256);
});
