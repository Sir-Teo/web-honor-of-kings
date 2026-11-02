import test from 'node:test';
import assert from 'node:assert/strict';
import {compileSimulation} from '../scripts/simulation.mjs';
const {mountCombatControls,BROWSER_PLAYER_INPUT_CAPACITY,Game,BrowserNativeFrameClock,sourceToSimulation,mountSkillControls}=await compileSimulation("export*from'./browser-combat-controls';export{Game}from'./game';export{BrowserNativeFrameClock}from'./browser-native-frame-clock';export{sourceToSimulation}from'./native-layout';export{mountSkillControls}from'./browser-skill-controls';");
const pointer=(type,id=1,options={})=>Object.assign(new Event(type,{cancelable:true}),{pointerId:id,pointerType:'touch',button:0,clientX:100,clientY:100,...options});
class Surface extends EventTarget{
 captured=new Set();classes=new Set();
 constructor(win,mode){super();this.win=win;this.dataset=mode?{target:mode}:{};this.classList={remove:name=>this.classes.delete(name),toggle:(name,on)=>on?this.classes.add(name):this.classes.delete(name)};}
 setPointerCapture(id){this.captured.add(id);}
 hasPointerCapture(id){return this.captured.has(id);}
 releasePointerCapture(id){this.captured.delete(id);this.win.dispatchEvent(pointer('lostpointercapture',id));}
 send(type,id=1,options={}){this.dispatchEvent(pointer(type,id,options));}
}
function fixture(game){
 const oldWindow=Object.getOwnPropertyDescriptor(globalThis,'window'),oldDocument=Object.getOwnPropertyDescriptor(globalThis,'document');
 const win=new EventTarget(),doc=Object.assign(new EventTarget(),{hidden:false}),controller=new AbortController();
 Object.defineProperty(globalThis,'window',{value:win,configurable:true});Object.defineProperty(globalThis,'document',{value:doc,configurable:true});
 const canvas=new Surface(win),buttons=['all','minion','structure'].map(mode=>new Surface(win,mode)),input={move:{x:0,y:0},aim:{x:1,y:0},pointerWorld:{x:0,y:0},attack:false};
 const commands=[],samples=[],aims=[],results=[];let allowed=true,advance=true,target={x:1,y:2};game?.setInput(input);
 const controls=mountCombatControls(canvas,buttons,input,{canUse:()=>allowed&&(!game||!game.isPaused&&!game.matchResult),aim:(x,y)=>aims.push([x,y]),captureSkill:index=>game?game.captureSkillInput(index):[0,1,2].includes(index)?{kind:'skill',index,target:{...target}}:undefined,captureUtility:kind=>game?game.captureUtilityInput(kind):kind==='flash'?{kind,direction:[1000,0,0]}:{kind},
  advanceLogic:(ms,batch)=>{const advanced=game?game.updateNativeLogic(ms,batch,(index,accepted)=>results.push({index,accepted})):advance;if(advanced)commands.push(...batch);return advanced;},
  advanceActors:ms=>{samples.push({attack:input.attack,mode:input.targetMode});return game?game.updateNativeActors(ms):advance;},
 },controller.signal);
 return{canvas,buttons,controls,input,commands,samples,aims,results,win,doc,controller,
  set allowed(v){allowed=v;},set advance(v){advance=v;},set target(v){target=v;},
  tick(){controls.advanceLogic(66);controls.advanceActors(66);},
  release(id=1,type='pointerup'){win.dispatchEvent(pointer(type,id));},tap(index=0,id=1){buttons[index].send('pointerdown',id);win.dispatchEvent(pointer('pointerup',id));},
  dispose(){controller.abort();for(const[key,previous]of[['window',oldWindow],['document',oldDocument]]){if(previous)Object.defineProperty(globalThis,key,previous);else delete globalThis[key];}},
 };
}
const run=fn=>{const f=fixture();try{fn(f);}finally{f.dispose();}};
const attack=mode=>({kind:'attack',targetMode:mode});
test('completed taps survive renders and Actor-only calls until one actual logical frame dispatches them',()=>run(f=>{
 f.tap();for(let i=0;i<8;i++)f.controls.sample();f.controls.advanceActors(66);assert.deepEqual(f.commands,[]);assert.equal(f.input.attack,false);
 f.tick();assert.deepEqual(f.commands,[attack('all')]);assert.equal(f.samples.at(-1).attack,false);f.tick();assert.equal(f.commands.length,1);
}));
test('an absent logical frame preserves the batch; a successful frame consumes it once',()=>run(f=>{
 f.tap(1);f.controls.queueSkill(0);f.advance=false;assert.equal(f.controls.advanceLogic(66),false);f.advance=true;f.tick();f.tick();assert.deepEqual(f.commands.map(c=>c.kind),['attack','skill']);
}));
test('consecutive attacks coalesce but a skill preserves the order between two attacks',()=>run(f=>{
 f.tap(1);f.tap(2,2);f.controls.queueSkill(0);f.tap(0,3);f.tick();assert.deepEqual(f.commands.map(c=>c.kind==='attack'?c.targetMode:c.index),['structure',0,'all']);
}));
test('Recall, Recovery and Flash preserve barriers between attacks and share the browser capacity',()=>run(f=>{
 f.tap();f.controls.queueUtility('recall');f.controls.queueUtility('recovery');f.controls.queueUtility('flash');f.tap();f.tick();assert.deepEqual(f.commands.map(c=>c.kind),['attack','recall','recovery','flash','attack']);
 for(let i=0;i<BROWSER_PLAYER_INPUT_CAPACITY;i++)assert.equal(f.controls.queueUtility('recall'),true);assert.equal(f.controls.queueUtility('flash'),false);
}));
test('skill upgrades preserve input barriers, validate slots and share the bounded combat queue',()=>run(f=>{
 f.tap();assert.equal(f.controls.queueUpgrade(1),true);f.tap(1,2);f.controls.queueSkill(1);f.tick();
 assert.deepEqual(f.commands.map(c=>c.kind),['attack','upgrade','attack','skill']);
 assert.deepEqual(f.commands[1],{kind:'upgrade',index:1});
 for(const n of[-1,3,.5,NaN,Infinity])assert.equal(f.controls.queueUpgrade(n),false);
 for(let i=0;i<BROWSER_PLAYER_INPUT_CAPACITY;i++)assert.equal(f.controls.queueUpgrade(0),true);
 assert.equal(f.controls.queueUpgrade(0),false);assert.equal(f.controls.queueSkill(0),false);
 f.tick();assert.equal(f.commands.length,4+BROWSER_PLAYER_INPUT_CAPACITY);
}));
test('upgrade batches survive a missing logical frame and are cancelled by the same browser boundaries',()=>{
 for(const reason of['blur','resize','hidden','cancel','disabled','abort'])run(f=>{
  f.controls.queueUpgrade(1);f.advance=false;assert.equal(f.controls.advanceLogic(66),false);assert.deepEqual(f.commands,[]);
  if(reason==='hidden'){f.doc.hidden=true;f.doc.dispatchEvent(new Event('visibilitychange'));}
  else if(reason==='cancel')f.controls.cancel();else if(reason==='abort')f.controller.abort();
  else if(reason==='disabled'){f.allowed=false;f.controls.sample();}else f.win.dispatchEvent(new Event(reason));
  f.allowed=true;f.advance=true;f.tick();assert.deepEqual(f.commands,[],reason);
 });
 run(f=>{f.allowed=false;assert.equal(f.controls.queueUpgrade(1),false);});
});
test('held inputs are suppressed through their dispatched frame, then continue with existing target priority',()=>run(f=>{
 f.buttons[1].send('pointerdown',1);f.tick();assert.equal(f.samples.at(-1).attack,false);f.tick();assert.deepEqual(f.samples.at(-1),{attack:true,mode:'minion'});
 f.buttons[2].send('pointerdown',2);f.tick();f.release(2);f.tick();assert.deepEqual(f.samples.at(-1),{attack:true,mode:'minion'});f.release(1);f.tick();assert.equal(f.samples.at(-1).attack,false);
 assert.deepEqual(f.commands,[attack('minion'),attack('structure')]);
}));
test('a press between Logic and deferred Actors waits for the next logical frame instead of leaking a held attack',()=>run(f=>{
 f.controls.advanceLogic(66);f.buttons[0].send('pointerdown');f.controls.advanceActors(66);assert.equal(f.samples.at(-1).attack,false);assert.deepEqual(f.commands,[]);f.tick();assert.deepEqual(f.commands,[attack('all')]);assert.equal(f.samples.at(-1).attack,false);
}));
test('duplicate pointer IDs cannot steal ownership and only left mouse canvas presses aim',()=>run(f=>{
 f.canvas.send('pointerdown');f.canvas.send('pointerdown',1,{pointerType:'mouse',button:2});f.buttons[0].send('pointerdown',1,{pointerType:'mouse',button:2});f.tick();assert.deepEqual(f.commands,[]);
 f.buttons[1].send('pointerdown',1);f.buttons[2].send('pointerdown',1);f.tick();assert.deepEqual(f.commands,[attack('minion')]);f.release();
 f.canvas.send('pointerdown',1,{pointerType:'mouse',clientX:23,clientY:45});f.release();f.tick();assert.deepEqual(f.aims,[[23,45]]);
}));
test('Space/Z/C taps retain mode, repeats do not rearm and held Z retains priority over held C',()=>run(f=>{
 for(const[key,mode]of[[' ','all'],['z','minion'],['c','structure']]){f.controls.keyChange(key,true,false);f.controls.keyChange(key,false,false);f.tick();assert.deepEqual(f.commands.at(-1),attack(mode));const count=f.commands.length;f.controls.keyChange(key,true,true);f.tick();assert.equal(f.commands.length,count);}
 f.controls.keyChange('c',true,false);f.controls.keyChange('z',true,false);f.tick();f.tick();assert.equal(f.samples.at(-1).mode,'minion');f.controls.cancel();f.controls.keyChange('z',true,true);f.tick();assert.equal(f.samples.at(-1).attack,false);
}));
test('capture cancellation removes only that press, preserving older completed input with a reused pointer ID',()=>{
 for(const reason of ['pointercancel','lostpointercapture'])run(f=>{
  f.tap(1,1);f.controls.queueSkill(0);f.buttons[2].send('pointerdown',1);f.release(999,reason);f.release(1,reason);f.tick();assert.deepEqual(f.commands.map(c=>c.kind==='attack'?c.targetMode:c.index),['minion',0]);assert.equal(f.buttons[2].captured.size,0);
 });
});
test('blur, resize, visibility, reset, disabled and disposed controls clear both skill and attack batches',()=>{
 for(const reason of ['blur','resize','hidden','reset','disabled','abort'])run(f=>{
  f.tap();f.controls.queueSkill(0);f.controls.queueUtility('flash');f.buttons[2].send('pointerdown',2);f.controls.keyChange(' ',true,false);
  if(reason==='hidden'){f.doc.hidden=true;f.doc.dispatchEvent(new Event('visibilitychange'));}else if(reason==='reset')f.controls.cancel();else if(reason==='disabled')f.allowed=false;else if(reason==='abort')f.controller.abort();else f.win.dispatchEvent(new Event(reason));
  f.tick();assert.deepEqual(f.commands,[]);assert.equal(f.samples.at(-1).attack,false);assert.ok(f.buttons.every(b=>b.captured.size===0));
  f.allowed=true;if(reason==='abort'){f.tap();f.tick();assert.deepEqual(f.commands,[]);}
 });
});
test('disabled controls reject fresh input and skill aim is copied when queued',()=>run(f=>{
 f.allowed=false;f.tap();assert.equal(f.controls.queueSkill(0),false);f.controls.keyChange('z',true,false);f.allowed=true;f.tick();assert.deepEqual(f.commands,[]);
 f.controls.queueSkill(0);f.target={x:99,y:88};f.tick();assert.deepEqual(f.commands[0].target,{x:1,y:2});assert.equal(f.controls.queueSkill(-1),false);
}));
test('browser capacity rejects overflow without altering earlier input or arming a phantom held attack',()=>run(f=>{
 for(let i=0;i<BROWSER_PLAYER_INPUT_CAPACITY;i++)assert.equal(f.controls.queueSkill(i%3),true);
 assert.equal(f.controls.queueSkill(0),false);f.buttons[0].send('pointerdown');f.controls.keyChange(' ',true,false);assert.equal(f.buttons[0].captured.size,0);f.tick();assert.equal(f.commands.length,BROWSER_PLAYER_INPUT_CAPACITY);f.tick();assert.equal(f.samples.at(-1).attack,false);
 f.tap();f.tick();assert.deepEqual(f.commands.at(-1),attack('all'));
}));

