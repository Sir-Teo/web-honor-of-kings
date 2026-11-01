import {Game} from '../../src/game';
import type {HeroId} from '../../src/heroes';
import {sourceToSimulation} from '../../src/native-layout';
import {NATIVE_TOWER_PROFILES,NATIVE_BASE_PROFILES} from '../../src/native-structure-profile';
import {nativeStructureSourceCatalog} from '../../src/native-structure-combat';
import {NATIVE_WAVE_UNITS} from '../../src/native-wave-profile';
import {BROWSER_TOWER_PROTECTION_PROFILE,BROWSER_CRYSTAL_PROTECTION_PROFILE} from '../../src/browser-structure-protection';
import {nativeOrganProtectionPayload} from '../../src/native-organ-protection';
import {nativeMinionStats} from '../../src/native-minion-stats';
type ViewUnit=ReturnType<Game['sceneState']>['units'][number];
type Unit={-readonly[K in keyof ViewUnit]:ViewUnit[K]};
type PreparedGame={player:Unit;units:Unit[];logicalElapsedMs:number;
 createUnit(kind:'minion',team:'blue',pos:{x:number;y:number},options:Partial<Unit>):Unit;
 updateBot:()=>void;updateStructure:()=>void;advanceHeroRegeneration:()=>void;advanceManaRegeneration:()=>void;
 deliverArthurPassive:()=>void;advanceArthurPassiveActions:()=>void;
 waveScheduler:{update:()=>never[];nextBatchSeconds:number};jungleCamps:{advanceTo:()=>never[]}};
export type SiegeCommand='siege-attack'|'siege-auto-attack'|'siege-minion-enter'|'siege-minion-leave'|'siege-minion-die';
/** Actual player inputs and source siege scans on one exposed structure.
 * Prepared minion placement/death controls candidate admission; NPC attacks,
 * automatic waves, jungle and ordinary regeneration are disabled. */
export class StructureSiegeScenario{
 readonly game:Game;
 readonly target:Unit;
 readonly region:{center:{x:number;y:number};radiusX:number;radiusY:number};
 private readonly player:Unit;
 private minion:Unit|null=null;
 private attackPending=false;
 private autoAttack=false;
 private readonly point:(meters:number)=>{x:number;y:number};
 constructor(hero:HeroId,kind:'tower'|'base'){
  this.game=new Game(hero);const f=this.game as unknown as PreparedGame;this.player=f.player;
  this.target=f.units.find(u=>u.kind===kind&&u.team==='red'&&(kind==='base'||u.towerOrder===2))!;
  const profile=(kind==='base'?NATIVE_BASE_PROFILES:NATIVE_TOWER_PROFILES).find(p=>p.id===this.target.nativeStructureId)!;
  this.point=meters=>sourceToSimulation({x:profile.position.x+meters,z:profile.position.z});
  f.units=[this.player,this.target];this.player.pos=this.point(1.5);this.player.nativeElevation=this.target.nativeElevation;this.player.attack=100;
  const radius=nativeStructureSourceCatalog[String(profile.cfgId) as keyof typeof nativeStructureSourceCatalog].rawMaxAttackDistance/1000;
  const center={...this.target.pos},alongX=this.point(radius),alongZ=sourceToSimulation({x:profile.position.x,z:profile.position.z+radius});
  this.region={center,radiusX:Math.abs(alongX.x-center.x),radiusY:Math.abs(alongZ.y-center.y)};
  f.updateBot=f.updateStructure=f.advanceHeroRegeneration=f.advanceManaRegeneration=f.deliverArthurPassive=f.advanceArthurPassiveActions=()=>{};
  f.waveScheduler={update:()=>[],nextBatchSeconds:Infinity};f.jungleCamps.advanceTo=()=>[];
 }
 prepareInput(){
  this.game.setInput({move:{x:0,y:0},aim:{x:1,y:0},pointerWorld:{...this.target.pos},attack:this.attackPending||this.autoAttack,targetMode:'structure'});
  this.attackPending=false;
 }
 command(command:SiegeCommand){
  if(this.game.matchResult)return'Match complete; reset the scenario to repeat';
  if(command==='siege-attack'){this.attackPending=true;return'One real attack input queued; step through release and impact';}
  if(command==='siege-auto-attack'){this.autoAttack=!this.autoAttack;return this.autoAttack?'Holding real attack input':'Attack input released; existing Actions continue';}
  if(command==='siege-minion-die'){
   if(!this.minion||this.minion.dead)return'No living prepared minion';
   this.minion.dead=true;this.minion.hp=0;return'Prepared minion death; tracking leaves on a later scan';
  }
  if(command==='siege-minion-leave'){
   if(this.minion&&!this.minion.dead)this.minion.pos=this.point(20);
   return'Prepared minion outside source range; step to scan its departure';
  }
  if(!this.minion||this.minion.dead){
   const f=this.game as unknown as PreparedGame,key='166000:1',native=NATIVE_WAVE_UNITS[key],stats=nativeMinionStats(key,f.logicalElapsedMs);
   this.minion=f.createUnit('minion','blue',this.point(1),{nativeUnitKey:key,nativeConfigId:native.cfgId,nativeTemplate:native.templateId,
    nativeElevation:this.target.nativeElevation,hp:stats.maxHp,maxHp:stats.maxHp,armor:stats.armor,magicArmor:stats.magicArmor,speed:stats.speedRaw});
  }else this.minion.pos=this.point(1);
  return'Prepared lane minion inside source range; step to admit it';
 }
 report(state=this.game.renderState()){
  const p=state.structureProtection,controller=p.structures.find(s=>s.id===this.target.id)??null;
  const logicalTimeMs=(this.game as unknown as PreparedGame).logicalElapsedMs;
  const basicProtection=controller?nativeOrganProtectionPayload({counter6d0:controller.counter,payloadF8:0,logicalTimeMs,block15c:0,reduction18c:0,
   row:(this.target.kind==='base'?BROWSER_CRYSTAL_PROTECTION_PROFILE:BROWSER_TOWER_PROTECTION_PROFILE).row,attackerEligibilityResolved:true},
   {unchangedPreparedRow:true,outOfRangeBlockC4Zero:true,actualCounterAndClockResolved:true}):null;
  return{targetId:this.target.id,targetKind:this.target.kind,targetHealth:this.target.hp,targetMaximumHealth:this.target.maxHp,
   targetDead:this.target.dead,logicalTimeMs,basicProtection,attackPending:this.attackPending,autoAttack:this.autoAttack,
   minion:this.minion?{id:this.minion.id,dead:this.minion.dead,position:{...this.minion.pos}}:null,
   controller,scans:p.scans,latestDamage:p.latestDamage,damageRequests:p.damageRequests};
 }
}
