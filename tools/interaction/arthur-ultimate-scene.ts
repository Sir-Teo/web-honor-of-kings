import {nativeHeroXpRequiredForLevel} from '../../src/native-hero-xp';
/** Explicit developer test scene. Actor setup is fixture data, not a claim to
 * reach these inputs through native progression, inventory or matchmaking. */
import {Game} from '../../src/game';
import {NativeBattlefield} from '../../src/native-battlefield';
import {BrowserNativeFrameClock} from '../../src/browser-native-frame-clock';
import {sourceToSimulation} from '../../src/native-layout';
import {NATIVE_WAVE_UNITS} from '../../src/native-wave-profile';

const canvas=document.querySelector<HTMLCanvasElement>('#overlay')!,ctx=canvas.getContext('2d')!;
const controls=document.querySelector<HTMLElement>('#controls')!,status=document.querySelector<HTMLElement>('#status')!;
const game=new Game('arthur');
// This file alone owns its fixture's setup. The app has no global Game handle.
const fixture=game as unknown as {
 player:{pos:{x:number;y:number};level:number;skillRanks:number[];skillPoints:number;nativeElevation:number;camera?:unknown};
 units:unknown[];camera:{x:number;y:number};waveScheduler:{update:()=>never[];nextBatchSeconds:number};
 gainXp:(unit:unknown,amount:number)=>void;
 createUnit:(kind:string,team:string,pos:{x:number;y:number},options:Record<string,unknown>)=>{pos:{x:number;y:number}};
 updatePlayer:()=>void;updateBot:()=>void;
};
fixture.units=[fixture.player];fixture.player.pos=sourceToSimulation({x:-20,z:-20});fixture.player.nativeElevation=0;
fixture.gainXp(fixture.player,nativeHeroXpRequiredForLevel(166,4));fixture.player.skillRanks=[1,1,1];fixture.player.skillPoints=0;
fixture.camera={...fixture.player.pos};fixture.waveScheduler={update:()=>[],nextBatchSeconds:Infinity};
fixture.updatePlayer=()=>{};fixture.updateBot=()=>{};
const victim=fixture.createUnit('hero','red',sourceToSimulation({x:-14,z:-20}),{heroId:'angela',name:'Prepared Angela',hp:10000,maxHp:10000,armor:0,magicArmor:0,attack:0,speed:0,spawn:sourceToSimulation({x:30,z:30})});
fixture.createUnit('hero','red',sourceToSimulation({x:-14,z:-18}),{heroId:'hou-yi',name:'Prepared bystander',hp:10000,maxHp:10000,armor:0,magicArmor:0,attack:0,speed:0,spawn:sourceToSimulation({x:30,z:30})});
const lane=NATIVE_WAVE_UNITS['166003:1'];
fixture.createUnit('minion','red',sourceToSimulation({x:-13,z:-21}),{nativeUnitKey:'166003:1',nativeTemplate:lane.templateId,
 nativeConfigId:lane.cfgId,nativeDeathSeconds:lane.deathClipSeconds,name:'Prepared lane minion',hp:50000,maxHp:50000,armor:0,magicArmor:0,attack:0,speed:0});
game.setInput({move:{x:0,y:0},aim:{x:victim.pos.x-fixture.player.pos.x,y:victim.pos.y-fixture.player.pos.y},pointerWorld:victim.pos,attack:false});
const battlefield=new NativeBattlefield();canvas.before(battlefield.canvas);
const resize=()=>{canvas.width=innerWidth;canvas.height=innerHeight;battlefield.resize(innerWidth,innerHeight);};resize();addEventListener('resize',resize);
await battlefield.load(message=>{status.textContent=message;});
status.textContent='Ready · prepared level4 Arthur, two 0-MDEF heroes and one source lane minion';
const clock=new BrowserNativeFrameClock();let running=false,last=performance.now(),pauseAtFirstFieldHit=false,pauseAtCompletion=false;
document.querySelector<HTMLButtonElement>('#cast')!.disabled=false;
document.querySelector<HTMLButtonElement>('#cast-field')!.disabled=false;
function cast(stopAtField:boolean){game.setPaused(false);if(game.castSkill(2)){running=true;pauseAtFirstFieldHit=stopAtField;status.textContent='Ultimate running';}}
document.querySelector('#cast')!.addEventListener('click',()=>cast(false));
document.querySelector('#cast-field')!.addEventListener('click',()=>cast(true));
document.querySelector('#pause')!.addEventListener('click',()=>{running=false;game.setPaused(true);status.textContent='Paused';});
document.querySelector('#resume')!.addEventListener('click',()=>{game.setPaused(false);running=true;status.textContent='Scenario running';});
document.querySelector('#complete')!.addEventListener('click',()=>{game.setPaused(false);running=true;pauseAtCompletion=true;status.textContent='Running until the field finishes';});
document.querySelector('#reset')!.addEventListener('click',()=>location.reload());
function frame(now:number){
 const dt=Math.max(0,(now-last)/1000);last=now;game.observeRenderDelta(dt);
 for(const event of clock.advance(now,running).events){if(event.kind==='logic')game.updateNativeLogic(event.delta!);else if(event.kind==='micro')game.updateNativeActors(event.delta!);}
 const view=game.renderState();battlefield.render(ctx,view,running?dt:0);
 const u=view.arthurUltimate;
 if(pauseAtFirstFieldHit&&u.appliedFieldHurts>0){running=false;pauseAtFirstFieldHit=false;game.setPaused(true);status.textContent='Paused after the first deferred field-damage pass';}
 if(pauseAtCompletion&&u.fieldBirths>0&&!u.pendingFields&&!u.pendingRoots&&!u.pendingHurts&&!u.pendingKnockups){running=false;pauseAtCompletion=false;game.setPaused(true);status.textContent='Paused after field completion and flight cleanup';}
 controls.dataset.rootMs=String(u.playerRootMs??'');controls.dataset.impactHurts=String(u.appliedImpactHurts);controls.dataset.fieldHurts=String(u.appliedFieldHurts);
 controls.dataset.fieldBirths=String(u.fieldBirths);controls.dataset.motionUnsupported=String(u.unsupportedMotion);controls.dataset.fieldUnsupported=String(u.unsupportedFields);
 const actors=(fixture.units as {id:number;nativeElevation?:number;hp:number}[]).filter(actor=>actor!==fixture.player);
 controls.dataset.targetHeights=actors.map(actor=>Math.round((actor.nativeElevation??0)*1000)).join(',');
 controls.dataset.targetHp=actors.map(actor=>actor.hp).join(',');
 controls.dataset.targetCounters=actors.map(actor=>u.physicalStates.find(state=>state.targetId===actor.id)?.controllerCounter240??0).join(',');
 document.querySelector('#readout')!.textContent=`Root ${u.playerRootMs??'ended'} ms · impact ${u.appliedImpactHurts} · field ${u.appliedFieldHurts} · knockups ${u.knockupRequests} · flights ${u.flightInstalls}/${u.flightLeaves}/${u.flightLandings} · counters ${controls.dataset.targetCounters} · motion/field unknown ${u.unsupportedMotion}/${u.unsupportedFields}`;
 requestAnimationFrame(frame);
}
requestAnimationFrame(frame);
