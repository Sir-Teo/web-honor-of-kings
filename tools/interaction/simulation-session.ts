import {Game} from '../../src/game';
import type {HeroId} from '../../src/heroes';
import {AngelaS2SlowScenario,HouYiS2SlowScenario,type SlowScenarioCommand} from './combat-slow-scenario';
import {FountainScenario,type FountainCommand} from './fountain-scenario';
import {ArthurSpinScenario,type SpinCommand} from './arthur-spin-scenario';
import {ArthurBasicScenario,type BasicCommand} from './arthur-basic-scenario';

export type ScenarioKind='world'|'fountain'|'arthur-s2'|'angela-s2'|'hou-yi-s2'|'arthur-basic';
export type SimulationConfig={scenario:ScenarioKind;hero:HeroId;seed:number;rank:number;spinTarget:'hero'|'minion'};
export type SimulationCommand={frame:number;kind:SlowScenarioCommand|FountainCommand|SpinCommand|BasicCommand};
export type SimulationReplay={version:1;config:SimulationConfig;frames:number;commands:SimulationCommand[];expectedFingerprint?:string};
export const REPLAY_COMPARISON='exact state; scene unit headings allow 4 scaled Number.EPSILON';
const MAX_FRAMES=Math.ceil(3600*1000/66),MAX_COMMANDS=10000;
const allowedCommands:Record<ScenarioKind,readonly SimulationCommand['kind'][]>={
  world:[],fountain:['enter-fountain','leave-fountain','drain-resources'],
  'arthur-s2':['cast-spin','move-spin-caster'],'angela-s2':['cast-s2','remove-pool'],'hou-yi-s2':['cast-s2','remove-pool'],
  'arthur-basic':['attack-once','ally-attack'],
};
function record(value:unknown):Record<string,unknown>{
  if(!value||typeof value!=='object'||Array.isArray(value))throw Error('Replay must contain objects');
  return value as Record<string,unknown>;
}
function integer(value:unknown,min:number,max:number,label:string):number{
  if(typeof value!=='number'||!Number.isSafeInteger(value)||value<min||value>max)throw Error(`${label} must be an integer between ${min} and ${max}`);
  return value;
}
function configFrom(value:unknown):SimulationConfig{
  const c=record(value);
  if(typeof c.scenario!=='string'||!Object.hasOwn(allowedCommands,c.scenario))throw Error('Unknown replay scenario');
  if(c.hero!=='arthur'&&c.hero!=='angela'&&c.hero!=='hou-yi')throw Error('Unknown replay hero');
  if(c.spinTarget!=='hero'&&c.spinTarget!=='minion')throw Error('Unknown spin target');
  const scenario=c.scenario as ScenarioKind;
  return{scenario,hero:scenario.endsWith('-s2')||scenario==='arthur-basic'?'arthur':c.hero,seed:integer(c.seed,0,0xffffffff,'Seed'),
    rank:integer(c.rank,1,6,'Rank'),spinTarget:c.spinTarget};
}
/** Validate the complete recipe before constructing or advancing Game. */
export function validateReplay(value:unknown):SimulationReplay{
  const r=record(value);if(r.version!==1)throw Error('Unsupported replay version');
  const config=configFrom(r.config),frames=integer(r.frames,0,MAX_FRAMES,'Frames');
  if(!Array.isArray(r.commands)||r.commands.length>MAX_COMMANDS)throw Error('Replay needs at most10000 commands');
  let previousFrame=0;
  const commands=r.commands.map(value=>{
    const c=record(value),frame=integer(c.frame,previousFrame,frames,'Command frame');previousFrame=frame;
    if(!allowedCommands[config.scenario].includes(c.kind as SimulationCommand['kind']))throw Error('Command does not belong to this scenario');
    return{frame,kind:c.kind as SimulationCommand['kind']};
  });
  if(r.expectedFingerprint!==undefined&&(typeof r.expectedFingerprint!=='string'||r.expectedFingerprint.length>10_000_000))throw Error('Invalid expected replay state');
  return{version:1,config,frames,commands,expectedFingerprint:r.expectedFingerprint as string|undefined};
}
/** Browser/Node atan2 can differ by a few representable doubles. Preserve
 * exact gameplay values; tolerate only that measured unit-heading difference. */
export function replayFingerprintsMatch(expected:string,actual:string):boolean{
  function equal(a:unknown,b:unknown,path:string):boolean{
    if(a===b)return true;
    if(/^scene\.units\.\d+\.heading$/.test(path)&&typeof a==='number'&&typeof b==='number'&&Number.isFinite(a)&&Number.isFinite(b))
      return Math.abs(a-b)<=4*Number.EPSILON*Math.max(1,Math.abs(a),Math.abs(b));
    if(!a||!b||typeof a!=='object'||typeof b!=='object'||Array.isArray(a)!==Array.isArray(b))return false;
    const keys=Object.keys(a),other=Object.keys(b);if(keys.length!==other.length)return false;
    return keys.every(key=>Object.hasOwn(b,key)&&equal((a as Record<string,unknown>)[key],(b as Record<string,unknown>)[key],path?path+'.'+key:key));
  }
  try{return equal(JSON.parse(expected),JSON.parse(actual),'');}catch{return false;}
}

