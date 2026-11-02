import test from 'node:test';
import assert from 'node:assert/strict';
import {compileSimulation} from '../scripts/simulation.mjs';
const {mountAttackControls,Game,BrowserNativeFrameClock,sourceToSimulation}=await compileSimulation("export{mountAttackControls}from'./browser-attack-controls';export{Game}from'./game';export{BrowserNativeFrameClock}from'./browser-native-frame-clock';export{sourceToSimulation}from'./native-layout';");
const pointer=(type,id=1,options={})=>Object.assign(new Event(type,{cancelable:true}),{pointerId:id,pointerType:'touch',button:0,clientX:100,clientY:100,...options});
class Surface extends EventTarget{
  captured=new Set();
  constructor(win,mode){super();this.win=win;this.dataset=mode?{target:mode}:{};}
  setPointerCapture(id){this.captured.add(id);}
  hasPointerCapture(id){return this.captured.has(id);}
  releasePointerCapture(id){this.captured.delete(id);this.win.dispatchEvent(pointer('lostpointercapture',id));}
  send(type,id=1,options={}){this.dispatchEvent(pointer(type,id,options));}
}
function fixture(game){
  const oldWindow=Object.getOwnPropertyDescriptor(globalThis,'window'),oldDocument=Object.getOwnPropertyDescriptor(globalThis,'document');
  const win=new EventTarget(),doc=Object.assign(new EventTarget(),{hidden:false}),controller=new AbortController();
  Object.defineProperty(globalThis,'window',{value:win,configurable:true});Object.defineProperty(globalThis,'document',{value:doc,configurable:true});
  const canvas=new Surface(win),buttons=['all','minion','structure'].map(mode=>new Surface(win,mode));
  const input={move:{x:0,y:0},aim:{x:1,y:0},pointerWorld:{x:0,y:0},attack:false},samples=[],aims=[];let allowed=true,advance=true;
  game?.setInput(input);
  const controls=mountAttackControls(canvas,buttons,input,{canUse:()=>allowed&&(!game||!game.isPaused&&!game.matchResult),aim:(x,y)=>aims.push([x,y]),advanceActors:ms=>{
    samples.push({attack:input.attack,mode:input.targetMode});return game?game.updateNativeActors(ms):advance;
  }},controller.signal);
  return{canvas,buttons,controls,input,samples,aims,win,doc,controller,
    get allowed(){return allowed;},set allowed(v){allowed=v;},set advance(v){advance=v;},
    release(id=1,type='pointerup'){win.dispatchEvent(pointer(type,id));},
    tap(index=0,id=1){buttons[index].send('pointerdown',id);win.dispatchEvent(pointer('pointerup',id));},
    dispose(){controller.abort();for(const[key,previous]of[['window',oldWindow],['document',oldDocument]]){if(previous)Object.defineProperty(globalThis,key,previous);else delete globalThis[key];}},
  };
}
const run=fn=>{const f=fixture();try{fn(f);}finally{f.dispose();}};

