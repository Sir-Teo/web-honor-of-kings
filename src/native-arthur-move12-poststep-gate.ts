export {NATIVE_ARTHUR_MOVE12_POSTSTEP_GATE_SOURCE} from './native-arthur-move12-poststep-gate-profile';
/** Positive destination setup preserves incomingC5 and unconditionally clears
 *1ac before the accepted world-validation path continues. Geometry is supplied. */
export function nativeArthurMove12AcceptedDestinationFlags(previousC5:boolean,actualOriginalDestinationSetupAndWorldValidatorTrue:true){
  if(typeof previousC5!=='boolean'||actualOriginalDestinationSetupAndWorldValidatorTrue!==true)throw new RangeError('Resolved positive destination branch required');
  return{ignoreCollisionC5:previousC5,special1ac:false as const};
}
/** Actual source bytes C5/1ac, not inferred from a movement skill's name.
 * Returned decision controls only2383d24. Other projection/ground/commit/leave
 * stages remain separate and cannot be replaced with identity movement. */
export function nativeArthurMove12PoststepGatePrepared(input:{
  ignoreCollisionC5:boolean;special1ac:boolean;requestedDeltaRaw:{x:number;y:number;z:number};
},admission:{actualCurrentContextBytesAndRequestedDeltaResolved:true;originalGateAndNoInterveningMutation:true}){
  if(admission.actualCurrentContextBytesAndRequestedDeltaResolved!==true||admission.originalGateAndNoInterveningMutation!==true||
    typeof input.ignoreCollisionC5!=='boolean'||typeof input.special1ac!=='boolean')throw new RangeError('Resolved original Move12 gate inputs required');
  for(const n of Object.values(input.requestedDeltaRaw))if(!Number.isInteger(n)||n< -2147483648||n>2147483647)throw new RangeError('Native signed32 delta required');
  if(!input.ignoreCollisionC5)return{status:'resolved' as const,navigationRequested:true,ignoreCollisionAfter:false,deltaUnchanged:true as const,actorPositionCommitted:false as const};
  if(!input.special1ac)return{status:'resolved' as const,navigationRequested:false,ignoreCollisionAfter:true,deltaUnchanged:true as const,actorPositionCommitted:false as const};
  if(input.requestedDeltaRaw.x===0&&input.requestedDeltaRaw.z===0)return{status:'resolved' as const,navigationRequested:true,ignoreCollisionAfter:false,deltaUnchanged:true as const,actorPositionCommitted:false as const};
  return{status:'unsupported' as const,reason:'special1ac-positive-XZ-projection-unresolved',actorPositionCommitted:false as const};
}
