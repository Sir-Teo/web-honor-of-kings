import {Game} from '../../src/game';
import type {HeroId} from '../../src/heroes';
import {BrowserJungleCamps,type BrowserJungleSpawn} from '../../src/browser-jungle-camps';
import {nativeJungleConfiguredBasicMetrics} from '../../src/native-jungle-basic-metrics';
import {NATIVE_JUNGLE_CONFIGURED_ACTORS} from '../../src/native-jungle-configured-registry';
import {sourceToSimulation} from '../../src/native-layout';
import type {BrowserJungleGameplay} from '../../src/browser-jungle-gameplay';
type ViewUnit=ReturnType<Game['sceneState']>['units'][number];
type Unit={-readonly[K in keyof ViewUnit]:ViewUnit[K]};
type PreparedGame={units:Unit[];player:Unit;spawnBrowserJungleMonster(spawn:BrowserJungleSpawn):void;
 createUnit(kind:'hero',team:'red',pos:{x:number;y:number},options:Partial<Unit>):Unit;
 basicAttack(source:Unit,target:Unit):void;basicCooldownReady(source:Unit):boolean;isStunned(source:Unit):boolean;
 killUnit(source:Unit,target:Unit):void;jungleLifeId(unit:Unit):string;jungleCombat:BrowserJungleGameplay;
 movementRawPosition(pos:{x:number;y:number}):{x:number;y:number;z:number};arthurUltimateControls:Map<number,Set<string>>;
 updateBot(unit:Unit,dt:number,deltaMs:number):void;advanceHeroRegeneration:()=>void;advanceManaRegeneration:()=>void;
 deliverArthurPassive:()=>void;advanceArthurPassiveActions:()=>void;
 waveScheduler:{update:()=>never[];nextBatchSeconds:number};jungleCamps:{advanceTo:()=>never[]}};
const camps=new BrowserJungleCamps();camps.advanceTo(100000);const spawns=camps.advanceTo(104000);
export const JUNGLE_LAB_OPTIONS=[...new Set(spawns.map(s=>s.plan.member.configuredKey))].map(key=>({key,
 label:NATIVE_JUNGLE_CONFIGURED_ACTORS[key].localizedName??key,skillId:nativeJungleConfiguredBasicMetrics(key).skillId}));
export const JUNGLE_COMMANDS=['jungle-attack','jungle-repeat','jungle-ai-toggle','jungle-target-near','jungle-target-far','jungle-source-die','jungle-target-die','jungle-hero-ultimate'] as const;
export type JungleCommand=typeof JUNGLE_COMMANDS[number];
export const configuredJungleLabKey=(key:unknown):key is string=>typeof key==='string'&&JUNGLE_LAB_OPTIONS.some(row=>row.key===key);
export const configuredJungleLabSpawn=(key:string)=>spawns.find(spawn=>spawn.plan.member.configuredKey===key);
/** One source-backed camp actor in a prepared flat scene; real Game combat
 * and optional current bot policy, with other actors/waves/regen disabled. */
