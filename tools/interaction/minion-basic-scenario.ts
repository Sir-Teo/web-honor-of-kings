import {Game} from '../../src/game';
import type {HeroId} from '../../src/heroes';
import {sourceToSimulation} from '../../src/native-layout';
import {NATIVE_WAVE_UNITS} from '../../src/native-wave-profile';
import {nativeMinionStats} from '../../src/native-minion-stats';
import {configuredMinionAttack,type BrowserMinionReplacement} from '../../src/browser-minion-attack';
type ViewUnit=ReturnType<Game['sceneState']>['units'][number];
type Unit={-readonly[K in keyof ViewUnit]:ViewUnit[K]};
type PreparedGame={player:Unit;units:Unit[];
 createUnit(kind:'minion',team:'red',pos:{x:number;y:number},options:Partial<Unit>):Unit;
 basicAttack(source:Unit,target:Unit):void;basicCooldownReady(source:Unit):boolean;basicSearchContains(source:Unit,target:Unit):boolean;
 basicSearchRangeRaw(source:Unit):number;killUnit(source:Unit,target:Unit):void;
 movementRawPosition(position:{x:number;y:number}):{x:number;z:number};
 minionReplacements:WeakMap<Unit,BrowserMinionReplacement>;
 updateBot:(unit:Unit)=>void;updateStructure:()=>void;advanceHeroRegeneration:()=>void;advanceManaRegeneration:()=>void;
 deliverArthurPassive:()=>void;advanceArthurPassiveActions:()=>void;
 waveScheduler:{update:()=>never[];nextBatchSeconds:number};jungleCamps:{advanceTo:()=>never[]}};
export type MinionCommand='minion-attack'|'minion-auto-attack'|'minion-target-near'|'minion-target-far'|'minion-source-die'|'minion-target-die';
/** Prepared stationary source/receiver. Actor requests use Game's search,
 * root gate and basic path; this input adapter does not model native AI. */
export class MinionBasicScenario{
 readonly game:Game;
 readonly source:Unit;
 readonly target:Unit;
 private attackPending=false;
 private autoAttack=false;
 private point=(meters:number)=>sourceToSimulation({x:-20+meters,z:-20});
 constructor(hero:HeroId,readonly unitKey:string){
  if(configuredMinionAttack(unitKey)===undefined)throw Error('Configured lane-minion key required');
  this.game=new Game(hero);const f=this.game as unknown as PreparedGame;this.target=f.player;f.units=[this.target];
  this.target.pos=this.point(1);this.target.hp=this.target.maxHp=10000;this.target.armor=0;
  const n=NATIVE_WAVE_UNITS[unitKey as keyof typeof NATIVE_WAVE_UNITS],stats=nativeMinionStats(unitKey,0);
  this.source=f.createUnit('minion','red',this.point(0),{nativeUnitKey:unitKey,nativeConfigId:n.cfgId,nativeTemplate:n.templateId,
   hp:stats.maxHp,maxHp:stats.maxHp,attack:stats.attack,armor:stats.armor,magicArmor:stats.magicArmor,speed:stats.speedRaw,
   ranged:n.soldierTypeEnum!=='RES_SOLDIER_TYPE_MELEE',nativeDeathSeconds:n.deathClipSeconds,attackTimer:0});
  f.updateBot=unit=>{
   if(unit!==this.source)return;
   const requested=this.attackPending||this.autoAttack;this.attackPending=false;
   if(requested&&!this.source.dead&&!this.target.dead&&f.basicCooldownReady(unit)&&f.basicSearchContains(unit,this.target))f.basicAttack(unit,this.target);
  };
  f.updateStructure=f.advanceHeroRegeneration=f.advanceManaRegeneration=f.deliverArthurPassive=f.advanceArthurPassiveActions=()=>{};
  f.waveScheduler={update:()=>[],nextBatchSeconds:Infinity};f.jungleCamps.advanceTo=()=>[];
 }
 prepareInput(){this.game.setInput({move:{x:0,y:0},aim:{x:1,y:0},pointerWorld:{...this.source.pos},attack:false,targetMode:'all'});}
 command(command:MinionCommand){
  const f=this.game as unknown as PreparedGame;
  if(command==='minion-source-die'||command==='minion-target-die'){
   this.attackPending=this.autoAttack=false;
   const victim=command==='minion-source-die'?this.source:this.target,attacker=victim===this.source?this.target:this.source;
   if(victim.dead)return'Already dead; reset to repeat';
   f.killUnit(attacker,victim);return'Prepared death through the ordinary Game receiver; released Actions continue';
  }
  if(this.source.dead||this.target.dead)return'Reset to repeat with a living source and target';
  if(command==='minion-attack'){this.attackPending=true;return'One prepared minion attack request queued for the next Actor frame';}
  if(command==='minion-auto-attack'){this.autoAttack=!this.autoAttack;return this.autoAttack?'Repeating prepared attack requests':'Repeated requests released; existing Actions continue';}
  const metres=command==='minion-target-near'?1:12;
  this.target.pos=this.point(metres);return metres===1?'Target placed one metre away':'Target placed twelve metres away';
 }
 report(state=this.game.renderState()){
  const f=this.game as unknown as PreparedGame,replacement=f.minionReplacements.get(this.source);
  const a=f.movementRawPosition(this.source.pos),b=f.movementRawPosition(this.target.pos);
  return{unitKey:this.unitKey,sourceId:this.source.id,sourceHealth:this.source.hp,sourceDead:this.source.dead,sourceAnimation:this.source.animationName,
   targetId:this.target.id,targetHealth:this.target.hp,targetMaximumHealth:this.target.maxHp,targetDead:this.target.dead,targetDistanceRaw:Math.hypot(b.x-a.x,b.z-a.z),
   selectedSkillId:replacement?.skillId??configuredMinionAttack(this.unitKey)!,replacement:replacement?{...replacement}:null,
   searchRangeRaw:f.basicSearchRangeRaw(this.source),attackPending:this.attackPending,autoAttack:this.autoAttack,attacks:state.minionAttacks};
 }
}
