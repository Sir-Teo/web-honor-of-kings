import {Game} from '../../src/game';
import {getEquipment} from '../../src/items';
import {statId,type PickId} from '../../src/river-roster';
import {AngelaS2SlowScenario,HouYiS2SlowScenario,type SlowScenarioCommand} from './combat-slow-scenario';
import {FountainScenario,type FountainCommand} from './fountain-scenario';
import {ArthurSpinScenario,type SpinCommand} from './arthur-spin-scenario';
import {ArthurBasicScenario,type BasicCommand} from './arthur-basic-scenario';
import {RecallRecoveryScenario,type RecallRecoveryCommand} from './recall-recovery-scenario';
import {StructureSiegeScenario,type SiegeCommand} from './structure-siege-scenario';
import {MinionBasicScenario,MINION_COMMANDS,type MinionCommand} from './minion-basic-scenario';
import {JungleAttackScenario,JUNGLE_COMMANDS,configuredJungleLabKey,type JungleCommand} from './jungle-attack-scenario';
import {HeroDuelScenario,DUEL_COMMANDS,type DuelCommand,type DuelTargetKind,type DuelEquipmentSelection} from './hero-duel-scenario';
import {configuredMinionAttack} from '../../src/browser-minion-attack';
import {replayFingerprintDifference} from './simulation-comparison';
export {replayFingerprintDifference,replayFingerprintsMatch} from './simulation-comparison';

import type { LaneCall } from '../../src/practice-lanes';