export class JungleAttackScenario{
 readonly game:Game;readonly source:Unit;readonly target:Unit;
 private attackPending=false;private repeat=false;private aiEnabled=false;
 private ultimateTarget:Unit|null=null;private ultimateAttempts=0;private ultimateAccepted=0;private lastUltimateAccepted=false;
 private point=(metres:number)=>sourceToSimulation({x:-20+metres,z:-20});
 constructor(hero:HeroId,readonly unitKey:string){
  const spawn=configuredJungleLabSpawn(unitKey);if(!spawn)throw Error('Unknown configured jungle lab key');
  this.game=new Game(hero);const f=this.game as unknown as PreparedGame;this.target=f.player;f.units=[this.target];
  this.target.pos=this.point(1);this.target.spawn=this.point(1);this.target.hp=this.target.maxHp=10000;this.target.armor=0;
  f.spawnBrowserJungleMonster(spawn);this.source=f.units.at(-1)!;this.source.pos=this.point(0);this.source.spawn=this.point(0);this.source.nativeElevation=0;
  const updateBot=f.updateBot.bind(f);
  f.updateBot=(unit,dt,deltaMs)=>{
   if(unit!==this.source)return;
   if(this.aiEnabled){unit.nativeJungleAggressorId=this.target.id;updateBot(unit,dt,deltaMs);return;}
   const request=this.attackPending||this.repeat;this.attackPending=false;
   if(request&&!unit.dead&&!this.target.dead)f.basicAttack(unit,this.target);
  };
  f.advanceHeroRegeneration=f.advanceManaRegeneration=f.deliverArthurPassive=f.advanceArthurPassiveActions=()=>{};
  f.waveScheduler={update:()=>[],nextBatchSeconds:Infinity};f.jungleCamps.advanceTo=()=>[];
 }
 prepareInput(){this.game.setInput({move:{x:0,y:0},aim:{x:1,y:0},pointerWorld:{...this.source.pos},attack:false});}
 command(command:JungleCommand){
  const f=this.game as unknown as PreparedGame;
  if(command==='jungle-source-die'||command==='jungle-target-die'){
   this.attackPending=this.repeat=false;const victim=command==='jungle-source-die'?this.source:this.target;
   if(victim.dead)return'Already dead; reset to repeat';f.killUnit(victim===this.source?this.target:this.source,victim);return'Prepared death through Game; released children retain their lifecycle';
  }
  if(this.source.dead||this.target.dead)return'Reset to repeat with living actors';
  if(command==='jungle-ai-toggle'){this.aiEnabled=!this.aiEnabled;this.attackPending=this.repeat=false;return this.aiEnabled?'Current jungle bot enabled with the player as prepared aggressor':'Bot input stopped; accepted Actions continue';}
  if(command==='jungle-attack'){this.aiEnabled=false;this.attackPending=true;return'One jungle attack request queued for the next Actor';}
  if(command==='jungle-repeat'){this.aiEnabled=false;this.repeat=!this.repeat;return this.repeat?'Repeating prepared jungle attack requests':'Repeated requests released; accepted Actions continue';}
  if(command==='jungle-hero-ultimate'){
   if(this.target.heroId!=='arthur')return'Choose Arthur to test ultimate interruption';
   if(!this.ultimateTarget){const a=f.movementRawPosition(this.source.pos);this.ultimateTarget=f.createUnit('hero','red',sourceToSimulation({x:(a.x+3000)/1000,z:a.z/1000}),{heroId:'angela',name:'Ultimate target',hp:10000,maxHp:10000,armor:0,magicArmor:0});this.target.skillRanks[2]=1;}
   this.game.setInput({move:{x:0,y:0},aim:{x:this.ultimateTarget.pos.x-this.target.pos.x,y:this.ultimateTarget.pos.y-this.target.pos.y},pointerWorld:{...this.ultimateTarget.pos},attack:false});
   this.ultimateAttempts++;this.lastUltimateAccepted=this.game.castSkill(2);if(this.lastUltimateAccepted)this.ultimateAccepted++;
   return this.lastUltimateAccepted?'Arthur rank1 ultimate accepted':'Ultimate not accepted; ordinary cooldown, range and control gates remain active';
  }
  const a=f.movementRawPosition(this.source.pos),metres=command==='jungle-target-near'?1:12;
  this.target.pos=sourceToSimulation({x:a.x/1000+metres,z:a.z/1000});return`Player placed ${metres} metres from the source`;
 }
 report(state=this.game.renderState()){
  const f=this.game as unknown as PreparedGame,a=f.movementRawPosition(this.source.pos),b=f.movementRawPosition(this.target.pos),metrics=nativeJungleConfiguredBasicMetrics(this.unitKey);
  const readiness=this.source.dead?'source dead':f.isStunned(this.source)||this.source.channel>0?'restricted':f.basicCooldownReady(this.source)?'ready':f.jungleCombat.currentRoot(f.jungleLifeId(this.source))?'active attack':'waiting for slot';
  return{unitKey:this.unitKey,sourceId:this.source.id,sourceName:this.source.name,sourceHealth:this.source.hp,sourceMaximumHealth:this.source.maxHp,sourceDead:this.source.dead,sourceAnimation:this.source.animationName,
   sourcePositionRaw:a,sourceElevationRaw:Math.round((this.source.nativeElevation??0)*1000),sourceControls:[...(f.arthurUltimateControls.get(this.source.id)??[])],
   targetId:this.target.id,targetHealth:this.target.hp,targetMaximumHealth:this.target.maxHp,targetDead:this.target.dead,targetPositionRaw:b,distanceRaw:Math.hypot(b.x-a.x,b.z-a.z),initialSkillId:metrics.skillId,attackRangeRaw:metrics.attackRangeRaw,
   attackPending:this.attackPending,repeat:this.repeat,aiEnabled:this.aiEnabled,readiness,...state.jungleAttacks,
   ...(this.ultimateTarget?{ultimate:{attempts:this.ultimateAttempts,accepted:this.ultimateAccepted,lastAccepted:this.lastUltimateAccepted,targetId:this.ultimateTarget.id,targetHealth:this.ultimateTarget.hp,targetPositionRaw:f.movementRawPosition(this.ultimateTarget.pos),cooldownMs:Math.round(this.target.cooldowns[2]*1000),...state.arthurUltimate}}:{})};
 }
}