test('a completed tap survives render samples and automatic capture loss until exactly one Actor phase',()=>run(f=>{
  f.tap();assert.equal(f.buttons[0].captured.size,0);
  for(let i=0;i<8;i++){f.controls.sample();assert.equal(f.input.attack,false);}
  f.controls.advanceActors(66);assert.deepEqual(f.samples,[{attack:true,mode:'all'}]);assert.equal(f.input.attack,false);
  f.controls.advanceActors(66);assert.deepEqual(f.samples[1],{attack:false,mode:'all'});
}));
test('only an actual Actor phase consumes a tap; an absent phase preserves it',()=>run(f=>{
  f.tap(1);f.advance=false;assert.equal(f.controls.advanceActors(66),false);f.advance=true;assert.equal(f.controls.advanceActors(66),true);
  f.controls.advanceActors(66);assert.deepEqual(f.samples,[{attack:true,mode:'minion'},{attack:true,mode:'minion'},{attack:false,mode:'all'}]);
}));
test('latest unsampled press coalesces target modes instead of making an attack backlog',()=>run(f=>{
  f.tap(1);f.tap(2,2);f.release(999,'pointercancel');f.controls.advanceActors(66);f.controls.advanceActors(66);
  assert.deepEqual(f.samples,[{attack:true,mode:'structure'},{attack:false,mode:'all'}]);
}));
test('held pointers retain their modes and releasing one finger leaves another active',()=>run(f=>{
  f.buttons[1].send('pointerdown',1);f.controls.advanceActors(66);f.buttons[2].send('pointerdown',2);f.controls.advanceActors(66);
  f.release(2);f.controls.advanceActors(66);f.release(1);f.controls.advanceActors(66);
  assert.deepEqual(f.samples,[{attack:true,mode:'minion'},{attack:true,mode:'structure'},{attack:true,mode:'minion'},{attack:false,mode:'all'}]);
}));
test('a duplicate or foreign down cannot steal an owned pointer; right clicks and touch canvas presses do not attack',()=>run(f=>{
  f.canvas.send('pointerdown');f.canvas.send('pointerdown',1,{pointerType:'mouse',button:2});f.buttons[0].send('pointerdown',1,{pointerType:'mouse',button:2});f.controls.advanceActors(66);assert.equal(f.samples[0].attack,false);
  f.buttons[1].send('pointerdown',1);f.buttons[2].send('pointerdown',1);f.controls.advanceActors(66);assert.equal(f.samples[1].mode,'minion');
}));
test('mouse canvas press aims once and a short release retains its attack',()=>run(f=>{
  f.canvas.send('pointerdown',1,{pointerType:'mouse',clientX:23,clientY:45});f.release();f.controls.advanceActors(66);
  assert.deepEqual(f.aims,[[23,45]]);assert.equal(f.samples[0].attack,true);
}));
test('Space/Z/C taps preserve their target mode; repeats cannot create another edge after release or cancellation',()=>run(f=>{
  for(const[key,mode]of[[' ','all'],['z','minion'],['c','structure']]){
    f.controls.keyChange(key,true,false);f.controls.keyChange(key,false,false);f.controls.advanceActors(66);assert.deepEqual(f.samples.at(-1),{attack:true,mode});
    f.controls.keyChange(key,true,true);f.controls.advanceActors(66);assert.equal(f.samples.at(-1).attack,false);
  }
  f.controls.keyChange('z',true,false);f.controls.cancel();f.controls.keyChange('z',true,true);f.controls.advanceActors(66);assert.equal(f.samples.at(-1).attack,false);
}));
test('a fresh target tap overrides held input for one Actor; ordinary held key priority resumes afterwards',()=>run(f=>{
  f.controls.keyChange('z',true,false);f.controls.advanceActors(66);f.tap(2);f.controls.advanceActors(66);f.controls.advanceActors(66);
  assert.deepEqual(f.samples,[{attack:true,mode:'minion'},{attack:true,mode:'structure'},{attack:true,mode:'minion'}]);
}));
test('cancel or unexpected capture loss discards that pointer edge while another finger remains held',()=>{
  for(const reason of ['pointercancel','lostpointercapture'])run(f=>{
    f.buttons[1].send('pointerdown',1);f.controls.advanceActors(66);f.buttons[2].send('pointerdown',2);f.release(2,reason);f.controls.advanceActors(66);
    assert.equal(f.samples.at(-1).mode,'minion');assert.equal(f.buttons[2].captured.size,0);
    f.release(1);f.controls.advanceActors(66);assert.equal(f.samples.at(-1).attack,false);
  });
});
test('blur, resize, hidden, explicit reset and disabled controls clear held and completed input before a pending flush',()=>{
  for(const reason of ['blur','resize','hidden','reset','disabled'])run(f=>{
    f.tap(1);f.buttons[2].send('pointerdown',2);f.controls.keyChange(' ',true,false);
    if(reason==='hidden'){f.doc.hidden=true;f.doc.dispatchEvent(new Event('visibilitychange'));}
    else if(reason==='reset')f.controls.cancel();else if(reason==='disabled')f.allowed=false;else f.win.dispatchEvent(new Event(reason));
    f.controls.advanceActors(66);assert.deepEqual(f.samples.at(-1),{attack:false,mode:'all'});assert.ok(f.buttons.every(b=>b.captured.size===0));
    f.allowed=true;f.release(2);f.controls.advanceActors(66);assert.equal(f.samples.at(-1).attack,false);
    f.tap();f.controls.advanceActors(66);assert.equal(f.samples.at(-1).attack,true);
  });
});
test('disabled presses do not arm an edge or aim, and disposal removes listeners and capture',()=>run(f=>{
  f.allowed=false;f.tap();f.canvas.send('pointerdown',1,{pointerType:'mouse'});f.controls.keyChange('z',true,false);f.allowed=true;f.controls.advanceActors(66);assert.equal(f.samples[0].attack,false);assert.deepEqual(f.aims,[]);
  f.buttons[0].send('pointerdown');f.controller.abort();assert.equal(f.buttons[0].captured.size,0);f.tap(1);f.controls.advanceActors(66);assert.equal(f.samples.at(-1).attack,false);
}));