const point=(x,z=0)=>sourceToSimulation({x:-20+x/1000,z:-20+z/1000});
function gameFixture(hero='angela'){
 const g=new Game(hero),p=g.player;g.units=[p];p.pos=point(0);p.hp=p.maxHp=p.mana=p.maxMana=10000;p.attack=333;p.power=0;p.skillRanks=[1,1,1];
 g.waveScheduler={update:()=>[],nextBatchSeconds:Infinity};g.jungleCamps.advanceTo=()=>[];g.updateBot=g.advanceHeroRegeneration=g.advanceManaRegeneration=g.deliverArthurPassive=g.advanceArthurPassiveActions=()=>{};
 const target=g.createUnit('hero','red',point(3000),{heroId:'arthur',hp:50000,maxHp:50000,armor:0}),f=fixture(g),clock=new BrowserNativeFrameClock();
 return{...f,g,p,target,step(now,running=true){f.controls.sample();for(const e of clock.advance(now,running).events){if(e.kind==='logic')f.controls.advanceLogic(e.delta);else if(e.kind==='micro')f.controls.advanceActors(e.delta);}}};
}
for(const hero of['angela','arthur','hou-yi'])for(const upgradeFirst of[false,true])test(`${hero} ${upgradeFirst?'learn then cast':'cast then learn'} dispatches against the skill rank at that position in the batch`,()=>{
 const f=gameFixture(hero);try{
  f.p.skillRanks[1]=0;f.p.level=2;f.p.skillPoints=1;f.step(0);
  if(upgradeFirst)f.controls.queueUpgrade(1);f.controls.queueSkill(1);if(!upgradeFirst)f.controls.queueUpgrade(1);
  for(let i=0;i<10;i++)f.controls.sample();assert.equal(f.p.skillRanks[1],0);assert.equal(f.p.skillPoints,1);assert.equal(f.p.mana,10000);
  f.step(66);assert.deepEqual(f.results,[{index:1,accepted:upgradeFirst}]);assert.equal(f.p.skillRanks[1],1);assert.equal(f.p.skillPoints,0);
  assert.equal(f.p.mana<10000,upgradeFirst&&hero!=='arthur');assert.deepEqual(f.commands.map(c=>c.kind),upgradeFirst?['upgrade','skill']:['skill','upgrade']);
  f.step(83);f.step(132);f.step(149);assert.equal(f.results.length,1,'a rejected pre-learning cast is not retried');
 }finally{f.dispose();}
});
test('queued upgrades recheck points and level once, permit the existing dead-player path and respect pause cancellation',()=>{
 const f=gameFixture();try{
  f.p.level=2;f.p.skillPoints=1;f.p.dead=true;f.controls.queueUpgrade(0);f.controls.queueUpgrade(0);f.tick();
  assert.equal(f.p.skillRanks[0],2);assert.equal(f.p.skillPoints,0);
  f.p.dead=false;f.p.skillPoints=1;f.p.skillRanks[2]=0;f.controls.queueUpgrade(2);f.tick();assert.equal(f.p.skillRanks[2],0);assert.equal(f.p.skillPoints,1);
  f.p.level=4;f.tick();assert.equal(f.p.skillRanks[2],0,'rejected upgrade does not wait for eligibility');
  f.controls.queueUpgrade(2);f.g.setPaused(true);f.controls.sample();f.g.setPaused(false);f.tick();assert.equal(f.p.skillRanks[2],0);assert.equal(f.p.skillPoints,1);
  f.controls.queueUpgrade(2);f.tick();assert.equal(f.p.skillRanks[2],1);assert.equal(f.p.skillPoints,0);
 }finally{f.dispose();}
});
test('a short touch accepts one real attack before Actions and cannot retry after its cooldown becomes ready',()=>{
 const f=gameFixture();try{
  f.step(0);f.tap();for(const t of[16,33,50])f.step(t);assert.equal(f.g.ordinaryBasicCasts.length,0);f.step(66);assert.equal(f.g.ordinaryBasicCasts.length,1);assert.ok(f.g.ordinaryBasicCasts[0].rootMs>0);assert.equal(f.g.renderState().frame.actorFrames,0);f.step(83);assert.equal(f.samples.at(-1).attack,false);
  for(let t=99;t<=2000;t+=17)f.step(t);assert.equal(f.commands.length,1);assert.equal(f.target.hp,49667);
 }finally{f.dispose();}
});
test('cooldown, control, target and death rejection consume one request without an idle retry',()=>{
 for(const reason of ['cooldown','stun','no-target','dead']){
  const f=gameFixture();try{
   if(reason==='cooldown'){f.g.basicCooldowns.get(f.p).ready=false;f.g.basicCooldowns.get(f.p).remainingMs=10000;}else if(reason==='stun')f.p.stun=10;else if(reason==='no-target')f.target.pos=point(30000);else{f.p.dead=true;f.p.respawn=100;}
   f.step(0);f.tap();f.step(66);f.step(83);assert.equal(f.g.ordinaryBasicCasts.length,0);f.p.dead=false;f.p.stun=0;f.target.pos=point(3000);f.g.basicCooldowns.get(f.p).ready=true;
   for(let t=100;t<1000;t+=17)f.step(t);assert.equal(f.g.ordinaryBasicCasts.length,0);assert.equal(f.target.hp,50000);assert.equal(f.commands.length,1);
  }finally{f.dispose();}
 }
});
for(const[index,end]of[[0,396],[1,330]])for(const order of ['attack-skill','skill-attack','attack-skill-attack'])test(`Angela S${index+1} preserves ${order} before the next logical frame`,()=>{
 const f=gameFixture();try{
  f.g.castSkill(index);f.step(0);f.step(66);f.step(83);const other=1-index;
  for(const kind of order.split('-'))if(kind==='attack')f.tap();else assert.equal(f.controls.queueSkill(other),true);
  const mana=f.p.mana;assert.equal(f.g.renderState().angelaInput,null);f.step(132);f.step(149);assert.equal(f.p.mana,mana);
  for(let logic=198;logic<=end;logic+=66){f.step(logic);if(logic<end)f.step(logic+17);}
  const cache=f.g.renderState().angelaInput.actors[0],basic=index===1&&order!=='attack-skill';
  assert.equal(f.g.ordinaryBasicCasts.length,basic?1:0);assert.equal(cache.common.clearedBySkill,order==='skill-attack'?0:1);
  if(basic){assert.equal(f.g.renderState().angelaS1Root.accepted,0);assert.equal(cache.common.accepted,1);}else{assert.equal(f.g.renderState().angelaS2Root.accepted,1);assert.equal(cache.common.targetId,order==='attack-skill'?null:f.target.id);}
 }finally{f.dispose();}
});
test('touch release captures its owned aim before preview clear and later pointer/player changes',()=>{
 const f=gameFixture();try{
  const button=new Surface(f.win);button.dataset={skill:'0'};let expected;
  mountSkillControls([button],{canUse:()=>true,preview:(index,direction)=>f.g.previewSkill(index,direction),cast:index=>{expected=f.g.captureSkillInput(index).target;f.controls.queueSkill(index);},dragDirection:(_index,pixels)=>({x:pixels.x/110,y:pixels.y/110})},f.controller.signal);
  button.send('pointerdown');button.send('pointerup',1,{clientX:155,clientY:127.5});assert.equal(f.g.renderState().preview,null);assert.ok(expected);
  f.input.aim={x:-1,y:0};f.input.pointerWorld=point(-30000);f.p.pos=point(1000);f.step(0);f.step(66);
  const command=f.commands[0];assert.deepEqual(command.target,expected);assert.deepEqual(f.g.angelaCastBindings.get(f.p).cast.target,expected);assert.deepEqual(f.results,[{index:0,accepted:true}]);
 }finally{f.dispose();}
});
test('skill readiness is rechecked on the logical frame and failed input is not retried later',()=>{
 const f=gameFixture();try{
  f.step(0);assert.equal(f.controls.queueSkill(0),true);f.p.mana=0;f.step(66);f.step(83);assert.deepEqual(f.results,[{index:0,accepted:false}]);assert.equal(f.g.renderState().angelaS1Root.accepted,0);f.p.mana=10000;f.step(132);f.step(149);assert.equal(f.results.length,1);assert.equal(f.g.renderState().angelaS1Root.accepted,0);
 }finally{f.dispose();}
});
for(const hero of ['angela','arthur','hou-yi'])for(const index of [0,1,2])test(`${hero} queued slot${index+1} uses the same Game skill path and first Action costs as a direct request`,()=>{
 const direct=gameFixture(hero),queued=gameFixture(hero);try{
  assert.equal(direct.g.castSkill(index),true);assert.equal(queued.controls.queueSkill(index),true);assert.equal(queued.p.mana,10000);
  direct.step(0);direct.step(66);queued.step(0);queued.step(66);
  assert.deepEqual(queued.results,[{index,accepted:true}]);assert.equal(queued.p.mana,direct.p.mana);assert.deepEqual(queued.g.snapshot().cooldowns,direct.g.snapshot().cooldowns);
 }finally{queued.dispose();direct.dispose();}
});
for(const hero of ['angela','arthur','hou-yi'])for(const kind of ['recall','recovery','flash'])test(`${hero} queued ${kind} uses the direct Game action and first-frame policy`,()=>{
 const direct=gameFixture(hero),queued=gameFixture(hero);try{
  assert.equal(direct.g[kind==='recovery'?'recover':kind](),true);assert.equal(queued.controls.queueUtility(kind),true);
  direct.step(0);direct.step(66);queued.step(0);queued.step(66);const field=kind==='recall'?'recallChannel':kind;
  assert.ok(queued.g.renderState()[field]);assert.deepEqual(queued.g.renderState()[field],direct.g.renderState()[field]);assert.deepEqual(queued.p.pos,direct.p.pos);
 }finally{queued.dispose();direct.dispose();}
});
for(const order of ['skill-recall','recall-skill'])test(`physical ${order} preserves Recall cancellation order`,()=>{
 const f=gameFixture();try{
  f.step(0);for(const kind of order.split('-'))if(kind==='skill')f.controls.queueSkill(0);else f.controls.queueUtility('recall');assert.equal(f.g.recallChannel.active,false);
  f.step(66);f.step(83);assert.equal(f.g.renderState().angelaS1Root.accepted,1);assert.equal(f.g.recallChannel.active,order==='skill-recall');
 }finally{f.dispose();}
});
test('Flash retains press-time raw direction while its live cooldown is checked at frame dispatch',()=>{
 const f=gameFixture();try{
  f.step(0);const expected=f.g.captureUtilityInput('flash').direction;f.controls.queueUtility('flash');f.input.aim={x:-1,y:0};f.input.pointerWorld=point(-30000);f.step(66);f.step(83);assert.deepEqual(f.commands[0].direction,expected);assert.equal(f.g.renderState().flash.accepted,1);
  f.controls.queueUtility('flash');f.step(132);f.step(149);assert.equal(f.g.renderState().flash.accepted,1);assert.equal(f.commands.length,2);
 }finally{f.dispose();}
});
test('utility input rejected after capture by death is consumed without a later retry',()=>{
 const f=gameFixture();try{
  f.step(0);f.controls.queueUtility('recovery');f.p.dead=true;f.p.respawn=100;f.step(66);f.step(83);assert.equal(f.g.renderState().recovery.rootMs,null);assert.equal(f.g.renderState().recovery.cooldownMs,0);
  f.p.dead=false;f.step(132);f.step(149);assert.equal(f.g.renderState().recovery.rootMs,null);assert.equal(f.commands.length,1);
 }finally{f.dispose();}
});
test('target-mode taps use actual Game filtering after release',()=>{
 for(const[index,kind]of[[1,'minion'],[2,'tower']]){const f=gameFixture();try{const target=f.g.createUnit(kind,'red',point(2000),{hp:50000,maxHp:50000});f.step(0);f.tap(index);f.step(66);assert.equal(f.g.ordinaryBasicCasts[0].target,target.id);f.step(83);assert.equal(f.input.attack,false);}finally{f.dispose();}}
});
test('pause before dispatch drops the batch; pause after dispatch preserves the already accepted root',()=>{
 for(const afterDispatch of [false,true]){const f=gameFixture();try{
  f.step(0);f.tap();f.controls.queueSkill(1);if(afterDispatch)f.step(66);f.g.setPaused(true);f.step(afterDispatch?70:10,false);
  assert.equal(f.g.ordinaryBasicCasts.length,afterDispatch?1:0);assert.equal(f.commands.length,afterDispatch?2:0);f.g.setPaused(false);f.step(100,true);for(let t=117;t<300;t+=17)f.step(t);assert.equal(f.commands.length,afterDispatch?2:0);
 }finally{f.dispose();}}
});
