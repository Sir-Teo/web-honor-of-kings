import {Game} from '../../src/game';
import {mountCombatControls} from '../../src/browser-combat-controls';
import {mountSkillControls} from '../../src/browser-skill-controls';
import {mountNativeJoystick} from '../../src/native-joystick-control';
import {browserAngelaS1ActiveTouchAxes} from '../../src/browser-angela-touch-input';
import {sourceToSimulation} from '../../src/native-layout';
import type {InputState} from '../../src/types';
import type {PlayerInputCommand} from '../../src/browser-player-input';

const requested=new URL(location.href).searchParams.get('hero'),hero=requested==='arthur'||requested==='hou-yi'?requested:'angela';
const learning=new URL(location.href).searchParams.has('learning');
const touch=new URL(location.href).searchParams.has('touch');
document.querySelector<HTMLAnchorElement>('a[href="?learning"]')!.href=`?learning&hero=${hero}${touch?'&touch':''}`;
document.querySelector<HTMLAnchorElement>('a[href="?touch"]')!.href=`?touch&hero=${hero}${learning?'&learning':''}`;
for(const link of document.querySelectorAll<HTMLAnchorElement>('a[href^="?hero="]'))link.href+=`${learning?'&learning':''}${touch?'&touch':''}`;
const touchSurface=document.querySelector<HTMLElement>('#touch-controls')!;touchSurface.hidden=!touch;
const game=new Game(hero),canvas=document.querySelector<HTMLCanvasElement>('#attack-canvas')!;
type ViewUnit=ReturnType<Game['sceneState']>['units'][number];type Unit={-readonly[P in keyof ViewUnit]:ViewUnit[P]};
const prepared=game as unknown as {player:Unit;units:Unit[];createUnit(kind:string,team:string,pos:{x:number;y:number},options:Partial<Unit>):Unit;
  waveScheduler:{update:()=>never[];nextBatchSeconds:number};jungleCamps:{advanceTo:()=>never[]};updateBot:()=>void;
  advanceHeroRegeneration:()=>void;advanceManaRegeneration:()=>void;deliverArthurPassive:()=>void;advanceArthurPassiveActions:()=>void;
  ordinaryBasicCasts:{skillId:number;target:number;rootMs:number}[];arthurBasicCasts:{action:{rootMs:number}}[]};
