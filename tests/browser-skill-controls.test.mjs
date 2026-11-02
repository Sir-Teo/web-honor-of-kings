import test from 'node:test';
import assert from 'node:assert/strict';
import {compileSimulation} from '../scripts/simulation.mjs';
const {mountSkillControls}=await compileSimulation("export{mountSkillControls}from'./browser-skill-controls';");
const pointer=(type,id=1,options={})=>Object.assign(new Event(type,{cancelable:true}),{pointerId:id,pointerType:'touch',button:0,clientX:100,clientY:100,...options});
class Button extends EventTarget{
  dataset;captured=new Set();classes=new Set();
  constructor(index){super();this.dataset={skill:String(index)};this.classList={remove:name=>this.classes.delete(name),toggle:(name,on)=>on?this.classes.add(name):this.classes.delete(name)};}
  setPointerCapture(id){this.captured.add(id);}
  hasPointerCapture(id){return this.captured.has(id);}
  releasePointerCapture(id){this.captured.delete(id);this.dispatchEvent(pointer('lostpointercapture',id));}
  send(type,id=1,options={}){this.dispatchEvent(pointer(type,id,options));}
}
function fixture(game){
  const oldWindow=Object.getOwnPropertyDescriptor(globalThis,'window'),oldDocument=Object.getOwnPropertyDescriptor(globalThis,'document');
  const win=new EventTarget(),doc=Object.assign(new EventTarget(),{hidden:false}),controller=new AbortController();
  Object.defineProperty(globalThis,'window',{value:win,configurable:true});Object.defineProperty(globalThis,'document',{value:doc,configurable:true});
  const buttons=[0,1,2].map(index=>new Button(index)),casts=[],previews=[];let allowed=true,preview=null;
  const controls=mountSkillControls(buttons,{canUse:()=>allowed&&(!game||!game.isPaused&&!game.matchResult),preview:(index,direction)=>{
    const accepted=game?game.previewSkill(index,direction):index!==null;preview=index===null?null:{index,direction};previews.push(preview);return accepted;},
    cast:index=>{game?.castSkill(index);casts.push({index,preview,captured:buttons.some(button=>button.hasPointerCapture(1))});},dragDirection:(_index,pixels)=>({x:pixels.x/110,y:pixels.y/110})},controller.signal);
  return{buttons,casts,previews,controls,win,doc,controller,set allowed(value){allowed=value;},get preview(){return preview;},
    dispose(){controller.abort();for(const[key,previous]of[['window',oldWindow],['document',oldDocument]]){if(previous)Object.defineProperty(globalThis,key,previous);else delete globalThis[key];}}};
}
const run=fn=>{const f=fixture();try{fn(f);}finally{f.dispose();}};

