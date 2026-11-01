import {SimulationSession,SIMULATION_FRAME_LIMIT,validateReplay,type SimulationCommand} from './simulation-session';
import {replayFingerprintDifference} from './simulation-comparison';

export interface SimulationRunOptions{
  signal:AbortSignal;
  onProgress?:(frame:number)=>void;
  /** Injectable task yield/clock keep cancellation tests deterministic. */
  yieldControl?:()=>Promise<void>;
  now?:()=>number;
}
/** Each synchronous batch restores its seeded RNG before callbacks or yields.
 * The8ms budget is checked between at most16-frame batches/individual commands;
 * an expensive batch may exceed it. No work is scheduled after completion. */
async function run(session:SimulationSession,target:number,commands:readonly SimulationCommand[],options:SimulationRunOptions,strictReplay:boolean){
  if(!Number.isSafeInteger(target)||target<session.frames||target>SIMULATION_FRAME_LIMIT)
    throw new RangeError(`Target frame must be an integer between ${session.frames} and ${SIMULATION_FRAME_LIMIT}`);
  const now=options.now??(()=>performance.now()),yieldControl=options.yieldControl??(()=>new Promise<void>(resolve=>setTimeout(resolve,0)));
  let nextCommand=0;
  while(!options.signal.aborted){
    const deadline=now()+8;
    do{
      const command=commands[nextCommand];
      if(command?.frame===session.frames){session.command(command.kind);nextCommand++;}
      else if(session.frames===target)return'reached' as const;
      else if(session.game.matchResult){
        if(strictReplay)throw Error(command?'Replay command occurs after the match ended':'Replay continues after the match ended');
        return'ended' as const;
      }else session.advance(Math.min(16,target-session.frames,command?command.frame-session.frames:16));
    }while(!options.signal.aborted&&now()<deadline);
    if(!options.signal.aborted&&session.frames===target&&nextCommand===commands.length)return'reached' as const;
    options.onProgress?.(session.frames);
    if(!options.signal.aborted)await yieldControl();
  }
  return'cancelled' as const;
}
export function runSimulationToFrame(session:SimulationSession,target:number,options:SimulationRunOptions){
  return run(session,target,[],options,false);
}
/** Validate before constructing Game. The caller owns publishing/discarding the
 * new session; cancellation leaves the currently displayed session untouched. */
export async function replaySimulation(value:unknown,options:SimulationRunOptions){
  const recipe=validateReplay(value),session=new SimulationSession(recipe.config);
  const status=await run(session,recipe.frames,recipe.commands,options,true);
  const difference=status==='cancelled'||recipe.expectedFingerprint===undefined?null:
    replayFingerprintDifference(recipe.expectedFingerprint,session.fingerprint());
  return{status,session,matched:status==='cancelled'||recipe.expectedFingerprint===undefined?null:difference===null,difference};
}
