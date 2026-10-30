/** Prepared OrganController counter lifecycle only; does not select targets, accept a cast or commit HP. */
export { NATIVE_STRUCTURE_COUNTER_SOURCE } from './native-structure-counter-profile';
export interface NativeStructureCounterState { count654: number; last720: number; timeout724: number }
export interface NativeStructureCounterAdmission {
  originalOrganControllerAndUseParam: true;
  noReentrantCounterOrContextMutation: true;
  preparedNativeClockAndContextFlags: true;
}
const s32 = (v: number) => { if (!Number.isInteger(v) || v < -2147483648 || v > 2147483647) throw new RangeError('Expected signed32 counter'); return v; };
const u32 = (v: number) => { if (!Number.isInteger(v) || v < 0 || v > 4294967295) throw new RangeError('Expected unsigned32 clock'); return v; };
function admit(g: NativeStructureCounterAdmission) {
  if (g.originalOrganControllerAndUseParam !== true || g.noReentrantCounterOrContextMutation !== true || g.preparedNativeClockAndContextFlags !== true) throw new RangeError('Unadmitted OrganController state');
}
function checked(s: NativeStructureCounterState): NativeStructureCounterState { return { count654:s32(s.count654), last720:u32(s.last720), timeout724:u32(s.timeout724) }; }
export interface NativeStructureHeroAttempt {
  readonly before: Readonly<NativeStructureCounterState>;
  readonly proposedCount: number;
  readonly useParamD0: number;
  readonly stateAtBase: Readonly<NativeStructureCounterState>;
}
/** Only valid current type0 target. Other special-target eligibility and invalid targets are separate. */
export function nativeStructurePrepareHeroAttempt(state: NativeStructureCounterState, input: {clockBefore:number; contextD4:boolean; forceCountOne:boolean; validCurrentType0Target:true}, g: NativeStructureCounterAdmission): NativeStructureHeroAttempt {
  admit(g);const before=checked(state), now=u32(input.clockBefore);
  if (input.validCurrentType0Target!==true || typeof input.contextD4!=='boolean' || typeof input.forceCountOne!=='boolean') throw new RangeError('Unadmitted current hero/context');
  const elapsed=(now-before.last720)>>>0;
  let proposedCount=!input.contextD4 && elapsed>before.timeout724 ? 1 : (before.count654+1)|0;
  if(input.forceCountOne) proposedCount=1;
  return Object.freeze({before:Object.freeze(before),proposedCount,useParamD0:proposedCount,stateAtBase:Object.freeze({...before,count654:proposedCount})});
}
/** Base false restores654 only; attempted UseParam d0 is deliberately not rolled back. */
export function nativeStructureCompleteHeroAttempt(plan: NativeStructureHeroAttempt, baseAccepted:boolean, clockAfterBase:number, g: NativeStructureCounterAdmission) {
  admit(g);const before=checked(plan.before);s32(plan.proposedCount);
  if(typeof baseAccepted!=='boolean' || plan.useParamD0!==plan.proposedCount || plan.stateAtBase.count654!==plan.proposedCount || plan.stateAtBase.last720!==before.last720 || plan.stateAtBase.timeout724!==before.timeout724) throw new RangeError('Invalid prepared attempt');
  const now=u32(clockAfterBase);
  return {state:baseAccepted ? {...before,count654:plan.proposedCount,last720:now} : before,useParamD0:plan.useParamD0,accepted:baseAccepted,countChangedNotification:baseAccepted && plan.proposedCount!==before.count654};
}
/** Called by actual target-change callback before target60 installation. null means invalid/null new handle. */
export function nativeStructureTargetChangeD4False(state: NativeStructureCounterState, newValidActorType:number|null, g:NativeStructureCounterAdmission & {contextD4False:true; originalTargetChangeCallback:true}) {
  admit(g);const before=checked(state);
  if(g.contextD4False!==true || g.originalTargetChangeCallback!==true || (newValidActorType!==null && (!Number.isInteger(newValidActorType)||newValidActorType<0||newValidActorType>2147483647))) throw new RangeError('Unadmitted ordinary target change');
  const reset=newValidActorType!==null && newValidActorType!==0;
  return {state:reset ? {...before,count654:0,last720:0} : before,clearRememberedTarget658:reset,rememberOldTargetIfNewInvalid:newValidActorType===null,countChangedNotification:reset && before.count654!==0};
}
/** Regular-update scalar kernel after source selects valid current target, else valid remembered658. */
export function nativeStructureCounterUpdatePrepared(state:NativeStructureCounterState, input:{validSelectedCurrentOrRememberedTarget:boolean; dxRaw:number; dzRaw:number; effectiveReachRaw:number; validControllerState1With3d5False:boolean; targetVisibleToOwner:boolean}, g:NativeStructureCounterAdmission & {ordinaryCommonCellPrimaryPositions:true; originalUpdateSelection:true}) {
  admit(g);const before=checked(state);
  if(g.ordinaryCommonCellPrimaryPositions!==true || g.originalUpdateSelection!==true || typeof input.validSelectedCurrentOrRememberedTarget!=='boolean' || typeof input.validControllerState1With3d5False!=='boolean' || typeof input.targetVisibleToOwner!=='boolean') throw new RangeError('Unadmitted counter update inputs');
  const dx=BigInt(s32(input.dxRaw)),dz=BigInt(s32(input.dzRaw)),reach=BigInt(s32(input.effectiveReachRaw));
  const distanceSquared=BigInt.asIntN(64,dx*dx+dz*dz),rangeSquared=reach*reach;
  const reset=input.validSelectedCurrentOrRememberedTarget && (distanceSquared>rangeSquared || input.validControllerState1With3d5False || !input.targetVisibleToOwner);
  return {state:reset ? {...before,count654:0} : before,clearRememberedTarget658:reset,countChangedNotification:false as const};
}