test('touch aims without casting, then consumes its owned preview exactly once after releasing capture',()=>run(f=>{
  const button=f.buttons[0];button.send('pointerdown');button.send('pointermove',1,{clientX:155,clientY:127.5});
  assert.equal(f.casts.length,0);assert.deepEqual(f.preview,{index:0,direction:{x:.5,y:.25}});assert.equal(f.controls.active,true);
  button.send('pointerup',1,{clientX:155,clientY:127.5});button.send('pointerup');assert.equal(f.casts.length,1);assert.deepEqual(f.casts[0],{index:0,preview:{index:0,direction:{x:.5,y:.25}},captured:false});
  assert.equal(f.preview,null);assert.equal(f.controls.active,false);assert.equal(button.hasPointerCapture(1),false);
}));
test('mouse preserves press-to-cast and never creates a touch gesture',()=>run(f=>{
  f.buttons[1].send('pointerdown',1,{pointerType:'mouse'});f.buttons[1].send('pointerup',1,{pointerType:'mouse'});
  assert.deepEqual(f.casts.map(c=>c.index),[1]);assert.equal(f.previews.length,0);assert.equal(f.controls.active,false);
}));
test('secondary mouse buttons cannot cast, while a nonprimary touch finger can own skill aim',()=>run(f=>{
  for(const button of [1,2,3,4])f.buttons[0].send('pointerdown',1,{pointerType:'mouse',button});
  assert.equal(f.casts.length,0);assert.equal(f.previews.length,0);assert.equal(f.controls.active,false);
  f.buttons[0].send('pointerdown',2,{isPrimary:false});assert.equal(f.controls.active,true);
  f.buttons[0].send('pointerup',2,{isPrimary:false});assert.deepEqual(f.casts.map(c=>c.index),[0]);
  f.buttons[1].send('pointerdown',1,{pointerType:'mouse',button:0});assert.deepEqual(f.casts.map(c=>c.index),[0,1]);
}));
test('a second skill finger cannot steal aim or cancel the owning finger',()=>run(f=>{
  f.buttons[0].send('pointerdown',1);f.buttons[1].send('pointerdown',2);
  f.buttons[1].send('pointermove',2,{clientX:140});f.buttons[0].send('pointercancel',2);f.buttons[0].send('lostpointercapture',2);f.buttons[1].send('pointerup',2);
  assert.deepEqual(f.preview,{index:0,direction:undefined});assert.equal(f.casts.length,0);assert.equal(f.controls.active,true);
  f.buttons[0].send('pointerup',1);assert.deepEqual(f.casts.map(c=>c.index),[0]);
}));
test('drag cancellation preserves its threshold, allows return to aim, and never casts an outside release',()=>run(f=>{
  const button=f.buttons[0];button.send('pointerdown');button.send('pointermove',1,{clientX:300});assert.equal(button.classes.has('aim-cancel'),true);
  button.send('pointerup',1,{clientX:300});assert.equal(f.casts.length,0);assert.equal(button.classes.has('aim-cancel'),false);
  button.send('pointerdown');button.send('pointermove',1,{clientX:300});button.send('pointermove',1,{clientX:155});assert.equal(button.classes.has('aim-cancel'),false);
  button.send('pointerup',1,{clientX:155});assert.equal(f.casts.length,1);
}));
test('external pause/overlay cancellation rejects the old release after controls resume and accepts a fresh press',()=>run(f=>{
  const button=f.buttons[0];button.send('pointerdown');f.allowed=false;f.controls.cancel();assert.equal(f.preview,null);assert.equal(button.hasPointerCapture(1),false);
  f.allowed=true;button.send('pointerup');assert.equal(f.casts.length,0);
  button.send('pointerdown');button.send('pointerup');assert.equal(f.casts.length,1);
}));
test('disabled controls reject new mouse/touch presses and cancel an owner when permission changes mid-drag',()=>run(f=>{
  const button=f.buttons[0];f.allowed=false;button.send('pointerdown');button.send('pointerdown',2,{pointerType:'mouse'});assert.equal(f.previews.length,0);assert.equal(f.casts.length,0);
  f.allowed=true;button.send('pointerdown');f.allowed=false;button.send('pointermove');assert.equal(f.controls.active,false);assert.equal(f.preview,null);
  f.allowed=true;button.send('pointerdown');f.allowed=false;button.send('pointerup');assert.equal(f.casts.length,0);
}));
test('matching pointercancel and capture loss discard the gesture without casting',()=>{
  for(const type of ['pointercancel','lostpointercapture'])run(f=>{
    const button=f.buttons[0];button.send('pointerdown');button.send('pointermove',1,{clientX:300});button.send(type);button.send('pointerup');
    assert.equal(f.controls.active,false);assert.equal(f.preview,null);assert.equal(f.casts.length,0);assert.equal(button.classes.has('aim-cancel'),false);
  });
});
test('blur, resize, hidden document and match disposal require a fresh press',()=>{
  for(const reason of ['blur','resize','hidden','abort'])run(f=>{
    f.buttons[0].send('pointerdown');
    if(reason==='hidden'){f.doc.hidden=true;f.doc.dispatchEvent(new Event('visibilitychange'));}
    else if(reason==='abort')f.controller.abort();else f.win.dispatchEvent(new Event(reason));
    f.buttons[0].send('pointerup');assert.equal(f.controls.active,false);assert.equal(f.casts.length,0);assert.equal(f.preview,null);
  });
});
test('disposal removes listeners and a visible-document notification does not cancel a live aim',()=>run(f=>{
  f.buttons[0].send('pointerdown');f.doc.dispatchEvent(new Event('visibilitychange'));assert.equal(f.controls.active,true);
  f.controller.abort();const previews=f.previews.length;f.buttons[0].send('pointerdown');f.buttons[0].send('pointerup');f.win.dispatchEvent(new Event('blur'));
  assert.equal(f.previews.length,previews);assert.equal(f.casts.length,0);
}));
test('real Game spends no mana after a cancelled paused touch, then accepts one fresh gesture',async()=>{
  const {loadSimulation}=await import('../scripts/simulation.mjs'),{Game}=await loadSimulation();
  const game=new Game('angela'),initial=game.snapshot().playerMana,f=fixture(game);
  try{
    f.buttons[0].send('pointerdown');assert.ok(game.sceneState().preview);
    game.setPaused(true);f.controls.cancel();game.setPaused(false);f.buttons[0].send('pointerup');
    assert.equal(game.snapshot().playerMana,initial);assert.equal(game.sceneState().preview,null);assert.equal(f.casts.length,0);
    f.buttons[0].send('pointerdown');f.buttons[0].send('pointermove',1,{clientX:155});f.buttons[0].send('pointerup',1,{clientX:155});
    assert.equal(game.snapshot().playerMana,initial-40);assert.equal(game.sceneState().preview,null);assert.equal(f.casts.length,1);
    f.buttons[0].send('pointerup');assert.equal(game.snapshot().playerMana,initial-40);
  }finally{f.dispose();}
});