const point=(x,z=0)=>sourceToSimulation({x:-20+x/1000,z:-20+z/1000});
function gameFixture(hero='angela'){
  const g=new Game(hero),p=g.player;g.units=[p];p.pos=point(0);p.hp=p.maxHp=p.mana=p.maxMana=10000;p.attack=333;p.power=0;p.skillRanks=[1,1,1];
  g.waveScheduler={update:()=>[],nextBatchSeconds:Infinity};g.jungleCamps.advanceTo=()=>[];g.updateBot=g.advanceHeroRegeneration=g.advanceManaRegeneration=g.deliverArthurPassive=g.advanceArthurPassiveActions=()=>{};
  const target=g.createUnit('hero','red',point(3000),{heroId:'arthur',hp:50000,maxHp:50000,armor:0}),f=fixture(g),clock=new BrowserNativeFrameClock();
  return{...f,g,p,target,step(now,running=true){f.controls.sample();for(const e of clock.advance(now,running).events){if(e.kind==='logic')g.updateNativeLogic(e.delta);else if(e.kind==='micro')f.controls.advanceActors(e.delta);}}};
}
test('a short touch between native Actor phases accepts one real basic root, independently of intervening renders',()=>{
  const f=gameFixture();try{
    f.step(0);f.tap();for(const time of [16,33,50,66])f.step(time);assert.equal(f.g.ordinaryBasicCasts.length,0);f.step(83);assert.equal(f.g.ordinaryBasicCasts.length,1);assert.equal(f.g.ordinaryBasicCasts[0].rootMs,0);
    for(let t=99;t<=2000;t+=17)f.step(t);assert.equal(f.samples.filter(s=>s.attack).length,1);assert.equal(f.target.hp,49667);assert.equal(f.input.attack,false);
  }finally{f.dispose();}
});
test('a tap rejected by cooldown, control, no target or death is consumed once without an idle retry',()=>{
  for(const reason of ['cooldown','stun','no-target','dead']){
    const f=gameFixture();try{
      if(reason==='cooldown'){f.g.basicCooldowns.get(f.p).ready=false;f.g.basicCooldowns.get(f.p).remainingMs=10000;}
      else if(reason==='stun')f.p.stun=10;else if(reason==='no-target')f.target.pos=point(30000);else{f.p.dead=true;f.p.respawn=100;}
      f.step(0);f.tap();f.step(66);f.step(83);assert.equal(f.g.ordinaryBasicCasts.length,0);
      f.p.dead=false;f.p.stun=0;f.target.pos=point(3000);f.g.basicCooldowns.get(f.p).ready=true;for(let t=100;t<1000;t+=17)f.step(t);assert.equal(f.g.ordinaryBasicCasts.length,0);assert.equal(f.target.hp,50000);assert.equal(f.samples.filter(s=>s.attack).length,1);
    }finally{f.dispose();}
  }
});
for(const[index,end]of[[0,396],[1,330]])test(`a short tap during Angela S${index+1} reaches the existing common cache and executes at its actual Tick`,()=>{
  const f=gameFixture();try{
    assert.equal(f.g.castSkill(index),true);f.step(0);f.tap();f.step(66);f.step(83);assert.equal(f.g.renderState().angelaInput.actors[0].common.stored,1);assert.equal(f.g.ordinaryBasicCasts.length,0);
    for(let logic=132;logic<=end;logic+=66){f.step(logic);if(logic<end)f.step(logic+17);}
    assert.equal(f.g.renderState().angelaInput.actors[0].common.accepted,1);assert.equal(f.g.ordinaryBasicCasts.length,1);assert.equal(f.g.ordinaryBasicCasts[0].rootMs,0);assert.equal(f.samples.filter(s=>s.attack).length,1);
  }finally{f.dispose();}
});
test('a short target-mode tap reaches Game filtering even after the finger has released',()=>{
  for(const [index,kind]of [[1,'minion'],[2,'tower']]){
    const f=gameFixture();try{
      const target=f.g.createUnit(kind,'red',point(2000),{hp:50000,maxHp:50000});f.step(0);f.tap(index);f.step(66);f.step(83);assert.equal(f.g.ordinaryBasicCasts[0].target,target.id);assert.equal(f.input.targetMode,'all');
    }finally{f.dispose();}
  }
});
test('pausing before a deferred Actor flush clears a completed tap and cannot resurrect it on resume',()=>{
  const f=gameFixture();try{
    f.step(0);f.step(66);f.tap();f.g.setPaused(true);f.step(70,false);assert.equal(f.g.renderState().frame.actorFrames,1);assert.equal(f.g.ordinaryBasicCasts.length,0);
    f.g.setPaused(false);f.step(100,true);for(let t=117;t<1000;t+=17)f.step(t);assert.equal(f.g.ordinaryBasicCasts.length,0);assert.ok(f.samples.every(s=>!s.attack));
  }finally{f.dispose();}
});
