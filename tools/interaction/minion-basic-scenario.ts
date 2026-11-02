import {Game} from '../../src/game';
import type {HeroId} from '../../src/heroes';
import {sourceToSimulation} from '../../src/native-layout';
import {NATIVE_WAVE_UNITS,NATIVE_WAVE_PROFILE} from '../../src/native-wave-profile';
import {nativeMinionStats} from '../../src/native-minion-stats';
import {configuredMinionAttack,type BrowserMinionReplacement} from '../../src/browser-minion-attack';
import {NATIVE_NORMAL_MINION_SIGHT_RANGES} from '../../src/native-minion-sight-runtime-profile';
import type {BrowserAngelaS2Control} from '../../src/browser-angela-s2-control';
import type {NativeMinionAttackPath} from '../../src/native-minion-attack-path';
type ViewUnit=ReturnType<Game['sceneState']>['units'][number];
type Unit={-readonly[K in keyof ViewUnit]:ViewUnit[K]};
type PreparedGame={player:Unit;units:Unit[];
 createUnit(kind:'minion'|'hero',team:'red'|'blue',pos:{x:number;y:number},options:Partial<Unit>):Unit;
 spawnNativeMinion(request:{team:'blue';lane:'top';unitKey:string;waveId:number;slotIndex:number}):void;
 basicAttack(source:Unit,target:Unit):void;basicCooldownReady(source:Unit):boolean;basicSearchContains(source:Unit,target:Unit):boolean;
 isStunned(source:Unit):boolean;
 basicSearchRangeRaw(source:Unit):number;killUnit(source:Unit,target:Unit):void;
 movementRawPosition(position:{x:number;y:number}):{x:number;y:number;z:number};
 minionReplacements:WeakMap<Unit,BrowserMinionReplacement>;
 normalMinionBots:WeakMap<Unit,{brain:NativeMinionAttackPath;lastFrame:number;treeStepped:boolean}>;
 normalMinionUpdatePeriod:number;
 arthurUltimateControls:Map<number,Set<string>>;
 enterCinderControl(source:Unit,target:Unit,deltaMs:number):void;cinderControls:WeakMap<Unit,BrowserAngelaS2Control>;
 nearestNormalMinionEnemy(source:Unit,sightRaw:number,abandonId?:number,currentLine?:boolean):Unit|undefined;
 nearestEnemy(source:Unit,range:number,predicate:(target:Unit)=>boolean):Unit|undefined;
 updateBot:(unit:Unit,dt:number,deltaMs:number)=>void;updateStructure:()=>void;advanceHeroRegeneration:()=>void;advanceManaRegeneration:()=>void;
 deliverArthurPassive:()=>void;advanceArthurPassiveActions:()=>void;
 waveScheduler:{update:()=>never[];nextBatchSeconds:number};jungleCamps:{advanceTo:()=>never[]}};
export const MINION_COMMANDS=['minion-attack','minion-auto-attack','minion-target-near','minion-target-far','minion-source-die','minion-target-die','minion-source-forbid','minion-hero-attack','minion-hero-ultimate','minion-ai-toggle','minion-target-pair','minion-target-boundary','minion-priority-target','minion-follow-route','minion-route-next'] as const;
export type MinionCommand=typeof MINION_COMMANDS[number];
/** Prepared source/receivers. Manual requests use Game's search/root path;
 * optional AI delegates to the ordinary Game bot with controlled candidates. */