test('a release outside the cancel radius never casts even without a preceding move event',()=>run(f=>{
 const button=f.buttons[0];button.send('pointerdown');button.send('pointerup',1,{clientX:300});
 assert.equal(f.casts.length,0);assert.equal(f.controls.active,false);assert.equal(f.preview,null);assert.equal(button.hasPointerCapture(1),false);
}));

test('a changed release position supplies the final aim once, after capture is released',()=>run(f=>{
 const button=f.buttons[0];button.send('pointerdown');button.send('pointermove',1,{clientX:155});
 button.send('pointerup',1,{clientX:122,clientY:144});button.send('pointerup',1,{clientX:122,clientY:144});
 assert.equal(f.casts.length,1);assert.deepEqual(f.casts[0],{index:0,preview:{index:0,direction:{x:.2,y:.4}},captured:false});
 assert.equal(f.preview,null);
}));

test('returning from the cancel zone only on release restores aim and accepts one cast',()=>run(f=>{
 const button=f.buttons[0];button.send('pointerdown');button.send('pointermove',1,{clientX:300});
 assert.equal(button.classes.has('aim-cancel'),true);button.send('pointerup',1,{clientX:155});
 assert.equal(f.casts.length,1);assert.deepEqual(f.casts[0].preview,{index:0,direction:{x:.5,y:0}});
 assert.equal(button.classes.has('aim-cancel'),false);assert.equal(f.controls.active,false);
}));

test('unchanged taps and already sampled releases preserve their aim without redundant preview calls',()=>run(f=>{
 const button=f.buttons[0];button.send('pointerdown');button.send('pointerup');
 assert.deepEqual(f.casts[0].preview,{index:0,direction:undefined});assert.equal(f.previews.length,2);
 button.send('pointerdown');button.send('pointermove',1,{clientX:155});const sampled=f.previews.length;
 button.send('pointerup',1,{clientX:155});assert.equal(f.previews.length,sampled+1);
 assert.deepEqual(f.casts[1].preview,{index:0,direction:{x:.5,y:0}});
}));

test('real Game rejects an outside endpoint, then spends exactly40 mana on a fresh release-only aim',async()=>{
 const {loadSimulation}=await import('../scripts/simulation.mjs'),{Game}=await loadSimulation();
 const game=new Game('angela'),initial=game.snapshot().playerMana,f=fixture(game);
 try{
  const button=f.buttons[0];button.send('pointerdown');button.send('pointerup',1,{clientX:300});
  assert.equal(game.snapshot().playerMana,initial);assert.equal(game.sceneState().preview,null);assert.equal(f.casts.length,0);
  button.send('pointerdown');button.send('pointerup',1,{clientX:155,clientY:122});
  assert.equal(game.snapshot().playerMana,initial-40);assert.equal(game.sceneState().preview,null);assert.equal(f.casts.length,1);
  assert.deepEqual(f.casts[0].preview,{index:0,direction:{x:.5,y:.2}});assert.equal(f.casts[0].captured,false);
 }finally{f.dispose();}
});
