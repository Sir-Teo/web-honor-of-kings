/** Isolated ordinary Game gold clock. AI, waves and camp births are disabled;
 * gold delivery and the normal logical/Actor phase entry points remain intact. */
import {Game} from '../../src/game';import {NativeBattlefield} from '../../src/native-battlefield';
const canvas=document.querySelector<HTMLCanvasElement>('#overlay')!,ctx=canvas.getContext('2d')!,controls=document.querySelector<HTMLElement>('#controls')!,status=document.querySelector<HTMLElement>('#status')!;
const game=new Game('hou-yi');type ViewUnit=ReturnType<Game['renderState']>['units'][number];type Unit={-readonly[P in keyof ViewUnit]:ViewUnit[P]};
const fixture=game as unknown as {player:Unit;units:Unit[];createUnit:(k:string,t:string,p:{x:number;y:number},o:Partial<Unit>)=>Unit;
 waveScheduler:{update:()=>never[];nextBatchSeconds:number};jungleCamps:{advanceTo:()=>never[]};updateBot:()=>void;updatePlayer:()=>void};
fixture.units=[fixture.player];fixture.waveScheduler={update:()=>[],nextBatchSeconds:Infinity};fixture.jungleCamps.advanceTo=()=>[];
fixture.updateBot=()=>{};fixture.updatePlayer=()=>{};
const ally=fixture.createUnit('hero','blue',{x:fixture.player.pos.x+45,y:fixture.player.pos.y},{heroId:'angela',name:'Prepared allied hero'});
const minion=fixture.createUnit('minion','blue',{x:fixture.player.pos.x+80,y:fixture.player.pos.y},{name:'Non-hero control'});
const battlefield=new NativeBattlefield();canvas.before(battlefield.canvas);function resize(){canvas.width=innerWidth;canvas.height=innerHeight;battlefield.resize(innerWidth,innerHeight);}resize();addEventListener('resize',resize);
await battlefield.load(m=>status.textContent=m);status.textContent='Ready · isolated normal Game gold delivery';document.querySelectorAll<HTMLButtonElement>('button').forEach(b=>b.disabled=false);
let frames=0;game.setPaused(true);
function advanceTo(ms:number){game.setPaused(false);while(Math.round(game.renderState().time*1000)<ms){game.updateNativeLogic(66);game.updateNativeActors(66);frames++;}game.setPaused(true);}
for(const [id,ms]of [['before',29040],['start',30030],['second',31020],['later',40062]]as const)document.querySelector('#'+id)!.addEventListener('click',()=>advanceTo(ms));
document.querySelector('#step')!.addEventListener('click',()=>advanceTo(Math.round(game.renderState().time*1000)+66));
document.querySelector('#dead')!.addEventListener('click',()=>{ally.dead=true;ally.respawn=999;status.textContent='Allied hero marked dead in prepared scene';});
document.querySelector('#paused')!.addEventListener('click',()=>{game.setPaused(true);game.updateNativeLogic(66);game.updateNativeActors(66);status.textContent='Attempted a logical update while paused';});
document.querySelector('#reset')!.addEventListener('click',()=>location.reload());
function frame(){const v=game.renderState();battlefield.render(ctx,v,0);const gold=(v as unknown as Record<string,unknown>).battleGold??null;
 controls.dataset.receipt=JSON.stringify({logicalMs:Math.round(v.time*1000),frames,frame:v.frame,playerGold:fixture.player.gold,allyGold:ally.gold,allyDead:ally.dead,minionGold:minion.gold,playerXp:fixture.player.xp,allyXp:ally.xp,battleGold:gold});
 document.querySelector('#readout')!.textContent=`Time ${v.time.toFixed(2)}s · Player gold ${fixture.player.gold} · Ally gold ${ally.gold}${ally.dead?' (dead)':''} · Non-hero ${minion.gold}`;requestAnimationFrame(frame);
}requestAnimationFrame(frame);