export class MinionBasicScenario{
 readonly game:Game;
 readonly source:Unit;
 readonly target:Unit;
 private attackPending=false;
 private autoAttack=false;
 private aiEnabled=false;
 private aiUsed=false;
 private routeUsed=false;
 private sourceForbidUsed=false;
 private heroAttackPending=false;
 private heroAttackUsed=false;
 private secondTarget:Unit|null=null;
 private laneTarget:Unit|null=null;
 private ultimateTarget:Unit|null=null;
 private ultimateAttempts=0;
 private ultimateAccepted=0;
 private ultimateLastAccepted=false;
 readonly sightRaw:number|null;
 private point=(meters:number)=>sourceToSimulation({x:-20+meters,z:-20});
 private prepareAiControls(){
  this.aiUsed=true;
  // Match the existing world-spawn browser strategy range. Source attack
  // reach still comes from the installed slot, independently of this field.
  this.source.range=this.source.ranged?240:55;
 }
 constructor(hero:HeroId,readonly unitKey:string){
  if(configuredMinionAttack(unitKey)===undefined)throw Error('Configured lane-minion key required');
  this.sightRaw=Object.hasOwn(NATIVE_NORMAL_MINION_SIGHT_RANGES,unitKey)?NATIVE_NORMAL_MINION_SIGHT_RANGES[unitKey as keyof typeof NATIVE_NORMAL_MINION_SIGHT_RANGES]:null;
  this.game=new Game(hero);const f=this.game as unknown as PreparedGame;this.target=f.player;f.units=[this.target];
  this.target.pos=this.point(1);this.target.hp=this.target.maxHp=10000;this.target.armor=0;
  const n=NATIVE_WAVE_UNITS[unitKey as keyof typeof NATIVE_WAVE_UNITS],stats=nativeMinionStats(unitKey,0);
  this.source=f.createUnit('minion','red',this.point(0),{nativeUnitKey:unitKey,nativeConfigId:n.cfgId,nativeTemplate:n.templateId,
   hp:stats.maxHp,maxHp:stats.maxHp,attack:stats.attack,armor:stats.armor,magicArmor:stats.magicArmor,speed:stats.speedRaw,
   ranged:n.soldierTypeEnum!=='RES_SOLDIER_TYPE_MELEE',nativeDeathSeconds:n.deathClipSeconds,attackTimer:0});
  const updateBot=f.updateBot.bind(f);
  f.updateBot=(unit,dt,deltaMs)=>{
   if(unit!==this.source)return;
   if(this.aiEnabled){updateBot(unit,dt,deltaMs);return;}
   const requested=this.attackPending||this.autoAttack;this.attackPending=false;
   if(requested&&!this.source.dead&&!this.target.dead&&f.basicCooldownReady(unit)&&f.basicSearchContains(unit,this.target))f.basicAttack(unit,this.target);
  };
  f.updateStructure=f.advanceHeroRegeneration=f.advanceManaRegeneration=f.deliverArthurPassive=f.advanceArthurPassiveActions=()=>{};
  f.waveScheduler={update:()=>[],nextBatchSeconds:Infinity};f.jungleCamps.advanceTo=()=>[];
 }
 attackReadiness(){
  const f=this.game as unknown as PreparedGame;
  return this.source.dead?'source dead':f.isStunned(this.source)||this.source.channel>0?'restricted':f.basicCooldownReady(this.source)?'ready':'active attack';
 }
 prepareInput(){this.game.setInput({move:{x:0,y:0},aim:{x:1,y:0},pointerWorld:{...this.source.pos},attack:this.heroAttackPending,targetMode:'all'});this.heroAttackPending=false;}
 command(command:MinionCommand){
  const f=this.game as unknown as PreparedGame;
  if(command==='minion-ai-toggle'){
   this.prepareAiControls();this.aiEnabled=!this.aiEnabled;this.attackPending=this.autoAttack=false;
   return this.aiEnabled?'Source minion uses the real bot on each Actor decision':'Bot input stopped; accepted Actions continue';
  }
  if(command==='minion-source-die'||command==='minion-target-die'){
   this.attackPending=this.autoAttack=false;
   const victim=command==='minion-source-die'?this.source:this.target,attacker=victim===this.source?this.target:this.source;
   if(victim.dead)return'Already dead; reset to repeat';
   f.killUnit(attacker,victim);return'Prepared death through the ordinary Game receiver; released Actions continue';
  }
  if(this.source.dead||this.target.dead)return'Reset to repeat with a living source and target';
  if(command==='minion-hero-attack'){
   if(this.target.heroId!=='arthur')return'Choose Arthur to test the ordinary minion hit reaction';
   this.heroAttackUsed=true;this.heroAttackPending=true;return'Arthur attack input queued for the next Actor; place the target near the source to hit';
  }
  if(command==='minion-hero-ultimate'){
   if(this.target.heroId!=='arthur')return'Choose Arthur to test the ultimate field';
   if(!this.ultimateTarget){
    const a=f.movementRawPosition(this.source.pos);
    this.ultimateTarget=f.createUnit('hero','red',sourceToSimulation({x:(a.x+3000)/1000,z:a.z/1000}),{heroId:'angela',name:'Ultimate target',hp:10000,maxHp:10000,armor:0,magicArmor:0});
    this.target.skillRanks[2]=1;
   }
   this.game.setInput({move:{x:0,y:0},aim:{x:this.ultimateTarget.pos.x-this.target.pos.x,y:this.ultimateTarget.pos.y-this.target.pos.y},pointerWorld:{...this.ultimateTarget.pos},attack:false});
   this.ultimateAttempts++;this.ultimateLastAccepted=this.game.castSkill(2);
   if(this.ultimateLastAccepted)this.ultimateAccepted++;
   return this.ultimateLastAccepted?'Arthur rank1 ultimate accepted; step to inspect the real dash, field and minion reaction':'Ultimate not accepted; cooldown, range and control gates remain active. Reset for a fresh setup';
  }
  if(command==='minion-source-forbid'){
   if(this.sightRaw===null)return'Prepared142291 AI admission is available for the23 normal keys; siege controls remain qualified';
   this.sourceForbidUsed=true;f.enterCinderControl(this.target,this.source,0);
   return'Prepared142291 source restriction: next positive Action begins1000ms of movement/skill blocking; AI decisions continue';
  }
  if(command==='minion-follow-route'){
   const profile=NATIVE_WAVE_PROFILE.red.top;
   f.normalMinionBots.delete(this.source);
   this.prepareAiControls();this.routeUsed=true;this.aiEnabled=true;this.attackPending=this.autoAttack=false;
   this.source.pos=sourceToSimulation(profile.spawnAnchor);this.source.lane='top';this.source.pathIndex=0;
   this.source.routePoints=profile.routePoints.map(sourceToSimulation);this.source.nativeAttackRouteId=profile.routeId;
   // Park prepared receivers beyond this authored route so ordinary bot input
   // reaches the no-target movement branch. Existing accepted Actions continue.
   this.target.pos=sourceToSimulation({x:-100,z:-100});
   if(this.secondTarget)this.secondTarget.pos=sourceToSimulation({x:-101,z:-100});
   if(this.laneTarget)this.laneTarget.pos=sourceToSimulation({x:-102,z:-100});
   return'Following the authored red top route; receivers parked outside sight. Existing accepted Actions continue';
  }
  if(command==='minion-route-next'){
   if(!this.routeUsed)return'Assign the authored route first';
   const points=this.source.routePoints!,next=this.source.pathIndex+1;
   if(next>=points.length)return'Already at the final route goal';
   this.source.pos={...points[next]};return'Placed source at the next waypoint; step to inspect ordered goal changes';
  }
  if(command==='minion-attack'){this.aiEnabled=false;this.attackPending=true;return'One prepared minion attack request queued for the next Actor frame';}
  if(command==='minion-auto-attack'){this.aiEnabled=false;this.autoAttack=!this.autoAttack;return this.autoAttack?'Repeating prepared attack requests':'Repeated requests released; existing Actions continue';}
  if(command==='minion-priority-target'){
   if(this.sightRaw===null)return'Priority replacement is available for the23 normal lane keys; siege selection remains provisional';
   this.prepareAiControls();const a=f.movementRawPosition(this.source.pos);
   this.target.pos=sourceToSimulation({x:(a.x+6000)/1000,z:a.z/1000});
   if(this.secondTarget)this.secondTarget.pos=sourceToSimulation({x:-101,z:-100});
   const position=sourceToSimulation({x:(a.x+6500)/1000,z:a.z/1000});
   if(!this.laneTarget){
    f.spawnNativeMinion({team:'blue',lane:'top',unitKey:'166000:1',waveId:0,slotIndex:0});this.laneTarget=f.units.at(-1)!;
   }
   this.laneTarget.pos=position;
   return'Hero at6m; enemy lane minion at6.5m. Enable AI and step to observe priority replacement';
  }
  if(command==='minion-target-pair'||command==='minion-target-boundary'){
   if(command==='minion-target-boundary'&&this.sightRaw===null)return'Sight boundary is available for the23 normal lane keys; siege selection is still provisional';
   this.prepareAiControls();
   if(this.laneTarget)this.laneTarget.pos=sourceToSimulation({x:-102,z:-100});
   const a=f.movementRawPosition(this.source.pos),relative=(x:number,z=0)=>sourceToSimulation({x:(a.x+x)/1000,z:(a.z+z)/1000});
   if(!this.secondTarget)this.secondTarget=f.createUnit('hero','blue',relative(0,6500),{heroId:this.target.heroId,hp:10000,maxHp:10000,armor:0});
   if(command==='minion-target-pair'){
    this.target.pos=relative(6000);this.secondTarget.pos=relative(0,6500);
    return'Target A at X6m; target B at Z6.5m. Enable minion AI, then step to inspect selection and approach';
   }
   this.target.pos=relative(this.sightRaw!);this.secondTarget.pos=relative(this.sightRaw!+1000);
   return'Target A exactly at sight; target B one metre outside. Existing accepted Actions keep their targets';
  }
  const metres=command==='minion-target-near'?1:12;
  const origin=f.movementRawPosition(this.source.pos);
  this.target.pos=this.routeUsed?sourceToSimulation({x:origin.x/1000+metres,z:origin.z/1000}):this.point(metres);
  return metres===1?'Target placed one metre away':'Target placed twelve metres away';
 }
 report(state=this.game.renderState()){
  const f=this.game as unknown as PreparedGame,replacement=f.minionReplacements.get(this.source),bot=f.normalMinionBots.get(this.source),brain=bot?.brain;
  const behavior=brain?.inspect(),restriction=this.sourceForbidUsed?f.cinderControls.get(this.source):undefined;
  const a=f.movementRawPosition(this.source.pos),b=f.movementRawPosition(this.target.pos);
  return{unitKey:this.unitKey,sourceId:this.source.id,sourceHealth:this.source.hp,sourceDead:this.source.dead,sourceAnimation:this.source.animationName,
   targetId:this.target.id,targetHealth:this.target.hp,targetMaximumHealth:this.target.maxHp,targetDead:this.target.dead,targetDistanceRaw:Math.hypot(b.x-a.x,b.z-a.z),
   selectedSkillId:replacement?.skillId??configuredMinionAttack(this.unitKey)!,replacement:replacement?{...replacement}:null,
   searchRangeRaw:f.basicSearchRangeRaw(this.source),attackPending:this.attackPending,autoAttack:this.autoAttack,attacks:state.minionAttacks,
   ...(this.routeUsed?{route:{team:'red' as const,lane:'top' as const,attackRouteId:this.source.nativeAttackRouteId!,
    waypointIndex:this.source.pathIndex,waypointCount:this.source.routePoints!.length,goalPositionRaw:f.movementRawPosition(this.source.routePoints![this.source.pathIndex])}}:{}),
   ...(this.heroAttackUsed?{heroAttack:{pending:this.heroAttackPending,controls:state.arthurBasic.controls.filter(c=>c.targetId===this.source.id)}}:{}),
   ...(this.ultimateTarget?{heroUltimate:{attempts:this.ultimateAttempts,accepted:this.ultimateAccepted,lastAccepted:this.ultimateLastAccepted,
    targetId:this.ultimateTarget.id,targetHealth:this.ultimateTarget.hp,targetDead:this.ultimateTarget.dead,targetPositionRaw:f.movementRawPosition(this.ultimateTarget.pos),
    playerPositionRaw:b,cooldownMs:Math.round(this.target.cooldowns[2]*1000),sourceElevationRaw:Math.round((this.source.nativeElevation??0)*1000),
    sourceControls:[...(f.arthurUltimateControls.get(this.source.id)??[])],...state.arthurUltimate}}:{}),
   ...(this.sourceForbidUsed?{sourceRestriction:{active:restriction?.blocksAbilities()??false,remainingActionMs:restriction?.remainingActionMs()??0,...restriction?.inspect()}}:{}),
   ...(this.aiUsed?{ai:{enabled:this.aiEnabled,sightRaw:this.sightRaw,
    ...(behavior?{behavior}:{}),
    ...(bot?{agent:{lastFrame:bot.lastFrame,period:f.normalMinionUpdatePeriod,treeStepped:bot.treeStepped}}:{}),
    ...(brain?.approachingTargetId?{approachTargetId:brain.approachingTargetId}:{}),
    nextCandidateId:this.source.dead?null:(this.sightRaw===null?f.nearestEnemy(this.source,this.source.range+65,u=>u.team!=='neutral'):f.nearestNormalMinionEnemy(this.source,this.sightRaw,behavior?.abandonTargetId??0))?.id??null,
    activeTargetId:state.minionAttacks.roots.find(r=>r.sourceId===this.source.id)?.targetId??null,
    sourcePositionRaw:a,targets:[this.target,...(this.secondTarget?[this.secondTarget]:[]),...(this.laneTarget?[this.laneTarget]:[])].map((t,i)=>{const p=f.movementRawPosition(t.pos);return{id:t.id,label:String.fromCharCode(65+i),kind:t.kind,health:t.hp,dead:t.dead,positionRaw:p,distanceSquared:(p.x-a.x)**2+(p.z-a.z)**2};})}}:{}),};
 }
}
