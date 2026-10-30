import test from'node:test';import assert from'node:assert/strict';import fs from'node:fs';import{createHash}from'node:crypto';import{build}from'esbuild';
const raw=fs.readFileSync('public/reference/native-combat/angela-s1-touch-mapping.json'),p=JSON.parse(raw),sha=b=>createHash('sha256').update(b).digest('hex');const out=await build({entryPoints:['src/native-angela-touch-mapping.ts'],bundle:true,write:false,platform:'node',format:'esm'}),m=await import('data:text/javascript;base64,'+Buffer.from(out.outputFiles[0].text).toString('base64'));
test('active mapping retains source receipt and prior conditional-preview hashes',()=>{
 assert.equal(sha(raw),m.NATIVE_ANGELA_TOUCH_MAPPING.proofSha256);for(const[path,h]of Object.entries(p.dependencies))assert.equal(sha(fs.readFileSync(path)),h,path);for(const c of Object.values(p.captures))assert.equal(sha(Buffer.from(c.bytesHex,'hex')),c.receipt.sha256);
});
test('active radial clamp and form conversion match isolated ARM64 fixtures exactly',()=>{
 for(const q of p.isolatedActiveMappingFixtures){const r=m.nativeAngelaS1ActiveDragAxes(...q.screenDelta,q.formScale,q.cursorRadius);assert.deepEqual([r.x,r.y],q.nativeAxes);assert.equal(r.formDistance,q.nativeFormDistance);assert.equal(r.outerClamp,q.outerClamp);}
 assert.throws(()=>m.nativeAngelaS1ActiveDragAxes(1,2,0,110),RangeError);assert.throws(()=>m.nativeAngelaS1ActiveDragAxes(1,2,1,0),RangeError);
});
test('fresh deadzone, strategy and camera conditions stay explicit',()=>{
 assert.equal(p.conclusion.sourceSlot1ActivationRadiusForm,15);assert.equal(p.conclusion.fallbackCursorRadiusForm,110);assert.equal(p.conclusion.universalFixedDeadZoneClosed,false);assert.equal(p.conclusion.allStrategiesIdentityClosed,false);assert.equal(p.conclusion.activeCameraRotationObserved,false);assert.match(p.freshActivation.reanchor,/pointer−2/);
});
