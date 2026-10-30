import type { NativeRawInt3 } from './native-navigation-wall-kernels';
export const NATIVE_ARTHUR_OPTIMIZED_DESTINATION_CALLER_SOURCE={url:'/reference/native-combat/arthur-optimized-destination-caller.json',sha256:'1f8a2e295da27ccf82c42710158432b66d9beeac663c32933a65ce23f4882b58'}as const;
export interface NativeArthurOptimizedDestinationState {
  destination94:NativeRawInt3;
  ignoreCollisionC5:boolean;
  special1ac:boolean;
  failedWorldProjection1ad:boolean;
}
export interface NativeArthurOptimizedDestinationAdmission {
  selectedOrdinaryRealtimeOptimization: true;
  noTemplateFieldReferences: true;
  initializedCommonFrame0: true;
  actualSearchAndGroundOutputsResolved: true;
  actualWorldOutputsResolved: true;
  ignoreAreaLimit15cFalse: true;
  ignoreY16eTrue: true;
  noInterveningCallbackMutation: true;
}
function int(v:number){if(!Number.isInteger(v)||v< -2147483648||v>2147483647)throw new RangeError('Native signed32 value required');}
function point(p:NativeRawInt3){for(const v of p)int(v);}
/** Applies only the optimized-search destination caller. Provider outputs are
 * explicit source inputs; false search preserves OLD94 and still runs common
 * world validation/flags/IgnoreY. It does not complete the movement action. */
export function nativeArthurOptimizedDestinationCaller(
  state:NativeArthurOptimizedDestinationState,
  input:{search:{success:boolean;positionRaw:NativeRawInt3};groundOutputHeightRaw?:number;world:{validatorAccepted:boolean;projection?:{success:boolean;positionRaw:NativeRawInt3}}},
  admission:NativeArthurOptimizedDestinationAdmission,
){
  for(const k of ['selectedOrdinaryRealtimeOptimization','noTemplateFieldReferences','initializedCommonFrame0','actualSearchAndGroundOutputsResolved','actualWorldOutputsResolved','ignoreAreaLimit15cFalse','ignoreY16eTrue','noInterveningCallbackMutation']as const)
    if(admission[k]!==true)throw new RangeError(`Unproved ${k}`);
  point(state.destination94);point(input.search.positionRaw);
  let destination:NativeRawInt3=[...state.destination94];
  if(input.search.success){
    if(input.groundOutputHeightRaw===undefined)throw new RangeError('2384f1c output height required');
    int(input.groundOutputHeightRaw);
    destination=[input.search.positionRaw[0],input.groundOutputHeightRaw,input.search.positionRaw[2]];
  }
  const destinationAfterSearch:NativeRawInt3=[...destination];
  let ignoreCollisionC5=state.ignoreCollisionC5,special1ac=false,failedWorldProjection1ad=state.failedWorldProjection1ad;
  if(!input.world.validatorAccepted){
    if(!input.world.projection)throw new RangeError('410156c source projection outcome required');
    point(input.world.projection.positionRaw);
    if(input.world.projection.success){destination=[...input.world.projection.positionRaw];special1ac=true;}
    else{ignoreCollisionC5=false;failedWorldProjection1ad=true;}
  }
  destination=[destination[0],0,destination[2]];
  return{
    state:{destination94:destination,ignoreCollisionC5,special1ac,failedWorldProjection1ad},
    destinationAfterSearch,
    worldValidationPoint:destinationAfterSearch,
    worldValidatorFlags:[0,0]as const,
    worldProjectorRequested:!input.world.validatorAccepted,
    worldProjectorFlags:[0,0,0]as const,
    groundResolverRequested:input.search.success,
    groundResolverBooleanConsumed:false as const,
    completionRequested:false as const,
    actorPositionCommitted:false as const,
  };
}