/** Shared browser/CLI driver. No DOM, graphics, idle loop or async RNG scope. */
export class SimulationSession{
  readonly config:Readonly<SimulationConfig>;
  readonly game:Game;
  readonly prepared:AngelaS2SlowScenario|HouYiS2SlowScenario|null;
  readonly fountain:FountainScenario|null;
  readonly spin:ArthurSpinScenario|null;
  readonly basic:ArthurBasicScenario|null;
  frames=0;
  totalCpuMs=0;
  private randomState:number;
  private commands:SimulationCommand[]=[];
  constructor(config:SimulationConfig){
    this.config=Object.freeze(configFrom(config));this.randomState=this.config.seed;
    const c=this.config;
    this.prepared=c.scenario==='angela-s2'?this.seeded(()=>new AngelaS2SlowScenario(c.rank))
      :c.scenario==='hou-yi-s2'?this.seeded(()=>new HouYiS2SlowScenario(c.rank)):null;
    this.fountain=c.scenario==='fountain'?this.seeded(()=>new FountainScenario(c.hero)):null;
    this.spin=c.scenario==='arthur-s2'?this.seeded(()=>new ArthurSpinScenario(c.rank,c.spinTarget)):null;
    this.basic=c.scenario==='arthur-basic'?this.seeded(()=>new ArthurBasicScenario(c.spinTarget)):null;
    this.game=this.prepared?.game??this.fountain?.game??this.spin?.game??this.basic?.game??this.seeded(()=>new Game(c.hero));
  }
  private seeded<T>(run:()=>T):T{
    const previous=Math.random;
    Math.random=()=>{this.randomState=(Math.imul(this.randomState,1664525)+1013904223)>>>0;return this.randomState/4294967296;};
    try{return run();}finally{Math.random=previous;}
  }
  command(kind:SimulationCommand['kind']){
    if(!allowedCommands[this.config.scenario].includes(kind))throw Error('Command does not belong to this scenario');
    if(this.commands.length>=MAX_COMMANDS)throw Error('Replay command limit reached');
    const message=this.seeded(()=>{
      if(kind==='cast-s2'||kind==='remove-pool')return this.prepared!.command(kind);
      if(kind==='cast-spin'||kind==='move-spin-caster')return this.spin!.command(kind);
      if(kind==='attack-once'||kind==='ally-attack')return this.basic!.command(kind);
      return this.fountain!.command(kind);
    });
    this.commands.push({frame:this.frames,kind});return message;
  }
  advance(count:number){
    integer(count,0,MAX_FRAMES-this.frames,'Additional frames');
    const started=performance.now();
    this.seeded(()=>{for(let i=0;i<count&&!this.game.matchResult;i++,this.frames++){
      if(this.prepared)this.prepared.prepareInput();
      else if(this.fountain)this.fountain.prepareInput();
      else if(this.spin)this.spin.prepareInput();
      else if(this.basic)this.basic.prepareInput();
      else{
        const moves=[{x:1,y:-1},{x:0,y:-1},{x:-1,y:0},{x:0,y:0}];
        this.game.setInput({move:moves[Math.floor(this.frames/90)%4],aim:{x:1,y:-1},pointerWorld:{x:0,y:0},attack:true,targetMode:'all'});
        if(this.frames%45===0)this.game.castSkill(Math.floor(this.frames/45)%3);
      }
      this.game.updateNativeLogic(66);this.game.updateNativeActors(66);
    }});
    this.totalCpuMs+=performance.now()-started;
  }
  fingerprint(){
    const d=this.game.renderState();
    return JSON.stringify({scene:this.game.sceneState(),hud:this.game.snapshot(),frame:d.frame,slow:d.angelaSlow,
      control:d.angelaControl,afterglowSlow:d.afterglowSlow,fountain:d.fountain,spin:d.arthurSpin,basic:d.arthurBasic,charged:d.arthurCharged,basicInputPending:this.basic?.pendingAttack});
  }
  toReplay():SimulationReplay{
    return{version:1,config:{...this.config},frames:this.frames,commands:this.commands.map(c=>({...c})),expectedFingerprint:this.fingerprint()};
  }
  static fromReplay(value:unknown){
    const r=validateReplay(value),session=new SimulationSession(r.config);
    for(const c of r.commands){
      session.advance(c.frame-session.frames);
      if(session.frames!==c.frame)throw Error('Replay command occurs after the match ended');
      session.command(c.kind);
    }
    session.advance(r.frames-session.frames);
    if(session.frames!==r.frames)throw Error('Replay continues after the match ended');
    return{session,matched:r.expectedFingerprint===undefined?null:replayFingerprintsMatch(r.expectedFingerprint,session.fingerprint())};
  }
  report(message='',d=this.game.renderState(),state=this.game.snapshot()){
    return{scenario:this.config.scenario,hero:this.config.hero,seed:this.config.seed,config:{...this.config},comparisonPolicy:REPLAY_COMPARISON,frames:this.frames,simulatedSeconds:state.time,
      simulationCpuMs:this.totalCpuMs,millisecondsPerTick:this.frames?this.totalCpuMs/this.frames:0,
      actors:d.units.length,playerHealth:state.playerHealth,playerLevel:state.playerLevel,result:state.result,
      nativePhases:d.frame,slow:this.prepared?.report(d),fountain:this.fountain?.report(d),spin:this.spin?.report(d),basic:this.basic?.report(d),
      commands:this.commands.map(c=>({...c})),message};
  }
}
