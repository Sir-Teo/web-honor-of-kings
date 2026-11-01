import {Game} from '../../src/game';
import {sourceToSimulation} from '../../src/native-layout';
import {NATIVE_WAVE_UNITS} from '../../src/native-wave-profile';
import {nativeMinionStats} from '../../src/native-minion-stats';
type ViewUnit=ReturnType<Game['sceneState']>['units'][number];
type Unit={-readonly[K in keyof ViewUnit]:ViewUnit[K]};
type PreparedGame={player:Unit;units:Unit[];createUnit(kind:'hero'|'minion',team:'red'|'blue',pos:{x:number;y:number},options:Partial<Unit>):Unit;
  updateBot:()=>void;advanceHeroRegeneration:()=>void;advanceManaRegeneration:()=>void;deliverArthurPassive:()=>void;advanceArthurPassiveActions:()=>void;
  moveSpeed(unit:Unit):number;basicAttack(unit:Unit,target:Unit):void;waveScheduler:{update:()=>never[];nextBatchSeconds:number};jungleCamps:{advanceTo:()=>never[]}};
export type BasicCommand='attack-once'|'ally-attack'|'cast-charge';
/** Real player attack input and paired Game phases; stationary target, no NPC
 * AI, waves or regeneration. Each command supplies one Actor-input pulse. */
export class ArthurBasicScenario{
  readonly game=new Game('arthur');
  private readonly player:Unit;
  private readonly target:Unit;
  private attackPending=false;
  private ally:Unit|null=null;
  constructor(readonly targetKind:'hero'|'minion'='hero'){
    const f=this.game as unknown as PreparedGame;this.player=f.player;f.units=[this.player];
    this.player.pos=sourceToSimulation({x:-20,z:-20});this.player.attack=333;
    const pos=sourceToSimulation({x:-18,z:-20});
    if(targetKind==='hero')this.target=f.createUnit('hero','red',pos,{heroId:'angela',hp:10000,maxHp:10000,armor:0});
    else{
      const key='166000:1',native=NATIVE_WAVE_UNITS[key],stats=nativeMinionStats(key,0);
      this.target=f.createUnit('minion','red',pos,{nativeUnitKey:key,nativeTemplate:native.templateId,nativeConfigId:native.cfgId,
        hp:stats.maxHp,maxHp:stats.maxHp,armor:stats.armor,magicArmor:stats.magicArmor,speed:stats.speedRaw});
    }
    f.updateBot=f.advanceHeroRegeneration=f.advanceManaRegeneration=f.deliverArthurPassive=f.advanceArthurPassiveActions=()=>{};
    f.waveScheduler={update:()=>[],nextBatchSeconds:Infinity};f.jungleCamps.advanceTo=()=>[];
  }
  prepareInput(){
    this.game.setInput({move:{x:0,y:0},aim:{x:1,y:0},pointerWorld:{...this.target.pos},attack:this.attackPending,targetMode:'all'});
    this.attackPending=false;
  }
  command(command:BasicCommand){
    if(command==='cast-charge')return this.game.castSkill(0)?'Valiant Charge accepted':'Valiant Charge not ready';
    if(command==='attack-once'){this.attackPending=true;return'One attack input queued for the next Actor frame';}
    const f=this.game as unknown as PreparedGame;
    this.ally??=f.createUnit('hero','blue',{...this.player.pos},{heroId:'arthur',name:'Ally Arthur',attack:444});
    f.basicAttack(this.ally,this.target);return'Prepared ally basic root requested with444 physical attack';
  }
  get pendingAttack(){return this.attackPending;}
  report(state=this.game.renderState()){
    return{...state.arthurBasic,targetKind:this.targetKind,targetHealth:this.target.hp,targetMaximumHealth:this.target.maxHp,
      selectedBasicSkill:state.combat.selectedBasicSkill,activeRootSkill:this.player.basicAnimation?.skillId??null,
      self:state.arthurSelf,charged:state.arthurCharged,marks:state.arthurMarks,silence:state.arthurSilence,
      targetAnimation:this.target.animationName,targetControl:state.arthurBasic.controls.find(c=>c.targetId===this.target.id),
      targetMovementRaw:(this.game as unknown as PreparedGame).moveSpeed(this.target),animation:this.player.animationName,attackPending:this.attackPending};
  }
}
