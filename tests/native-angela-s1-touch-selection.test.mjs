import test from'node:test';import assert from'node:assert/strict';import fs from'node:fs';import{createHash}from'node:crypto';import{build}from'esbuild';
const raw=fs.readFileSync('public/reference/native-combat/angela-s1-touch-selection.json'),p=JSON.parse(raw),sha=b=>createHash('sha256').update(b).digest('hex');const out=await build({entryPoints:['src/native-angela-touch-selection.ts'],bundle:true,write:false,platform:'node',format:'esm'}),m=await import('data:text/javascript;base64,'+Buffer.from(out.outputFiles[0].text).toString('base64'));
test('default source wheel, shape, size and installed strategy method slots are bound',()=>{
 assert.equal(sha(raw),m.NATIVE_ANGELA_TOUCH_SELECTION.proofSha256);for(const[path,h]of Object.entries(p.dependencies))assert.equal(sha(fs.readFileSync(path)),h,path);for(const c of Object.values(p.captures))assert.equal(sha(Buffer.from(c.bytesHex,'hex')),c.receipt.sha256);
 assert.equal(p.sourceFields.bWheelType.value,0);assert.equal(p.sourceFields.iSkillJoystickAeraWidth.value,210);assert.equal(p.sourceFields.bSkillCanUseShapeType.value,0);assert.equal(p.conclusion.ordinaryStrategyPresent,true);assert.equal(p.conclusion.ordinaryStrategyAdjustsCursor,false);
});
test('radius uses exact sizeDelta sentinel and qualified fallback',()=>{
 assert.equal(m.nativeAngelaS1CursorRadiusForm(0,210),110);assert.equal(m.nativeAngelaS1CursorRadiusForm(0,200),100);assert.equal(m.nativeAngelaS1CursorRadiusForm(0),110);assert.equal(m.nativeAngelaS1CursorRadiusForm(1,200),110);assert.match(p.radius.correction,/sizeDelta.x/);
});
test('matched scale agrees with retained ARM64 ratio selection fixtures',()=>{
 for(const q of p.isolatedFormScaleFixtures)assert.equal(m.nativeAngelaS1MatchedFormScale(q.widthValue,q.heightValue,q.referenceWidth,q.referenceHeight,q.preferLargerRatio),q.nativeScale);
 assert.throws(()=>m.nativeAngelaS1MatchedFormScale(1280,720,0,720,false),RangeError);
});
test('fresh indicator mode and unresolved centers are distinct from source wheel mode',()=>{
 assert.equal(p.conclusion.ordinaryJoystickMode,0);assert.equal(p.conclusion.managerInitialIndicatorMode,1);assert.equal(p.conclusion.actualMatchedFormScaleKnown,false);assert.equal(p.conclusion.actualInitialCurrentCenterObserved,false);assert.equal(p.conclusion.cameraIdentityStillConditional,true);
});
