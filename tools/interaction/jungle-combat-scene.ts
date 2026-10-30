import {nativeHeroXpRequiredForLevel} from '../../src/native-hero-xp';
/** Explicit exact-identity fixture. This does not claim native camp spawning,
 * progression, current properties, AI or complete shader/animation parity. */
import {Game} from '../../src/game';
import {NativeBattlefield} from '../../src/native-battlefield';
import {BrowserNativeFrameClock} from '../../src/browser-native-frame-clock';
import {sourceToSimulation} from '../../src/native-layout';
import {NATIVE_JUNGLE_CONFIGURED_ACTORS} from '../../src/native-jungle-configured-registry';
import {NATIVE_JUNGLE_CURRENT_GROUP_JOINS} from '../../src/native-jungle-map-selection-profile';
import {nativeJungleConfiguredStatsPrepared,type NativeConfiguredJungleKey} from '../../src/native-jungle-configured';
const canvas=document.querySelector<HTMLCanvasElement>('#overlay')!,ctx=canvas.getContext('2d')!,controls=document.querySelector<HTMLElement>('#controls')!,status=document.querySelector<HTMLElement>('#status')!;
const choices=['266010:1','266011:1','266013:1','2660131:1','2660132:1','2660133:1','266008:1','2660081:1','266050:1','266051:1','266052:1','2660521:1','2660522:1','266053:1','2660531:1','2660532:1','266054:1','2660541:1','166027:1','1641:1','166009:1','166018:1','166012:1','166022:1','1660221:1','16411:1','164101:1','266023:1','2660142:1','266060:1','266061:1']as const;
const requested=new URL(location.href).searchParams.get('jungle')??'266010:1';
if(!choices.some(k=>k===requested))throw new Error('Exact configured jungle identity required');
const key=requested as NativeConfiguredJungleKey,row=NATIVE_JUNGLE_CONFIGURED_ACTORS[key],displayName=row.localizedName??`Monster ${row.cfgId}`;
const selector=document.querySelector<HTMLSelectElement>('#jungle')!;
for(const k of choices){const option=document.createElement('option');option.value=k;option.textContent=`${NATIVE_JUNGLE_CONFIGURED_ACTORS[k].localizedName??`Monster ${NATIVE_JUNGLE_CONFIGURED_ACTORS[k].cfgId}`} · ${k}`;option.selected=k===key;selector.append(option);}
selector.addEventListener('change',()=>{const url=new URL(location.href);url.searchParams.set('jungle',selector.value);location.href=url.href;});
const game=new Game('hou-yi');
const fixture=game as unknown as {
 player:{pos:{x:number;y:number};skillRanks:number[];skillPoints:number};units:{id:number;hp:number;maxHp:number;nativeJungleKey?:string}[];
 camera:{x:number;y:number};gainXp:(unit:unknown,xp:number)=>void;waveScheduler:{update:()=>never[];nextBatchSeconds:number};
 createUnit:(kind:string,team:string,pos:{x:number;y:number},options:Record<string,unknown>)=>{id:number;pos:{x:number;y:number};hp:number;maxHp:number};
 arthurUltimateRawPosition:(unit:unknown)=>{x:number;y:number;z:number};
 updatePlayer:()=>void;updateBot:()=>void;
};
const currentPoint=NATIVE_JUNGLE_CURRENT_GROUP_JOINS.find(point=>point.cfgId===row.cfgId);
const monsterSourcePoint=currentPoint?{x:currentPoint.positionRaw[0]/1000,y:currentPoint.positionRaw[1]/1000,z:currentPoint.positionRaw[2]/1000}:{x:-15,y:0,z:row.raw.bIsBoss?-17:-21.5};
const playerSourcePoint={x:monsterSourcePoint.x-5,z:monsterSourcePoint.z-.5};
fixture.units=[fixture.player as unknown as typeof fixture.units[number]];fixture.player.pos=sourceToSimulation(playerSourcePoint);fixture.camera={...fixture.player.pos};
fixture.gainXp(fixture.player,nativeHeroXpRequiredForLevel(169,4));fixture.player.skillRanks=[1,1,1];fixture.player.skillPoints=0;
fixture.waveScheduler={update:()=>[],nextBatchSeconds:Infinity};fixture.updatePlayer=()=>{};fixture.updateBot=()=>{};
const target=fixture.createUnit('hero','red',sourceToSimulation({x:playerSourcePoint.x+6,z:playerSourcePoint.z}),{heroId:'angela',name:'Prepared hero',hp:10000,maxHp:10000,armor:0,magicArmor:0,attack:0,speed:0,spawn:sourceToSimulation({x:30,z:30})});
const stats=nativeJungleConfiguredStatsPrepared(key,0,{actualUnmodifiedStaticRowAndDefaultNoOverride:true,actualNormalValuePropertyGetterAndNoPerActorRemap:true,actualDynamicManagerClockMilliseconds:true});
const monster=fixture.createUnit('monster','neutral',sourceToSimulation(monsterSourcePoint),{nativeJungleKey:key,nativeConfigId:row.cfgId,nativeElevation:monsterSourcePoint.y,name:row.localizedName??'Prepared source monster',hp:stats.maxHp,...stats});
game.setInput({move:{x:0,y:0},aim:{x:target.pos.x-fixture.player.pos.x,y:target.pos.y-fixture.player.pos.y},pointerWorld:target.pos,attack:false});
const battlefield=new NativeBattlefield();canvas.before(battlefield.canvas);
document.querySelector<HTMLInputElement>('#terrain')!.addEventListener('change',event=>battlefield.setTerrainVisibleForInspection((event.currentTarget as HTMLInputElement).checked));
function resize(){canvas.width=innerWidth;canvas.height=innerHeight;battlefield.resize(innerWidth,innerHeight);}resize();addEventListener('resize',resize);
await battlefield.load(message=>status.textContent=message);
await battlefield.loadJungleTemplates([key],message=>status.textContent=message);
status.textContent=`Ready · ${displayName} · exact ${key}`;
for(const id of ['cast','cast-impact'])document.querySelector<HTMLButtonElement>('#'+id)!.disabled=false;
const clock=new BrowserNativeFrameClock();let running=false,last=performance.now(),pauseImpact=false,finish=false;
function cast(pause:boolean){game.setPaused(false);if(game.castSkill(2)){running=true;pauseImpact=pause;status.textContent='Ultimate running';}}
document.querySelector('#cast')!.addEventListener('click',()=>cast(false));document.querySelector('#cast-impact')!.addEventListener('click',()=>cast(true));
document.querySelector('#pause')!.addEventListener('click',()=>{running=false;game.setPaused(true);status.textContent='Paused';});
document.querySelector('#complete')!.addEventListener('click',()=>{game.setPaused(false);running=true;finish=true;status.textContent='Running through independent cleanup';});
document.querySelector('#reset')!.addEventListener('click',()=>location.reload());
function frame(now:number){
 const dt=Math.max(0,(now-last)/1000);last=now;game.observeRenderDelta(dt);
 for(const e of clock.advance(now,running).events)if(e.kind==='logic')game.updateNativeLogic(e.delta!);else if(e.kind==='micro')game.updateNativeActors(e.delta!);
 const view=game.renderState();battlefield.render(ctx,view,running?dt:0);const u=view.houYiUltimate;
 if(pauseImpact&&u.appliedHurts>0){running=false;pauseImpact=false;game.setPaused(true);status.textContent='Paused after hero impact and jungle burst';}
 if(finish&&u.births>0&&!u.casts&&!u.receivers.pendingActions&&!u.auxiliaryActions){running=false;finish=false;game.setPaused(true);status.textContent='Paused after receiver and actor cleanup';}
 controls.dataset.jungleKey=key;controls.dataset.monsterPointPolicy=currentPoint?'matched-native-map-source-point':'prepared-configured-inspection-point';controls.dataset.monsterSourcePoint=JSON.stringify(monsterSourcePoint);controls.dataset.monsterPhysicalPointRaw=JSON.stringify(fixture.arthurUltimateRawPosition(monster));controls.dataset.monsterId=String(monster.id);controls.dataset.targetHp=String(target.hp);controls.dataset.monsterHp=String(monster.hp);controls.dataset.monsterMaxHp=String(monster.maxHp);controls.dataset.ultimate=JSON.stringify(u);controls.dataset.running=String(running);
 document.querySelector('#readout')!.textContent=`Hero HP ${target.hp} · ${displayName} HP ${monster.hp}/${monster.maxHp} · burst hits ${u.appliedHurts} · control ${u.controlEntries}/${u.controlLeaves} · slow ${u.slowEntries}/${u.slowLeaves} · removed ${u.removals} · pending ${u.casts}/${u.receivers.pendingActions}/${u.auxiliaryActions}`;
 requestAnimationFrame(frame);
}requestAnimationFrame(frame);
