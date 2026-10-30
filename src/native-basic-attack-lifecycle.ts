/** APK12.1.1.6 ordinary A1B1 lifecycle stages, with caller-owned scheduling and native eligibility. */
export const NATIVE_BASIC_ATTACK_LIFECYCLE_SOURCE={url:'/reference/native-combat/basic-attack-lifecycle.json',sha256:'b27a29ab721e8f861f3cabf0ca877fc5e921caf8db78f30f406285a5de885642'} as const;
export const NATIVE_BASIC_ATTACK_ZERO_ENTRY_SOURCE={url:'/reference/native-combat/basic-attack-zero-entry.json',sha256:'7dd54d9a0c31731a3e6bff86dcb917c37ea6a323660ba003365b185f16325ee1'} as const;
export type NativeOrdinaryRangedBasicId=14200|16900;
export const NATIVE_BASIC_ATTACK_LIFECYCLE_INPUTS={
  14200:{declaredChildMs:5000,moveEndMs:4950,conditionId:3,targetCombine:142000,selfCombines:[],stopTrackOrder:[3,0,2],hitBeforeStops:false},
  16900:{declaredChildMs:5000,moveEndMs:3000,conditionId:3,targetCombine:169000,selfCombines:[169920,169910],stopTrackOrder:[3,0,2],hitBeforeStops:true},
} as const;
function input(id:NativeOrdinaryRangedBasicId){const p=NATIVE_BASIC_ATTACK_LIFECYCLE_INPUTS[id];if(!p)throw new RangeError('Ordinary initial14200/16900 only');return p;}
function time(n:number){if(!Number.isInteger(n)||n<0||n>2147483647)throw new RangeError('Nonnegative signed32 child action clock required');return n;}
/** Actual selected child-clock input, not rootTime−200 or a wall-clock timer.
 * Previous relative time resets0 at ordinary Move enter. When current crosses
 * event end, source leaves before update: no endpoint-clamped final delta. */
export function nativeOrdinaryBasicMovementClock(skillId:NativeOrdinaryRangedBasicId,previousRelativeMs:number,currentChildMs:number,eventAlreadyLeft:boolean){
  const p=input(skillId),previous=time(previousRelativeMs),current=time(currentChildMs);
  if(current<previous)throw new RangeError('Increasing child action clock required');
  if(eventAlreadyLeft)return{kind:'inactive' as const,previousRelativeMs:previous};
  // Fresh start0/current0 is before first event entry, not an active zero step.
  if(current===0)return{kind:'waiting' as const,previousRelativeMs:previous};
  if(current>p.moveEndMs)return{kind:'leave' as const,previousRelativeMs:previous};
  return{kind:'update' as const,deltaActionMs:current-previous,previousRelativeMs:current};
}
export interface NativeOrdinaryBasicHitAdmission {
  reachedFlag:0|1;
  hitTickAlreadyConsumed:boolean;
  /** Original ordinary child context, no property override/custom actor remap. */
  originalChildContext:true;
  /** Context118 candidate is the resolved source destination actor, not moving object2. */
  executionVictimMatchesDestination:true;
  /** All native recipient/context/type/filter/combine admission gates, not merely alive. The original enabled Tick runs once when condition3 becomes true. */
  nativeRecipientAndCombineAdmission:boolean;
}
/** Emits exact source combine requests after source condition3 and one-shot Tick
 * admission. A request is not a committed damage/HP packet. Native combine
 * acceptance/stacking, function execution, modifiers and HP setter remain separate.
 * If recipient admission fails, the one-shot Tick is still consumed, not retried. */
export function nativeOrdinaryBasicHitRequests(skillId:NativeOrdinaryRangedBasicId,a:NativeOrdinaryBasicHitAdmission){
  const p=input(skillId);
  if(a.reachedFlag!==0&&a.reachedFlag!==1)throw new RangeError('Reached flag must be byte0/1');
  if(a.originalChildContext!==true||a.executionVictimMatchesDestination!==true)throw new RangeError('Original source context and victim identity guards required');
  const condition3=a.reachedFlag===1;
  const newlyConsumed=condition3&&!a.hitTickAlreadyConsumed;
  const admitted=newlyConsumed&&a.nativeRecipientAndCombineAdmission;
  return{condition3,hitTickConsumed:a.hitTickAlreadyConsumed||condition3,damageCommitted:false as const,
    requests:admitted?[
      ...p.selfCombines.map(combineId=>({combineId,recipient:'source' as const})),
      {combineId:p.targetCombine,recipient:'execution-victim' as const},
    ]:[]};
}
