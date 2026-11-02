import test from 'node:test';
import assert from 'node:assert/strict';
import {compileSimulation} from '../scripts/simulation.mjs';
const {mountNativeJoystick,clientToNativeScreen,downNativeJoystick,moveNativeJoystick,solveHudRect}=await compileSimulation(
  "export{mountNativeJoystick}from'./native-joystick-control';export{clientToNativeScreen,downNativeJoystick,moveNativeJoystick}from'./native-joystick';export{solveHudRect}from'./native-hud-layout';");
const pointer=(type,id=1,options={})=>Object.assign(new Event(type,{cancelable:true}),{pointerId:id,pointerType:'touch',button:0,clientX:190,clientY:230,...options});
function fixture(){
  const saved=['window','document'].map(k=>Object.getOwnPropertyDescriptor(globalThis,k));
  const win=new EventTarget(),doc=Object.assign(new EventTarget(),{hidden:false}),controller=new AbortController();
  Object.defineProperty(globalThis,'window',{value:win,configurable:true});Object.defineProperty(globalThis,'document',{value:doc,configurable:true});
  const rect={left:10,top:20,width:800,height:400},size={width:400,height:200},ringRect={left:140,top:180,width:100,height:100};
  const reads={surface:0,width:0,height:0,ring:0},ring={style:{transform:''},getBoundingClientRect(){reads.ring++;return{...ringRect};}},knob={style:{transform:''}};
  const shell={get clientWidth(){reads.width++;return size.width;},get clientHeight(){reads.height++;return size.height;},getBoundingClientRect(){reads.surface++;return{...rect};}};
  const zone=new EventTarget(),captured=new Set();zone.querySelector=selector=>selector==='.joystick-ring'?ring:knob;zone.closest=()=>shell;
  zone.hasPointerCapture=id=>captured.has(id);zone.setPointerCapture=id=>captured.add(id);zone.releasePointerCapture=id=>{captured.delete(id);zone.dispatchEvent(pointer('lostpointercapture',id));};
  const input={move:{x:0,y:0},aim:{x:1,y:0},pointerWorld:{x:0,y:0},attack:false,targetMode:'all'};let allowed=true;
  const controls=mountNativeJoystick(zone,input,controller.signal,()=>allowed);
  return{win,doc,controller,zone,captured,rect,size,ringRect,reads,ring,knob,input,controls,set allowed(v){allowed=v;},
    send:(type,id=1,options={})=>zone.dispatchEvent(pointer(type,id,options)),
    dispose(){controller.abort();['window','document'].forEach((k,i)=>{if(saved[i])Object.defineProperty(globalThis,k,saved[i]);else delete globalThis[k];});}};
}
function reference(f,down,moves){
  const screen=f.size,rect=f.rect,r=f.ringRect,project=p=>clientToNativeScreen(p,rect,screen),scale=solveHudRect('Form_Battle_Part_Joystick/Joystick',screen).scale;
  const config={formScale:scale,offsetMin:{x:0,y:0},offsetMax:{x:600,y:600},displayMaxRadius:80,respondMinRadius:0,enableRespondMinRadius:false,dragFollow:false};
  let state=downNativeJoystick(project(down),project({x:r.left+r.width/2,y:r.top+r.height/2}),config);
  for(const move of moves)state=moveNativeJoystick(project(move),state,config);
  const axis=state.rawAxisScreen,denominator=Math.max(80*scale,Math.hypot(axis.x,axis.y));
  return{input:{x:axis.x/denominator,y:-axis.y/denominator},ring:`translate(${state.currentScreen.x-state.originalScreen.x}px,${state.originalScreen.y-state.currentScreen.y}px)`,knob:`translate(${state.cursorAnchor.x*scale}px,${-state.cursorAnchor.y*scale}px)`};
}
const run=fn=>{const f=fixture();try{fn(f);}finally{f.dispose();}};
test('secondary mouse buttons do not capture or read geometry; a nonprimary touch still moves',()=>run(f=>{
  for(const button of [1,2,3,4])f.send('pointerdown',1,{pointerType:'mouse',button});
  assert.equal(f.controls.active,false);assert.equal(f.captured.size,0);assert.deepEqual(f.reads,{surface:0,width:0,height:0,ring:0});
  f.send('pointerdown',2,{isPrimary:false});f.send('pointermove',2,{isPrimary:false,clientX:260});
  assert.equal(f.controls.active,true);assert.ok(f.input.move.x>0);f.send('pointerup',2);assert.equal(f.controls.active,false);
  f.send('pointerdown',1,{pointerType:'mouse',button:0});assert.equal(f.controls.active,true);
}));
test('joystick snapshots layout once per gesture and performs no geometry reads during120 moves',()=>run(f=>{
  f.send('pointerdown');const initial={...f.reads};
  for(let i=0;i<120;i++)f.send('pointermove',1,{clientX:200+i,clientY:220-i/2});
  assert.deepEqual(f.reads,initial);assert.deepEqual(initial,{surface:1,width:1,height:1,ring:1});assert.equal(f.controls.active,true);
}));
test('scaled and offset surfaces preserve exact source direction and cursor formulas',()=>run(f=>{
  for(const down of [{x:190,y:230},{x:100,y:300},{x:800,y:30}]){
    f.send('pointerdown',1,{clientX:down.x,clientY:down.y});assert.deepEqual(f.input.move,{x:0,y:0});
    const moves=[{x:down.x+2,y:down.y-1},{x:down.x+100,y:down.y-85},{x:down.x-140,y:down.y+25}];
    for(const move of moves)f.send('pointermove',1,{clientX:move.x,clientY:move.y});
    const expected=reference(f,down,moves);assert.deepEqual(f.input.move,expected.input);assert.equal(f.ring.style.transform,expected.ring);assert.equal(f.knob.style.transform,expected.knob);
    f.send('pointerup');assert.deepEqual(f.input.move,{x:0,y:0});assert.equal(f.controls.active,false);assert.equal(f.ring.style.transform,'');assert.equal(f.knob.style.transform,'');
  }
}));
test('release and resize discard the geometry snapshot and a fresh press uses the new surface',()=>run(f=>{
  f.send('pointerdown');f.send('pointermove',1,{clientX:260});f.win.dispatchEvent(new Event('resize'));assert.equal(f.controls.active,false);assert.deepEqual(f.input.move,{x:0,y:0});
  f.rect.left=50;f.rect.top=40;f.rect.width=600;f.rect.height=300;f.size.width=900;f.size.height=450;f.ringRect.left=100;f.ringRect.top=200;
  f.send('pointermove',1,{clientX:400});assert.deepEqual(f.input.move,{x:0,y:0});
  f.send('pointerdown');f.send('pointermove',1,{clientX:260,clientY:190});const expected=reference(f,{x:190,y:230},[{x:260,y:190}]);assert.deepEqual(f.input.move,expected.input);assert.equal(f.knob.style.transform,expected.knob);
  assert.deepEqual(f.reads,{surface:2,width:2,height:2,ring:2});
}));
test('a second pointer cannot steal movement or trigger geometry work and release the owner',()=>run(f=>{
  f.send('pointerdown');f.send('pointermove',1,{clientX:250});const before={...f.input.move},reads={...f.reads};
  f.send('pointerdown',2);f.send('pointermove',2,{clientX:400});f.send('pointerup',2);f.send('pointercancel',2);f.send('lostpointercapture',2);
  assert.deepEqual(f.input.move,before);assert.deepEqual(f.reads,reads);assert.equal(f.controls.active,true);f.send('pointerup',1);assert.equal(f.controls.active,false);assert.equal(f.captured.size,0);
}));
test('capture loss, cancellation, blur and visibility loss clear movement and ignore stale events',()=>{
  for(const reason of ['lostpointercapture','pointercancel','blur','hidden'])run(f=>{
    f.send('pointerdown');f.send('pointermove',1,{clientX:260});
    if(reason==='hidden'){f.doc.hidden=true;f.doc.dispatchEvent(new Event('visibilitychange'));}else if(reason==='blur')f.win.dispatchEvent(new Event('blur'));else f.send(reason);
    assert.equal(f.controls.active,false);assert.deepEqual(f.input.move,{x:0,y:0});const reads={...f.reads};f.send('pointermove',1,{clientX:400});f.send('pointerup');assert.deepEqual(f.reads,reads);assert.deepEqual(f.input.move,{x:0,y:0});
  });
});
test('disabled movement rejects presses and cancels an owned gesture before reading geometry',()=>run(f=>{
  f.allowed=false;f.send('pointerdown');assert.deepEqual(f.reads,{surface:0,width:0,height:0,ring:0});assert.equal(f.controls.active,false);
  f.allowed=true;f.send('pointerdown');f.send('pointermove',1,{clientX:260});f.allowed=false;const reads={...f.reads};f.send('pointermove');assert.deepEqual(f.reads,reads);assert.equal(f.controls.active,false);assert.deepEqual(f.input.move,{x:0,y:0});
}));
test('disposal releases capture, zeroes movement and removes all gesture listeners',()=>run(f=>{
  f.send('pointerdown');f.send('pointermove',1,{clientX:260});f.controller.abort();assert.equal(f.controls.active,false);assert.equal(f.captured.size,0);assert.deepEqual(f.input.move,{x:0,y:0});
  const reads={...f.reads};f.send('pointerdown');f.send('pointermove',1,{clientX:400});f.win.dispatchEvent(new Event('resize'));assert.deepEqual(f.reads,reads);assert.equal(f.controls.active,false);
}));
