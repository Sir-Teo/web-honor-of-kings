import {nativeBrowserOrdinaryJungleSpawnPlan,type NativeBrowserJungleCamp,type NativeBrowserJungleCampMember} from './native-browser-jungle-camps';

export type BrowserJungleSpawnPlan=ReturnType<typeof nativeBrowserOrdinaryJungleSpawnPlan>[number];
export interface BrowserJungleSpawn {id:string;cycle:number;plan:BrowserJungleSpawnPlan;birthClockMs:number;availableClockMs:number}
type CampState={camp:NativeBrowserJungleCamp;plans:BrowserJungleSpawnPlan[];cycle:number;birthDueMs:number|null;
 pending:BrowserJungleSpawn[];living:Set<string>};

/** Explicit browser availability policy. The actor is installed only after this
 * interval; the native born Action, visual pre-display and Forbid controllers
 * are not simulated by making it invulnerable or hiding it from one query. */
export function browserJungleAvailabilityDelay(member:NativeBrowserJungleCampMember){
 return Math.max(member.displayDelayMs,member.forbidSelectTimeMs,member.passiveSkillIds.includes(50028)?2000:0);
}

/** Selected ordinary camps. Authored countdown values are retained, while
 * Game death→member completion and full-delay availability are browser bridges.
 * Native registration order, callback modifiers and objective phases remain
 * separate integration work. Fresh actor IDs are allocated on every emission. */
export class BrowserJungleCamps {
 private nowMs=0;
 private readonly plans=nativeBrowserOrdinaryJungleSpawnPlan({selectedScene1cdAndOrdinarySubset:true,chosenDifficultyOne:true,
  authoredLinkedMembersAndRoundedChildPoses:true,browserInitializationOrder:true});
 private readonly states:CampState[]=[];
 private readonly owners=new Map<string,CampState>();
 constructor(){
  for(const plan of this.plans){
   let state=this.states.find(s=>s.camp.id===plan.camp.id);
   if(!state){state={camp:plan.camp,plans:[],cycle:0,birthDueMs:plan.camp.startupDelayMs,pending:[],living:new Set()};this.states.push(state);}
   state.plans.push(plan);
  }
 }
 get templateKeys(){return [...new Set(this.plans.map(p=>p.member.configuredKey))];}
 advanceTo(clockMs:number):BrowserJungleSpawn[]{
  if(!Number.isSafeInteger(clockMs)||clockMs<this.nowMs)throw new RangeError('Monotonic integer jungle clock required');
  this.nowMs=clockMs;
  const ready:BrowserJungleSpawn[]=[];
  for(const state of this.states){
   if(state.birthDueMs!==null&&clockMs>=state.birthDueMs){
    state.birthDueMs=null;state.cycle++;
    for(const plan of state.plans){
     const id=`${state.camp.id}/${state.cycle}/${plan.member.id}`;
     const spawn={id,cycle:state.cycle,plan,birthClockMs:clockMs,availableClockMs:clockMs+browserJungleAvailabilityDelay(plan.member)};
     state.pending.push(spawn);state.living.add(id);
    }
   }
   const pending:BrowserJungleSpawn[]=[];
   for(const spawn of state.pending)if(clockMs>=spawn.availableClockMs){ready.push(spawn);this.owners.set(spawn.id,state);}else pending.push(spawn);
   state.pending=pending;
  }
  return ready;
 }
 memberDied(spawnId:string,clockMs:number){
  if(!Number.isSafeInteger(clockMs)||clockMs<this.nowMs)throw new RangeError('Current integer death clock required');
  const state=this.owners.get(spawnId);
  if(!state||!state.living.delete(spawnId))return false;
  this.owners.delete(spawnId);
  if(state.living.size===0&&state.pending.length===0)state.birthDueMs=clockMs+state.camp.spawnIntervalMs;
  return true;
 }
 snapshot(){return{clockMs:this.nowMs,policy:'selected-ordinary-scene-authored-timers-browser-availability' as const,
  nativeBornControllerInstalled:false as const,nativeCombatAiComplete:false as const,nativeRespawnCallbacksComplete:false as const,
  camps:this.states.map(s=>({id:s.camp.id,cycle:s.cycle,members:s.plans.length,living:s.living.size,pending:s.pending.length,
   birthDueMs:s.birthDueMs,pendingAvailability:s.pending.map(p=>({key:p.plan.member.configuredKey,availableClockMs:p.availableClockMs}))}))};}
}
