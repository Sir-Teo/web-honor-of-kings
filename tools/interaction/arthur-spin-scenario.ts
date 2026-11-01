import {Game} from '../../src/game';
import {sourceToSimulation} from '../../src/native-layout';
import {NATIVE_WAVE_UNITS} from '../../src/native-wave-profile';
import {nativeMinionStats} from '../../src/native-minion-stats';
type ViewUnit=ReturnType<Game['sceneState']>['units'][number];
type Unit={-readonly[K in keyof ViewUnit]:ViewUnit[K]};
type PreparedGame={player:Unit;units:Unit[];createUnit(kind:'hero'|'minion',team:'red',pos:{x:number;y:number},options:Partial<Unit>):Unit;
  updatePlayer:()=>void;updateBot:()=>void;advanceHeroRegeneration:()=>void;advanceManaRegeneration:()=>void;deliverArthurPassive:()=>void;advanceArthurPassiveActions:()=>void;
  waveScheduler:{update:()=>never[];nextBatchSeconds:number};jungleCamps:{advanceTo:()=>never[]}};
export type SpinCommand='cast-spin'|'move-spin-caster';
/** Real cast and all downstream Game Actions, without AI, waves or regeneration. */
export class ArthurSpinScenario{
  readonly game=new Game('arthur');
  readonly ringRadius={x:Math.abs(sourceToSimulation({x:3.5,z:0}).x-sourceToSimulation({x:0,z:0}).x),
    y:Math.abs(sourceToSimulation({x:0,z:3.5}).y-sourceToSimulation({x:0,z:0}).y)};
  private readonly player:Unit;
  private readonly target:Unit;
  private moved=false;
  constructor(readonly rank:number,readonly targetKind:'hero'|'minion'='hero'){
    if(!Number.isInteger(rank)||rank<1||rank>6)throw new RangeError('Configured S2 rank1..6 required');
    const f=this.game as unknown as PreparedGame;this.player=f.player;f.units=[this.player];
    this.player.pos=sourceToSimulation({x:-20,z:-20});this.player.skillRanks[1]=rank;this.player.attack=100;
    if(targetKind==='hero')this.target=f.createUnit('hero','red',sourceToSimulation({x:-19.5,z:-20}),{heroId:'angela',hp:10000,maxHp:10000,armor:0});
    else{
      const minionKey='166000:1',native=NATIVE_WAVE_UNITS[minionKey],stats=nativeMinionStats(minionKey,0);
      this.target=f.createUnit('minion','red',sourceToSimulation({x:-19.5,z:-20}),{nativeUnitKey:minionKey,nativeTemplate:native.templateId,nativeConfigId:native.cfgId,
        hp:stats.maxHp,maxHp:stats.maxHp,armor:stats.armor,magicArmor:stats.magicArmor,speed:stats.speedRaw});
    }
    f.updatePlayer=f.updateBot=f.advanceHeroRegeneration=f.advanceManaRegeneration=f.deliverArthurPassive=f.advanceArthurPassiveActions=()=>{};
    f.waveScheduler={update:()=>[],nextBatchSeconds:Infinity};f.jungleCamps.advanceTo=()=>[];
  }
  prepareInput(){this.game.setInput({move:{x:0,y:0},aim:{x:1,y:0},pointerWorld:{...this.target.pos},attack:false});}
  command(command:SpinCommand){
    if(command==='cast-spin')return this.game.castSkill(1)?'Whirling Strike accepted':'S2 not ready';
    this.moved=!this.moved;this.player.pos=sourceToSimulation({x:this.moved?-26:-20,z:-20});return this.moved?'Caster moved outside target range':'Caster returned';
  }
  report(state=this.game.renderState()){
    return{rank:this.rank,moved:this.moved,targetKind:this.targetKind,targetHealth:this.target.hp,targetMaximumHealth:this.target.maxHp,targetAnimation:this.target.animationName,
      targetControl:state.arthurSpin.controls.find(c=>c.targetId===this.target.id),animation:this.player.animationName,
      effects:state.areas.flatMap(a=>a.nativeSpin?[{actionMs:a.nativeSpin.effect.requestedActionMs,acceptedHits:a.nativeSpin.history.get(this.target.id)?.acceptedCount??0}]:[]),...state.arthurSpin};
  }
}
