/** Deterministic Game inspection: one configured monster, one stationary hero,
 * manually accepted attacks and integer logical frames. AI, waves and camp
 * timers are disabled. This scene is not a native capture or normal match. */
import {Game} from '../../src/game';
import {NativeBattlefield} from '../../src/native-battlefield';
import {BrowserJungleCamps} from '../../src/browser-jungle-camps';
import {NATIVE_JUNGLE_CONFIGURED_ACTORS} from '../../src/native-jungle-configured-registry';
import {sourceToSimulation} from '../../src/native-layout';
const canvas=document.querySelector<HTMLCanvasElement>('#overlay')!,ctx=canvas.getContext('2d')!;
const controls=document.querySelector<HTMLElement>('#controls')!,status=document.querySelector<HTMLElement>('#status')!;
const selector=document.querySelector<HTMLSelectElement>('#monster')!;
const camps=new BrowserJungleCamps();camps.advanceTo(100000);const spawns=camps.advanceTo(104000);
const choices=[...new Set(spawns.map(s=>s.plan.member.configuredKey))];
const requested=new URL(location.href).searchParams.get('monster')??'266008:1';
const selected=spawns.find(s=>s.plan.member.configuredKey===requested);if(!selected)throw new Error('Selected ordinary monster identity required');
for(const key of choices){const o=document.createElement('option');o.value=key;o.textContent=`${NATIVE_JUNGLE_CONFIGURED_ACTORS[key].localizedName??key} · ${key}`;o.selected=key===requested;selector.append(o);}
selector.addEventListener('change',()=>{const u=new URL(location.href);u.searchParams.set('monster',selector.value);location.href=u.href;});
const game=new Game('hou-yi');type ViewUnit=ReturnType<Game['renderState']>['units'][number];type Unit={-readonly[P in keyof ViewUnit]:ViewUnit[P]};
const fixture=game as unknown as {units:Unit[];player:Unit;camera:{x:number;y:number};spawnBrowserJungleMonster:(s:typeof selected)=>void;
 advanceWorld:()=>void;advanceHeroRegeneration:()=>void;updateBot:()=>void;updatePlayer:()=>void;basicAttack:(s:Unit,t:Unit)=>void};
fixture.units=[fixture.player];fixture.advanceWorld=()=>{};fixture.advanceHeroRegeneration=()=>{};fixture.updateBot=()=>{};fixture.updatePlayer=()=>{};
fixture.spawnBrowserJungleMonster(selected);const monster=fixture.units.find(u=>u.nativeJungleSpawnId===selected.id)!;
const raw=selected.plan.member.positionRaw;
const distanceRaw=Number(new URL(location.href).searchParams.get('distance')??2000);if(!Number.isInteger(distanceRaw)||distanceRaw<1000||distanceRaw>9000)throw new Error('Prepared target distance1000..9000raw required');
fixture.player.pos=sourceToSimulation({x:raw[0]/1000,z:raw[2]/1000+distanceRaw/1000});fixture.player.nativeElevation=raw[1]/1000;
fixture.player.spawn=sourceToSimulation({x:60,z:60});fixture.player.hp=fixture.player.maxHp=100000;
fixture.player.armor=fixture.player.magicArmor=0;fixture.camera={...monster.pos};game.setPaused(true);
const battlefield=new NativeBattlefield();canvas.before(battlefield.canvas);
function resize(){canvas.width=innerWidth;canvas.height=innerHeight;battlefield.resize(innerWidth,innerHeight);}resize();addEventListener('resize',resize);
await battlefield.load(m=>status.textContent=m);await battlefield.loadJungleTemplates([selected.plan.member.configuredKey],m=>status.textContent=m);
status.textContent='Ready · isolated configured Game attack';document.querySelectorAll<HTMLButtonElement>('button').forEach(b=>b.disabled=false);
let accepted=0,frames=0;
document.querySelector('#attack')!.addEventListener('click',()=>{const before=game.renderState().jungleAttacks.acceptedRoots;fixture.basicAttack(monster,fixture.player);accepted++;status.textContent=game.renderState().jungleAttacks.acceptedRoots>before?'Attack accepted; advance logical frames':'Request rejected by current root or configured range';});
function advance(count:number){game.setPaused(false);for(let i=0;i<count;i++){game.updateNativeLogic(66);game.updateNativeActors(66);frames++;}game.setPaused(true);}
document.querySelector('#step')!.addEventListener('click',()=>advance(1));document.querySelector('#five')!.addEventListener('click',()=>advance(5));
document.querySelector('#thirty')!.addEventListener('click',()=>advance(30));document.querySelector('#reset')!.addEventListener('click',()=>location.reload());
document.querySelector('#four')!.addEventListener('click',()=>advance(4));document.querySelector('#nineteen')!.addEventListener('click',()=>advance(19));
document.querySelector('#finish-root')!.addEventListener('click',()=>{for(let i=0;i<50&&game.renderState().jungleAttacks.roots.length;i++)advance(1);status.textContent='Paused after strict root completion';});
document.querySelector('#finish-effects')!.addEventListener('click',()=>{for(let i=0;i<100;i++){const v=game.renderState();if(!v.jungleAttacks.roots.length&&!v.jungleAttacks.projectiles.length&&!v.jungleAttacks.damageChildren.length&&!v.jungleAttacks.slows.length&&!v.houYiUltimate.auxiliaryActions)break;advance(1);}status.textContent='Paused after independent action/status cleanup';});
document.querySelector('#move-target')!.addEventListener('click',()=>{fixture.player.pos=sourceToSimulation({x:raw[0]/1000,z:raw[2]/1000+10});status.textContent='Prepared hero moved outside the frozen box';});
document.querySelector('#paused')!.addEventListener('click',()=>{game.setPaused(true);game.updateNativeLogic(66);game.updateNativeActors(66);status.textContent='Attempted update while paused';});
function frame(){const view=game.renderState();battlefield.render(ctx,view,0);
 const attackState=(view as unknown as Record<string,unknown>).jungleAttacks??null;
 controls.dataset.receipt=JSON.stringify({key:requested,distanceRaw,inputRequests:accepted,frames,logicalMs:Math.round(view.time*1000),
  frame:view.frame,heroHp:fixture.player.hp,monsterHp:monster.hp,monsterAttack:monster.attack,animation:monster.animationName,auxiliaryActions:view.houYiUltimate.auxiliaryActions,attackState});
 document.querySelector('#readout')!.textContent=`Frames ${frames} · requests ${accepted} · Hero HP ${fixture.player.hp}/100000 · Monster AD ${monster.attack} · animation ${monster.animationName||'—'}`;
 requestAnimationFrame(frame);
}requestAnimationFrame(frame);
