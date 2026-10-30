import{Game}from'../../src/game';import{NativeBattlefield}from'../../src/native-battlefield';import{sourceToSimulation,simulationToSource}from'../../src/native-layout';
const canvas=document.querySelector<HTMLCanvasElement>('#overlay')!,ctx=canvas.getContext('2d')!,controls=document.querySelector<HTMLElement>('#controls')!,status=document.querySelector<HTMLElement>('#status')!;
const kind=document.querySelector<HTMLSelectElement>('#kind')!,allies=document.querySelector<HTMLSelectElement>('#allies')!,distance=document.querySelector<HTMLSelectElement>('#distance')!;
type Unit=ReturnType<Game['renderState']>['units'][number];type Fixture={player:Unit&{pos:{x:number;y:number};nativeElevation:number};units:Unit[];camera:{x:number;y:number};updateBot:()=>void;updatePlayer:()=>void;
 createHero:(team:'blue',heroId:'arthur'|'angela'|'hou-yi',lane:'mid',index:number)=>Unit&{pos:{x:number;y:number};nativeElevation:number};applyDamageAmount:(source:Unit,target:Unit,amount:number)=>void};
let game:Game,fixture:Fixture,target:Unit,receipt:unknown=null;let baseline:{id:number;gold:number;xp:number;level:number}[]=[];
function setup(){
 game=new Game('arthur');fixture=game as unknown as Fixture;fixture.units=[fixture.player];fixture.updateBot=()=>{};fixture.updatePlayer=()=>{};
 for(let t=0;t<31020;t+=66){game.updateNativeLogic(66);game.updateNativeActors(66);}
 target=fixture.units.find(u=>kind.value==='jungle'?u.nativeJungleKey==='266010:1':u.kind==='minion'&&u.team==='red'&&!!u.nativeUnitKey)!;
 if(!target)throw new Error('Normal Game did not create the configured creep');
 const p=simulationToSource(target.pos);fixture.camera={...target.pos};fixture.player.pos=sourceToSimulation({x:p.x-(distance.value==='far'?30:2),z:p.z-.5});fixture.player.nativeElevation=target.nativeElevation??0;
 for(let i=0;i<Number(allies.value);i++){const a=fixture.createHero('blue',i%2?'hou-yi':'angela','mid',i+1);a.pos=sourceToSimulation({x:p.x+2+i*.5,z:p.z+1});a.nativeElevation=target.nativeElevation??0;}
 baseline=fixture.units.filter(u=>u.kind==='hero').map(u=>({id:u.id,gold:u.gold,xp:u.xp,level:u.level}));receipt=null;document.querySelector<HTMLButtonElement>('#kill')!.disabled=false;status.textContent='Ready · normal spawned creep at31.02s';
}
const battlefield=new NativeBattlefield();canvas.before(battlefield.canvas);function resize(){canvas.width=innerWidth;canvas.height=innerHeight;battlefield.resize(innerWidth,innerHeight);}resize();addEventListener('resize',resize);
await battlefield.load(message=>status.textContent=message);await battlefield.loadJungleTemplates(new Game('arthur').nativeJungleTemplateKeys,message=>status.textContent=message);
setup();document.querySelector<HTMLButtonElement>('#reset')!.disabled=false;for(const select of[kind,allies,distance])select.addEventListener('change',setup);document.querySelector('#reset')!.addEventListener('click',setup);
document.querySelector<HTMLButtonElement>('#kill')!.addEventListener('click',event=>{
 fixture.applyDamageAmount(fixture.player,target,1e6);const income=game.renderState().creepIncome;
 receipt={victimId:target.id,key:target.nativeJungleKey??target.nativeUnitKey,victimKind:target.kind,dead:target.dead,clockMs:game.renderState().jungle.clockMs,income,
  heroes:baseline.map(old=>{const u=fixture.units.find(u=>u.id===old.id)!;return{...old,goldAfter:u.gold,goldDelta:u.gold-old.gold,xpAfter:u.xp,levelAfter:u.level,award:income.latest?.awards.find(a=>a.heroId===u.id)??null};})};
 (event.currentTarget as HTMLButtonElement).disabled=true;status.textContent='Lethal hurt committed source creep rewards';
});
function frame(){const view=game.renderState();battlefield.render(ctx,view,0);controls.dataset.scenario=JSON.stringify({kind:kind.value,allies:Number(allies.value),distance:distance.value});controls.dataset.receipt=JSON.stringify(receipt);controls.dataset.creep=JSON.stringify({id:target.id,key:target.nativeJungleKey??target.nativeUnitKey,hp:target.hp,maxHp:target.maxHp});
 const latest=view.creepIncome.latest;document.querySelector('#readout')!.textContent=latest?`Getter ${latest.getters.goldGetter}g / ${latest.getters.experienceGetter}XP · ${latest.awards.map(a=>`${a.heroId===view.player.id?'Player':'Ally'} +${a.gold}g +${a.experience}XP`).join(' · ')}`:`${target.name} HP ${target.hp}/${target.maxHp} · player level ${view.player.level} · apply a lethal hit to inspect awards`;requestAnimationFrame(frame);}
requestAnimationFrame(frame);