export const laneActions = {
  'push-top': { intent: 'push', lane: 'top' },
  'push-mid': { intent: 'push', lane: 'mid' },
  'push-bottom': { intent: 'push', lane: 'bottom' },
  'defend-top': { intent: 'defend', lane: 'top' },
  'defend-mid': { intent: 'defend', lane: 'mid' },
  'defend-bottom': { intent: 'defend', lane: 'bottom' },
  'release-order': null,
} satisfies Record<string, LaneCall | null>;
export type ScenarioKind='world'|'river'|'fountain'|'arthur-s2'|'angela-s2'|'hou-yi-s2'|'arthur-basic'|'recall-recovery'|'tower-siege'|'crystal-siege'|'minion-basic'|'jungle-attack'|'hero-duel';
export type SimulationConfig={scenario:ScenarioKind;hero:PickId;seed:number;rank:number;spinTarget:'hero'|'minion';minionKey?:string;jungleKey?:string;duelTarget?:DuelTargetKind};
export type SimulationCommand={frame:number;equipment?:DuelEquipmentSelection;kind:keyof typeof laneActions|SlowScenarioCommand|FountainCommand|SpinCommand|BasicCommand|RecallRecoveryCommand|SiegeCommand|MinionCommand|JungleCommand|DuelCommand};
export type SimulationReplay={version:1;config:SimulationConfig;frames:number;commands:SimulationCommand[];expectedFingerprint?:string};
export const REPLAY_COMPARISON='exact state; scene unit headings allow 4 scaled Number.EPSILON';
export const SIMULATION_FRAME_LIMIT=Math.ceil(3600*1000/66);
const MAX_COMMANDS=10000;
const allowedCommands:Record<ScenarioKind,readonly SimulationCommand['kind'][]>={
  river:Object.keys(laneActions) as (keyof typeof laneActions)[],world:Object.keys(laneActions) as (keyof typeof laneActions)[],fountain:['enter-fountain','leave-fountain','drain-resources'],
  'minion-basic':MINION_COMMANDS,
  'jungle-attack':JUNGLE_COMMANDS,
  'hero-duel':DUEL_COMMANDS,
  'arthur-s2':['cast-spin','move-spin-caster'],'angela-s2':['cast-s1','cast-s2','buffer-s1','buffer-s2','buffer-r','buffer-basic','hold-caster-move','release-caster-move','remove-pool'],'hou-yi-s2':['cast-s2','remove-pool'],
  'arthur-basic':['attack-once','ally-attack','cast-charge'],
  'tower-siege':['siege-attack','siege-auto-attack','siege-minion-enter','siege-minion-leave','siege-minion-die'],
  'crystal-siege':['siege-attack','siege-auto-attack','siege-minion-enter','siege-minion-leave','siege-minion-die'],
  'recall-recovery':['recall','recover','recall-move','recall-hero-hit','recall-monster-hit','recall-ally-hit'],
};
function record(value:unknown):Record<string,unknown>{
  if(!value||typeof value!=='object'||Array.isArray(value))throw Error('Replay must contain objects');
  return value as Record<string,unknown>;
}
function integer(value:unknown,min:number,max:number,label:string):number{
  if(typeof value!=='number'||!Number.isSafeInteger(value)||value<min||value>max)throw Error(`${label} must be an integer between ${min} and ${max}`);
  return value;
}
function equipmentSelection(kind:SimulationCommand['kind'],value:unknown):DuelEquipmentSelection|undefined{
  if(kind!=='duel-buy-equipment'&&kind!=='duel-sell-equipment'){
    if(value!==undefined)throw Error('Equipment selection only belongs to catalog purchase/sale commands');
    return;
  }
  if(value===undefined)throw Error('Catalog purchase/sale requires an equipment selection');
  const selected=record(value);
  if(typeof selected.itemId!=='string'||!getEquipment(selected.itemId))throw Error('Unknown catalog equipment');
  if(selected.owner!=='player'&&selected.owner!=='opponent')throw Error('Unknown equipment owner');
  return{itemId:selected.itemId,owner:selected.owner};
}
function copyCommand(command:SimulationCommand):SimulationCommand{
  return{...command,...(command.equipment?{equipment:{...command.equipment}}:{})};
}
function configFrom(value:unknown):SimulationConfig{
  const c=record(value);
  if(typeof c.scenario!=='string'||!Object.hasOwn(allowedCommands,c.scenario))throw Error('Unknown replay scenario');
  if(c.hero!=='arthur'&&c.hero!=='angela'&&c.hero!=='hou-yi'&&!(c.hero==='oriel'&&c.scenario==='river'))throw Error('Unknown replay hero');
  if(c.spinTarget!=='hero'&&c.spinTarget!=='minion')throw Error('Unknown spin target');
  const scenario=c.scenario as ScenarioKind;
  const minionKey=scenario==='minion-basic'?(c.minionKey??'166000:1'):undefined;
  if(minionKey!==undefined&&(typeof minionKey!=='string'||configuredMinionAttack(minionKey)===undefined))throw Error('Unknown lane-minion key');
  const jungleKey=scenario==='jungle-attack'?(c.jungleKey??'266008:1'):undefined;
  if(jungleKey!==undefined&&!configuredJungleLabKey(jungleKey))throw Error('Unknown configured jungle lab key');
  const duelTarget=scenario==='hero-duel'?(c.duelTarget===undefined?'hero':c.duelTarget):undefined;
  if(duelTarget!==undefined&&!['hero','minion','jungle','tower'].includes(duelTarget as string))throw Error('Unknown duel target');
  return{scenario,hero:scenario.endsWith('-s2')||scenario==='arthur-basic'?'arthur':c.hero,seed:integer(c.seed,0,0xffffffff,'Seed'),
    rank:integer(c.rank,1,6,'Rank'),spinTarget:c.spinTarget,...(minionKey===undefined?{}:{minionKey:minionKey as string}),...(jungleKey===undefined?{}:{jungleKey:jungleKey as string}),
    ...(duelTarget===undefined||duelTarget==='hero'?{}:{duelTarget:duelTarget as DuelTargetKind})};
}
/** Validate the complete recipe before constructing or advancing Game. */
export function validateReplay(value:unknown):SimulationReplay{
  const r=record(value);if(r.version!==1)throw Error('Unsupported replay version');
  const config=configFrom(r.config),frames=integer(r.frames,0,SIMULATION_FRAME_LIMIT,'Frames');
  if(!Array.isArray(r.commands)||r.commands.length>MAX_COMMANDS)throw Error('Replay needs at most10000 commands');
  let previousFrame=0;
  const commands=r.commands.map(value=>{
    const c=record(value),frame=integer(c.frame,previousFrame,frames,'Command frame');previousFrame=frame;
    if(!allowedCommands[config.scenario].includes(c.kind as SimulationCommand['kind']))throw Error('Command does not belong to this scenario');
    const kind=c.kind as SimulationCommand['kind'],equipment=equipmentSelection(kind,c.equipment);
    return{frame,kind,...(equipment?{equipment}:{})};
  });
  if(r.expectedFingerprint!==undefined&&(typeof r.expectedFingerprint!=='string'||r.expectedFingerprint.length>10_000_000))throw Error('Invalid expected replay state');
  return{version:1,config,frames,commands,expectedFingerprint:r.expectedFingerprint as string|undefined};
}
/** Shared browser/CLI driver. No DOM, graphics, idle loop or async RNG scope. */
export class SimulationSession{
  readonly config:Readonly<SimulationConfig>;
  readonly game:Game;
  readonly prepared:AngelaS2SlowScenario|HouYiS2SlowScenario|null;
  readonly fountain:FountainScenario|null;
  readonly spin:ArthurSpinScenario|null;
  readonly basic:ArthurBasicScenario|null;
  readonly spells:RecallRecoveryScenario|null;
  readonly siege:StructureSiegeScenario|null;
  readonly minions:MinionBasicScenario|null;
  readonly jungle:JungleAttackScenario|null;
  readonly duel:HeroDuelScenario|null;
  frames=0;
  totalCpuMs=0;
  private randomState:number;
  private commands:SimulationCommand[]=[];
  constructor(config:SimulationConfig){
    this.config=Object.freeze(configFrom(config));this.randomState=this.config.seed;
    const c=this.config;
    this.prepared=c.scenario==='angela-s2'?this.seeded(()=>new AngelaS2SlowScenario(c.rank))
      :c.scenario==='hou-yi-s2'?this.seeded(()=>new HouYiS2SlowScenario(c.rank)):null;
    this.fountain=c.scenario==='fountain'?this.seeded(()=>new FountainScenario(statId(c.hero))):null;
    this.spin=c.scenario==='arthur-s2'?this.seeded(()=>new ArthurSpinScenario(c.rank,c.spinTarget)):null;
    this.basic=c.scenario==='arthur-basic'?this.seeded(()=>new ArthurBasicScenario(c.spinTarget)):null;
    this.spells=c.scenario==='recall-recovery'?this.seeded(()=>new RecallRecoveryScenario(statId(c.hero))):null;
    this.siege=c.scenario==='tower-siege'||c.scenario==='crystal-siege'?this.seeded(()=>new StructureSiegeScenario(statId(c.hero),c.scenario==='tower-siege'?'tower':'base')):null;
    this.minions=c.scenario==='minion-basic'?this.seeded(()=>new MinionBasicScenario(statId(c.hero),c.minionKey!)):null;
    this.jungle=c.scenario==='jungle-attack'?this.seeded(()=>new JungleAttackScenario(statId(c.hero),c.jungleKey!)):null;
    this.duel=c.scenario==='hero-duel'?this.seeded(()=>new HeroDuelScenario(statId(c.hero),c.rank,c.duelTarget)):null;
    this.game=this.prepared?.game??this.fountain?.game??this.spin?.game??this.basic?.game??this.spells?.game??this.siege?.game??this.minions?.game??this.jungle?.game??this.duel?.game??this.seeded(()=>new Game(c.hero,c.scenario==='river'?'river':'practice'));
  }
  private seeded<T>(run:()=>T):T{
    const previous=Math.random;
    Math.random=()=>{this.randomState=(Math.imul(this.randomState,1664525)+1013904223)>>>0;return this.randomState/4294967296;};
    try{return run();}finally{Math.random=previous;}
  }
  command(kind:SimulationCommand['kind'],selection?:DuelEquipmentSelection){
    if(!allowedCommands[this.config.scenario].includes(kind))throw Error('Command does not belong to this scenario');
    if(this.commands.length>=MAX_COMMANDS)throw Error('Replay command limit reached');
    const equipment=equipmentSelection(kind,selection);
    const message=this.seeded(()=>{
      if((this.config.scenario==='world'||this.config.scenario==='river')){
        const call=laneActions[kind as keyof typeof laneActions];
        if(!this.game.issueLaneCall(call))throw Error('Lane order unavailable');
        return call ? `Two allies assigned to ${call.intent} ${call.lane}` : 'Order released';
      }
      if(this.minions)return this.minions.command(kind as MinionCommand); // Scoped by allowedCommands above.
      if(this.jungle)return this.jungle.command(kind as JungleCommand);
      if(this.duel)return this.duel.command(kind as DuelCommand,equipment);
      if(kind==='siege-attack'||kind==='siege-auto-attack'||kind==='siege-minion-enter'||kind==='siege-minion-leave'||kind==='siege-minion-die')return this.siege!.command(kind);
      if(kind==='cast-s1'||kind==='cast-s2'||kind==='buffer-s1'||kind==='buffer-s2'||kind==='buffer-r'||kind==='buffer-basic'||kind==='hold-caster-move'||kind==='release-caster-move'||kind==='remove-pool')return this.prepared!.command(kind);
      if(kind==='cast-spin'||kind==='move-spin-caster')return this.spin!.command(kind);
      if(kind==='attack-once'||kind==='ally-attack'||kind==='cast-charge')return this.basic!.command(kind);
      if(kind==='recall'||kind==='recover'||kind==='recall-move'||kind==='recall-hero-hit'||kind==='recall-monster-hit'||kind==='recall-ally-hit')return this.spells!.command(kind);
      return this.fountain!.command(kind as FountainCommand); // Remaining family is scoped by allowedCommands.
    });
    this.commands.push({frame:this.frames,kind,...(equipment?{equipment}:{})});return message;
  }
  advance(count:number){
    integer(count,0,SIMULATION_FRAME_LIMIT-this.frames,'Additional frames');
    const started=performance.now();
    this.seeded(()=>{for(let i=0;i<count&&!this.game.matchResult;i++,this.frames++){
      if(this.prepared)this.prepared.prepareInput();
      else if(this.fountain)this.fountain.prepareInput();
      else if(this.spin)this.spin.prepareInput();
      else if(this.basic)this.basic.prepareInput();
      else if(this.spells)this.spells.prepareInput();
      else if(this.siege)this.siege.prepareInput();
      else if(this.minions)this.minions.prepareInput();
      else if(this.jungle)this.jungle.prepareInput();
      else if(this.duel)this.duel.prepareInput();
      else{
        const moves=[{x:1,y:-1},{x:0,y:-1},{x:-1,y:0},{x:0,y:0}];
        this.game.setInput({move:moves[Math.floor(this.frames/90)%4],aim:{x:1,y:-1},pointerWorld:{x:0,y:0},attack:true,targetMode:'all'});
        if(this.frames%45===0)this.game.castSkill(Math.floor(this.frames/45)%3);
      }
      if(this.duel)this.duel.advanceLogic(66);else this.game.updateNativeLogic(66);
      this.game.updateNativeActors(66);
    }});
    this.totalCpuMs+=performance.now()-started;
  }
  fingerprint(){
    const d=this.game.renderState();
    const {interruptedRoots,deferredStopRequests,playerDelayAbort,...charged}=d.arthurCharged;
    const ultimate=<T extends typeof d.arthurUltimate>(value:T)=>{
      const {reactionStops,rootDeferredStops,earlyCooldownRequests,unsupportedStopMotion,...rest}=value;
      return{...rest,...(reactionStops?{reactionStops}:{}),...(rootDeferredStops?{rootDeferredStops}:{}),
        ...(earlyCooldownRequests?{earlyCooldownRequests}:{}),...(unsupportedStopMotion?{unsupportedStopMotion}:{})};
    };
    const minions=this.minions?.report(d),jungle=this.jungle?.report(d);
    return JSON.stringify({scene:this.game.sceneState(),order:(this.config.scenario==='world'||this.config.scenario==='river')?this.game.laneStatus().order??undefined:undefined,hud:this.game.snapshot(),frame:d.frame,slow:d.angelaSlow,
      control:d.angelaControl,afterglowSlow:d.afterglowSlow,fountain:d.fountain,spin:d.arthurSpin,basic:d.arthurBasic,
      // Retain older fingerprints when this new gameplay state is absent.
      // Actual interruption/pending data stays part of replay verification.
      charged:{...charged,...(interruptedRoots?{interruptedRoots}:{}),...(deferredStopRequests?{deferredStopRequests}:{}),...(playerDelayAbort.length?{playerDelayAbort}:{})},basicInputPending:this.basic?.pendingAttack,
      angelaInput:d.angelaInput??undefined,
      casterMove:this.prepared?.movementInput,
      angelaS1Root:d.angelaS1Root.accepted?d.angelaS1Root:undefined,
      angelaS2Root:d.angelaS2Root.accepted?d.angelaS2Root:undefined,
      basicCharge:this.basic&&d.arthurSelf?{self:d.arthurSelf,marks:d.arthurMarks,silence:d.arthurSilence}:undefined,
      spells:this.spells?.report(d),siege:this.siege?.report(d),
      minions:minions?.heroUltimate?{...minions,heroUltimate:ultimate(minions.heroUltimate)}:minions,
      jungle:jungle?.ultimate?{...jungle,ultimate:ultimate(jungle.ultimate)}:jungle,duel:this.duel?.report(d),minionAttacks:d.minionAttacks.accepted?d.minionAttacks:undefined});
  }
  get commandCount(){return this.commands.length;}
  inputReplay():SimulationReplay{
    return{version:1,config:{...this.config},frames:this.frames,commands:this.commands.map(copyCommand)};
  }
  toReplay():SimulationReplay{
    return{...this.inputReplay(),expectedFingerprint:this.fingerprint()};
  }
  static fromReplay(value:unknown){
    const r=validateReplay(value),session=new SimulationSession(r.config);
    for(const c of r.commands){
      session.advance(c.frame-session.frames);
      if(session.frames!==c.frame)throw Error('Replay command occurs after the match ended');
      session.command(c.kind,c.equipment);
    }
    session.advance(r.frames-session.frames);
    if(session.frames!==r.frames)throw Error('Replay continues after the match ended');
    const difference=r.expectedFingerprint===undefined?null:replayFingerprintDifference(r.expectedFingerprint,session.fingerprint());
    return{session,matched:r.expectedFingerprint===undefined?null:difference===null,difference};
  }
  report(message='',d=this.game.renderState(),state=this.game.snapshot()){
    return{scenario:this.config.scenario,hero:this.config.hero,seed:this.config.seed,config:{...this.config},comparisonPolicy:REPLAY_COMPARISON,frames:this.frames,simulatedSeconds:state.time,
      simulationCpuMs:this.totalCpuMs,millisecondsPerTick:this.frames?this.totalCpuMs/this.frames:0,
      river:this.game.watch?.snapshot(),tactics:(this.config.scenario==='world'||this.config.scenario==='river')?this.game.laneStatus():undefined,
      actors:d.units.length,playerHealth:state.playerHealth,playerLevel:state.playerLevel,result:state.result,
      nativePhases:d.frame,minionAttacks:d.minionAttacks,slow:this.prepared?.report(d),fountain:this.fountain?.report(d),spin:this.spin?.report(d),basic:this.basic?.report(d),
      angelaInput:d.angelaInput??undefined,
      casterMove:this.prepared?.movementInput,
      angelaS1Root:d.angelaS1Root.accepted?d.angelaS1Root:undefined,
      angelaS2Root:d.angelaS2Root.accepted?d.angelaS2Root:undefined,
      spells:this.spells?.report(d,state),siege:this.siege?.report(d),minions:this.minions?.report(d),jungle:this.jungle?.report(d),duel:this.duel?.report(d),
      commands:this.commands.map(copyCommand),message};
  }
}
