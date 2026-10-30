import type { NativeRawInt3 } from './native-navigation-wall-kernels';
export const NATIVE_ARTHUR_MOVE12_PROTECTION_SOURCE = {
  url: '/reference/native-combat/arthur-move12-protection-state.json',
  sha256: '6f9f37d312db29beec0d17f65e0661b1d90c0a20a49bd7108cf9576ba52f1d42',
} as const;
export interface NativeArthurMove12ProtectionState {
  locked80: boolean;
  destination94: NativeRawInt3;
  direction58: NativeRawInt3;
  directionReadyCC: boolean;
  remainingTravelMs19c: number;
  maxMoveDistance194: number;
}
export interface NativeArthurMove12ProtectionAdmission {
  actualEnteredStateResolved: true;
  selectedNormalMove0: true;
  noMoveForwardWhenRot: true;
  zeroAcceleration: true;
  sameInitializedFrame: true;
  templateReferencesResolved: true;
  noInterveningStateMutation: true;
}
const int32 = (v:number) => v|0;
function integer(v:number) {
  if (!Number.isInteger(v)||v < -2147483648||v>2147483647) throw new RangeError('Native signed32 integer required');
}
function point(p:NativeRawInt3) { for(const v of p)integer(v); }
function admit(s:NativeArthurMove12ProtectionState,a:NativeArthurMove12ProtectionAdmission) {
  for(const k of ['actualEnteredStateResolved','selectedNormalMove0','noMoveForwardWhenRot','zeroAcceleration','sameInitializedFrame','templateReferencesResolved','noInterveningStateMutation'] as const)
    if(a[k]!==true)throw new RangeError(`Unproved ${k}`);
  point(s.destination94);point(s.direction58);integer(s.remainingTravelMs19c);integer(s.maxMoveDistance194);
  if(s.remainingTravelMs19c<0)throw new RangeError('Selected nonnegative travel clock required');
}
function copy(s:NativeArthurMove12ProtectionState):NativeArthurMove12ProtectionState {
  return {...s,destination94:[...s.destination94],direction58:[...s.direction58]};
}
/** Full XYZ integer floor distance; bounded source branch excludes signed64 overflow. */
function distance(a:NativeRawInt3,b:NativeRawInt3):number {
  point(a);point(b);
  const d=a.map((x,n)=>BigInt(int32(x-b[n])));
  const square=d.reduce((v,x)=>v+x*x,0n);
  if(square>0x7fffffffffffffffn)throw new RangeError('Unproved signed64 distance domain');
  let low=0n,high=3037000500n;
  while(low+1n<high){const mid=(low+high)>>1n;if(mid*mid<=square)low=mid;else high=mid;}
  return Number(low);
}
function lock(s:NativeArthurMove12ProtectionState,current:NativeRawInt3,speed:number) {
  integer(speed);if(speed<=0)throw new RangeError('Selected positive speed required');
  s.locked80=true;
  s.remainingTravelMs19c=Math.trunc(int32(distance(current,s.destination94)*1000)/speed);
  if(s.remainingTravelMs19c<0)throw new RangeError('Wrapped negative travel time outside selected prepared domain');
}
/** Runs before destination projection. A newly locked pass still resolves OLD94;
 * a previously locked pass skips retargeting entirely. */
export function nativeArthurPreOffsetProtection(
  state:NativeArthurMove12ProtectionState,
  input:{currentPhysical:NativeRawInt3;candidateOffset:NativeRawInt3;speed28:number;protectDistance10000:number},
  admission:NativeArthurMove12ProtectionAdmission,
) {
  admit(state,admission);point(input.currentPhysical);point(input.candidateOffset);integer(input.protectDistance10000);
  const next=copy(state);
  if(state.locked80)return {state:next,candidateForProjection:[...state.destination94] as NativeRawInt3,runDestinationResolution:false,lockTriggered:false};
  const trigger=input.protectDistance10000>=1&&distance(input.candidateOffset,state.destination94)>=input.protectDistance10000;
  if(trigger)lock(next,input.currentPhysical,input.speed28);
  return {state:next,candidateForProjection:[...(trigger?state.destination94:input.candidateOffset)] as NativeRawInt3,runDestinationResolution:true,lockTriggered:trigger};
}
/** Runs after direction refresh/retention. Caller commits any freshly recomputed
 * direction/travel clock before this stage. Locked+CC retains direction58. */
export function nativeArthurProtectionStepClock(
  state:NativeArthurMove12ProtectionState,input:{eventDeltaMs:number},admission:NativeArthurMove12ProtectionAdmission,
) {
  admit(state,admission);integer(input.eventDeltaMs);
  if(input.eventDeltaMs<0)throw new RangeError('Forward event-relative clock required');
  const next=copy(state),effectiveDeltaMs=state.locked80?Math.min(state.remainingTravelMs19c,input.eventDeltaMs):input.eventDeltaMs;
  if(state.locked80)next.remainingTravelMs19c=int32(next.remainingTravelMs19c-effectiveDeltaMs);
  return {state:next,effectiveDeltaMs,realtimeArrivalClampAllowed:!state.locked80,retainDirection58:state.locked80&&state.directionReadyCC};
}
/** Original signed64 nearest rounding; callers supply the current Action fraction. */
export function nativeArthurScaledProtectionTime(protectTimeMs:number,numerator:bigint,denominator:bigint):number {
  integer(protectTimeMs);
  if(denominator===0n||denominator!==BigInt.asIntN(64,denominator)||numerator!==BigInt.asIntN(64,numerator))throw new RangeError('Native nonzero signed64 rate required');
  const n=BigInt.asIntN(64,numerator*BigInt(protectTimeMs)),half=denominator/2n;
  const adjusted=BigInt.asIntN(64,n+(((n<0n)!==(denominator<0n))?-half:half));
  return Number(BigInt.asIntN(32,adjusted/denominator));
}
/** Runs after actual physical commit, then tests completion in the SAME pass.
 * Selected normal no-collision completion branch only; no native cleanup called. */
export function nativeArthurPostStepProtection(
  state:NativeArthurMove12ProtectionState,
  input:{currentPhysicalAfterStep:NativeRawInt3;speed28:number;protectTimeMs66:number;eventDurationE4:number;currentEventRelativeMs:number;actionRateNumerator:bigint;actionRateDenominator:bigint;validTargetHandle:true;moveOutcome1a6:false},
  admission:NativeArthurMove12ProtectionAdmission,
) {
  admit(state,admission);point(input.currentPhysicalAfterStep);
  for(const v of [input.speed28,input.protectTimeMs66,input.eventDurationE4,input.currentEventRelativeMs])integer(v);
  if(input.validTargetHandle!==true||input.moveOutcome1a6!==false)throw new RangeError('Unproved target/collision completion path');
  const next=copy(state);let trigger=false;
  if(!state.locked80&&input.protectTimeMs66>=1){
    const horizon=Math.trunc(int32(Math.imul(input.speed28,input.protectTimeMs66))/1000);
    trigger=distance(state.destination94,input.currentPhysicalAfterStep)<horizon;
    if(!trigger){
      const remainingEvent=int32(input.eventDurationE4-input.currentEventRelativeMs);
      trigger=remainingEvent<nativeArthurScaledProtectionTime(input.protectTimeMs66,input.actionRateNumerator,input.actionRateDenominator);
    }
    if(trigger)lock(next,input.currentPhysicalAfterStep,input.speed28);
  }
  return {state:next,lockTriggered:trigger,completionRequested19c:next.remainingTravelMs19c<1};
}
