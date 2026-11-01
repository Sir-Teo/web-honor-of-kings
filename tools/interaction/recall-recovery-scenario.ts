import {Game} from '../../src/game';
import type {HeroId} from '../../src/heroes';
import {sourceToSimulation} from '../../src/native-layout';

type ViewUnit=ReturnType<Game['sceneState']>['units'][number];
type Unit={-readonly[K in keyof ViewUnit]:ViewUnit[K]};
type PreparedGame={player:Unit;units:Unit[];
  createUnit(kind:'hero'|'monster',team:'red'|'blue'|'neutral',pos:{x:number;y:number},options?:Partial<Unit>):Unit;
  applyDamageAmount(source:Unit,target:Unit,amount:number):void;
  updateBot:()=>void;advanceHeroRegeneration:()=>void;advanceManaRegeneration:()=>void;
  deliverArthurPassive:()=>void;advanceArthurPassiveActions:()=>void;
  waveScheduler:{update:()=>never[];nextBatchSeconds:number};jungleCamps:{advanceTo:()=>never[]}};
export type RecallRecoveryCommand='recall'|'recover'|'recall-move'|'recall-hero-hit'|'recall-monster-hit'|'recall-ally-hit';

/** Public spell casts and one-frame player movement, with prepared ordinary
 * damage receivers. NPC AI, waves and ordinary regeneration are disabled;
 * source Recall/Recovery phases and fountain recovery remain active. */
export class RecallRecoveryScenario{
  readonly game:Game;
  private readonly player:Unit;
  private readonly sources:Record<'recall-hero-hit'|'recall-monster-hit'|'recall-ally-hit',Unit>;
  private movePending=false;
  constructor(hero:HeroId){
    this.game=new Game(hero);
    const f=this.game as unknown as PreparedGame;this.player=f.player;f.units=[this.player];
    this.player.pos=sourceToSimulation({x:-20,z:-20});this.player.hp=1000;this.player.mana=0;
    this.sources={
      'recall-hero-hit':f.createUnit('hero','red',sourceToSimulation({x:-17,z:-20}),{heroId:'hou-yi'}),
      'recall-monster-hit':f.createUnit('monster','neutral',sourceToSimulation({x:-18,z:-22})),
      'recall-ally-hit':f.createUnit('hero','blue',sourceToSimulation({x:-23,z:-20}),{heroId:'arthur'}),
    };
    f.updateBot=f.advanceHeroRegeneration=f.advanceManaRegeneration=f.deliverArthurPassive=f.advanceArthurPassiveActions=()=>{};
    f.waveScheduler={update:()=>[],nextBatchSeconds:Infinity};f.jungleCamps.advanceTo=()=>[];
  }
  prepareInput(){
    this.game.setInput({move:{x:this.movePending?1:0,y:0},aim:{x:1,y:0},pointerWorld:{...this.player.pos},attack:false});
    this.movePending=false;
  }
  command(command:RecallRecoveryCommand){
    if(command==='recall'){
      const active=this.game.snapshot().recall>0;
      return this.game.recall()?(active?'Recall cancelled':'Recall started'):'Recall unavailable';
    }
    if(command==='recover')return this.game.recover()?'Recovery accepted':'Recovery not ready';
    if(command==='recall-move'){this.movePending=true;return'One movement input queued for the next Actor frame';}
    const source=this.sources[command];this.player.shield=100;
    (this.game as unknown as PreparedGame).applyDamageAmount(source,this.player,100);
    return`Prepared 100 damage from ${source.team==='blue'?'ally':source.kind}; 100 shield supplied`;
  }
  report(state=this.game.renderState(),hud=this.game.snapshot()){
    const p=this.player;
    return{recall:state.recallChannel,recovery:state.recovery,health:p.hp,maximumHealth:p.maxHp,mana:p.mana,maximumMana:p.maxMana,
      shield:p.shield,position:{...p.pos},spawn:{...p.spawn},movePending:this.movePending,
      hudRemaining: hud.recall,hudDuration:hud.recallDuration,recoveryCooldown:hud.recoveryCooldown};
  }
}