const player=prepared.player,point=(x:number)=>sourceToSimulation({x:-20+x/1000,z:-20});
player.pos=point(0);player.hp=player.maxHp=player.mana=player.maxMana=10000;player.attack=333;player.power=0;player.skillRanks=[1,1,1];
if(learning){player.level=2;player.skillRanks=[1,0,0];player.skillPoints=1;}
prepared.units=[player];
const target=prepared.createUnit('hero','red',point(2000),{heroId:'arthur',hp:50000,maxHp:50000,armor:0,magicArmor:0});
prepared.createUnit('minion','red',point(2200),{hp:50000,maxHp:50000,armor:0});prepared.createUnit('tower','red',point(2500),{hp:50000,maxHp:50000,armor:0});
prepared.waveScheduler={update:()=>[],nextBatchSeconds:Infinity};prepared.jungleCamps.advanceTo=()=>[];
prepared.updateBot=prepared.advanceHeroRegeneration=prepared.advanceManaRegeneration=prepared.deliverArthurPassive=prepared.advanceArthurPassiveActions=()=>{};
const input:InputState={move:{x:0,y:0},aim:{x:1,y:0},pointerWorld:{...target.pos},attack:false};game.setInput(input);
const controller=new AbortController(),samples:({attack:boolean;mode:InputState['targetMode']})[]=[],inputs:PlayerInputCommand[]=[],skillResults:{index:number;accepted:boolean}[]=[];
const controls=mountCombatControls(canvas,document.querySelectorAll<HTMLButtonElement>('#attack-button,#touch-attack,[data-target]'),input,{
  canUse:()=>!game.isPaused&&!game.matchResult,aim:()=>{},captureSkill:index=>game.captureSkillInput(index),captureUtility:kind=>game.captureUtilityInput(kind),advanceLogic:(delta,commands)=>{
    const advanced=game.updateNativeLogic(delta,commands,(index,accepted)=>{skillResults.push({index,accepted});if(skillResults.length>12)skillResults.shift();});
    if(advanced)for(const command of commands){inputs.push(command);if(inputs.length>12)inputs.shift();}return advanced;
  },advanceActors:delta=>{
    const sample={attack:input.attack,mode:input.targetMode};const advanced=game.updateNativeActors(delta);
    if(advanced){samples.push(sample);if(samples.length>12)samples.shift();}return advanced;
  },
},controller.signal);
const canUse=()=>!game.isPaused&&!game.matchResult;
const skillControls=touch?mountSkillControls(touchSurface.querySelectorAll<HTMLButtonElement>('[data-skill]'),{
  canUse,preview:(index,direction)=>game.previewSkill(index,direction),cast:index=>{controls.queueSkill(index);},
  dragDirection:(index,pixels)=>hero==='angela'&&index===0
    ?browserAngelaS1ActiveTouchAxes(pixels,{width:touchSurface.clientWidth,height:touchSurface.clientHeight})
    :{x:pixels.x/85,y:pixels.y/85},
},controller.signal):undefined;
const joystick=touch?mountNativeJoystick(document.querySelector<HTMLElement>('#touch-joystick')!,input,controller.signal,canUse):undefined;
function cancelInput(){controls.cancel();skillControls?.cancel();joystick?.release();}
const report=document.querySelector<HTMLElement>('#report')!,status=document.querySelector<HTMLElement>('#status')!;
function show(message?:string){
  if(message)status.textContent=message;
  const state=game.renderState(),receipt={hero,paused:game.isPaused,timeMs:Math.round(state.time*1000),frame:state.frame,input:{attack:input.attack,targetMode:input.targetMode??'all'},
    inputs,skillResults,samples,learning,skillRanks:[...player.skillRanks],skillPoints:player.skillPoints,mana:player.mana,cooldowns:[...player.cooldowns],basic:prepared.ordinaryBasicCasts.map(c=>({skillId:c.skillId,target:c.target,rootMs:c.rootMs})),arthurBasic:prepared.arthurBasicCasts.map(c=>({rootMs:c.action.rootMs})),
    touch:touch?{move:{...input.move},position:{...player.pos},joystickActive:joystick!.active,skillActive:skillControls!.active,preview:state.preview}:undefined,
    targetHp:target.hp,angelaInput:state.angelaInput,angelaS1:state.angelaS1Root,angelaS2:state.angelaS2Root,recall:state.recallChannel,recovery:state.recovery,flash:state.flash};
  report.dataset.receipt=JSON.stringify(receipt);report.textContent=JSON.stringify(receipt,null,2);
  document.querySelector<HTMLButtonElement>('#action')!.disabled=game.isPaused||state.frame.pendingActorMs!==null;
  document.querySelector<HTMLButtonElement>('#step')!.disabled=game.isPaused||state.frame.pendingActorMs!==null;
  document.querySelector<HTMLButtonElement>('#actor')!.disabled=state.frame.pendingActorMs===null;
  document.querySelector('#pause')!.textContent=game.isPaused?'Resume':'Pause';
  const width=canvas.clientWidth,ratio=Math.min(devicePixelRatio||1,2);canvas.width=Math.round(width*ratio);canvas.height=110*ratio;
  const ctx=canvas.getContext('2d')!;ctx.setTransform(ratio,0,0,ratio,0,0);ctx.font='16px system-ui';ctx.fillStyle='#a3ddd0';ctx.fillText(hero,18,28);
  ctx.textAlign='right';ctx.fillText(`${receipt.timeMs}ms`,width-18,28);ctx.textAlign='left';ctx.fillStyle='#edc595';ctx.fillText(`Target: ${target.hp} HP`,18,55);
  ctx.fillStyle='#bacdd0';ctx.font='12px system-ui';ctx.fillText('Hero 2m · Minion 2.2m · Tower 2.5m',18,85);
}
function action(){return controls.advanceLogic(66);}
const commands:Record<string,()=>string>={
  'short-tap':()=>{controls.keyChange(' ',true,false);controls.keyChange(' ',false,false);return 'Short Space tap retained';},
  samples:()=>{for(let i=0;i<10;i++)controls.sample();return 'Sampled 10 renders without advancing Actors';},
  action:()=>`Action advanced: ${action()}`,actor:()=>`Actor advanced: ${controls.advanceActors(66)}`,
  step:()=>{action();controls.advanceActors(66);return 'Advanced one paired 66ms frame';},
  q:()=>`Q queued: ${controls.queueSkill(0)}`,e:()=>`E queued: ${controls.queueSkill(1)}`,
  'learn-q':()=>`Learn Q queued: ${controls.queueUpgrade(0)}`,'learn-e':()=>`Learn E queued: ${controls.queueUpgrade(1)}`,'learn-r':()=>`Learn R queued: ${controls.queueUpgrade(2)}`,
  recall:()=>`Recall queued: ${controls.queueUtility('recall')}`,recovery:()=>`Recovery queued: ${controls.queueUtility('recovery')}`,flash:()=>`Flash queued: ${controls.queueUtility('flash')}`,
  pause:()=>{cancelInput();game.setPaused(!game.isPaused);return game.isPaused?'Paused; input cleared':'Resumed; fresh input required';},
  reset:()=>{location.reload();return 'Resetting';},
};
for(const [id,run]of Object.entries(commands))document.querySelector('#'+id)!.addEventListener('click',()=>show(run()));
for(const type of ['keydown','keyup']as const)window.addEventListener(type,event=>{
  const key=event.key.toLowerCase();if(![' ','z','c'].includes(key))return;
  event.preventDefault();controls.keyChange(key,type==='keydown',event.repeat);show();
},{signal:controller.signal});
for(const type of ['pointerdown','pointermove']as const)window.addEventListener(type,event=>{
  if(touch&&(type==='pointerdown'||joystick!.active||skillControls!.active)&&touchSurface.contains(event.target as Node))show();
},{signal:controller.signal});
for(const type of ['pointerup','pointercancel','lostpointercapture','blur','resize'])window.addEventListener(type,()=>show(),{signal:controller.signal});
document.addEventListener('visibilitychange',()=>show(),{signal:controller.signal});
window.addEventListener('pagehide',()=>controller.abort(),{once:true});show('Ready');
