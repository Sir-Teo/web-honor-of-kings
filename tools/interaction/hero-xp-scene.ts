import{Game}from'../../src/game';import{NativeBattlefield}from'../../src/native-battlefield';import{sourceToSimulation}from'../../src/native-layout';
import{nativeHeroXpRequiredForLevel,NATIVE_HERO_XP_SOURCE}from'../../src/native-hero-xp';
const canvas=document.querySelector<HTMLCanvasElement>('#overlay')!,ctx=canvas.getContext('2d')!,controls=document.querySelector<HTMLElement>('#controls')!,status=document.querySelector<HTMLElement>('#status')!,input=document.querySelector<HTMLInputElement>('#amount')!;
type Player=ReturnType<Game['renderState']>['player'];type Fixture={player:Player&{pos:{x:number;y:number};hp:number;mana:number};units:Player[];camera:{x:number;y:number};gainXp:(u:Player,amount:number)=>void};
let game:Game,fixture:Fixture,receipt:unknown=null;
function player(){const p=fixture.player;return{level:p.level,xp:p.xp,xpNext:p.xpNext,hp:p.hp,maxHp:p.maxHp,mana:p.mana,maxMana:p.maxMana,attack:p.attack,skillPoints:p.skillPoints};}
function setup(){game=new Game('angela');fixture=game as unknown as Fixture;fixture.units=[fixture.player];fixture.player.pos=sourceToSimulation({x:-20,z:-20});fixture.camera={...fixture.player.pos};fixture.player.hp=Math.trunc(fixture.player.maxHp*.4);fixture.player.mana=Math.trunc(fixture.player.maxMana*.35);receipt=null;status.textContent='Ready · Angela level1 · damaged pools';}
function award(amount:number){const before=player();fixture.gainXp(fixture.player,amount);receipt={scalarDelta:amount,before,after:player(),diagnostics:game.renderState().heroXp,source:NATIVE_HERO_XP_SOURCE};status.textContent='Source scalar XP committed through Game';}
const battlefield=new NativeBattlefield();canvas.before(battlefield.canvas);function resize(){canvas.width=innerWidth;canvas.height=innerHeight;battlefield.resize(innerWidth,innerHeight);}resize();addEventListener('resize',resize);
await battlefield.load(message=>status.textContent=message);setup();document.querySelectorAll<HTMLButtonElement>('button').forEach(b=>b.disabled=false);
document.querySelector('#apply')!.addEventListener('click',()=>award(Number(input.value)));document.querySelector('#reset')!.addEventListener('click',setup);
document.querySelector('#level4')!.addEventListener('click',()=>{setup();award(nativeHeroXpRequiredForLevel(142,4));});document.querySelector('#cap')!.addEventListener('click',()=>{setup();award(1000000000);});
function frame(){const view=game.renderState();battlefield.render(ctx,view,0);const p=player();controls.dataset.player=JSON.stringify(p);controls.dataset.receipt=JSON.stringify(receipt);controls.dataset.diagnostics=JSON.stringify(view.heroXp);
 document.querySelector('#readout')!.textContent=`Level ${p.level} · XP ${p.xp}/${p.xpNext} · skill points ${p.skillPoints} · HP ${p.hp}/${p.maxHp} · mana ${p.mana}/${p.maxMana} · setters ${view.heroXp.latest?.levelSetterRequests.join(', ')??'—'}`;requestAnimationFrame(frame);}
requestAnimationFrame(frame);
