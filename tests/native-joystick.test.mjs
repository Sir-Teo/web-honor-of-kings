import test from 'node:test';
import assert from 'node:assert/strict';
import {build} from 'esbuild';
const out=await build({entryPoints:['src/native-joystick.ts'],bundle:true,write:false,format:'esm',platform:'node'});
const j=await import(`data:text/javascript;base64,${Buffer.from(out.outputFiles[0].text).toString('base64')}`);
const config={formScale:2,offsetMin:{x:0,y:0},offsetMax:{x:600,y:600},displayMaxRadius:80,respondMinRadius:0,enableRespondMinRadius:true,dragFollow:false};
test('normal down clamps against original plus scaled offsets and reset restores rest state',()=>{
 const original={x:300,y:260};let s=j.downNativeJoystick({x:100,y:2000},original,config);
 assert.deepEqual(s.currentScreen,{x:300,y:1460});assert.deepEqual(s.targetScreen,original);assert.deepEqual(s.cursorAnchor,{x:0,y:0});
 s=j.moveNativeJoystick({x:500,y:1460},s,config);assert.deepEqual(s.cursorAnchor,{x:80,y:0});assert.deepEqual(s.rawAxisScreen,{x:200,y:0});
 assert.deepEqual(j.resetNativeJoystickAxis(original),{originalScreen:original,currentScreen:original,targetScreen:original,cursorAnchor:{x:0,y:0},rawAxisScreen:{x:0,y:0}});
});
test('cursor uses form units while raw direction keeps screen units; deadzone and tiny delta are separate',()=>{
 let s=j.resetNativeJoystickAxis({x:0,y:0});s=j.moveNativeJoystick({x:60,y:80},s,config);
 assert.deepEqual(s.cursorAnchor,{x:30,y:40});assert.deepEqual(s.rawAxisScreen,{x:60,y:80});
 const c={...config,respondMinRadius:60};assert.deepEqual(j.moveNativeJoystick({x:60,y:80},s,c).rawAxisScreen,{x:0,y:0});
 assert.deepEqual(j.moveNativeJoystick({x:0.0001,y:0},s,config).rawAxisScreen,s.rawAxisScreen);
});
test('optional follow target preserves cursor edge and updates one-third per native call',()=>{
 const c={...config,dragFollow:true};let s=j.downNativeJoystick({x:400,y:400},{x:300,y:260},c);
 s=j.moveNativeJoystick({x:800,y:400},s,c,p=>({x:s.currentScreen.x+p.x*c.formScale,y:s.currentScreen.y+p.y*c.formScale}));assert.deepEqual(s.cursorAnchor,{x:80,y:0});assert.deepEqual(s.targetScreen,{x:640,y:400});
 const n=j.stepNativeJoystickFollow(s,c);assert.deepEqual(n.currentScreen,{x:480,y:400});assert.equal(j.stepNativeJoystickFollow(s,config),s);
 const close={...s,currentScreen:{x:639.5,y:400}};assert.deepEqual(j.stepNativeJoystickFollow(close,c).currentScreen,s.targetScreen);
});
test('native vector equality threshold preserves tiny stored axis and follow requires actual projection',()=>{
 const s=j.resetNativeJoystickAxis({x:0,y:0},{x:0.000001,y:0});assert.deepEqual(s.rawAxisScreen,{x:0.000001,y:0});
 assert.ok(j.nativeAxisNearlyEqual({x:0,y:0},{x:0.000001,y:0}));assert.equal(j.nativeAxisNearlyEqual({x:0,y:0},{x:0.0001,y:0}),false);
 assert.throws(()=>j.moveNativeJoystick({x:1000,y:0},s,{...config,dragFollow:true}),/actual cursor transform/);
});
test('camera branch retains original world Z and browser surface mapping flips Y explicitly',()=>{
 assert.deepEqual(j.nativeAxisScreenToWorld({x:10,y:20},7),{x:10,y:20,z:7});
 const projected=j.nativeAxisScreenToWorld({x:10,y:20},7,p=>{assert.equal(p.z,0);return{x:p.x/2,y:p.y/2,z:-5};});assert.deepEqual(projected,{x:5,y:10,z:7});
 assert.deepEqual(j.clientToNativeScreen({x:110,y:70},{left:10,top:20,width:200,height:100},{width:400,height:200}),{x:200,y:100});
});
