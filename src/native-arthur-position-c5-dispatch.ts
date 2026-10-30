import{nativeArthurGroundOutputsAfterCallback,type NativeArthurGroundCallbackOutcome}from'./native-arthur-ground-output-seeds';
export{NATIVE_ARTHUR_POSITION_C5_DISPATCH_SOURCE}from'./native-arthur-position-c5-dispatch-profile';
/** Accepted40fe684 only. C5false invokes no ground callback; physical XYZ still
 * proceeds with caller output seeds. C5true requires the actual callback BOOL
 * and, only on success, its usable height/material outputs. */
export function nativeArthurPositionGroundDispatch(input:{ignoreCollisionC5:boolean;callerHeightSeedRaw:number;callerMaterialSeedByte:number;ground?:NativeArthurGroundCallbackOutcome},g:{actualAcceptedWorld40fe684AndC5Resolved:true;actualCallerOutputSeedsResolved:true;separateOutputsAndNoCallbackPositionMutation:true}){
 for(const k of['actualAcceptedWorld40fe684AndC5Resolved','actualCallerOutputSeedsResolved','separateOutputsAndNoCallbackPositionMutation']as const)if(g[k]!==true)throw new RangeError(`Unproved ${k}`);
 if(typeof input.ignoreCollisionC5!=='boolean'||!Number.isInteger(input.callerHeightSeedRaw)||input.callerHeightSeedRaw< -2147483648||input.callerHeightSeedRaw>2147483647||!Number.isInteger(input.callerMaterialSeedByte)||input.callerMaterialSeedByte<0||input.callerMaterialSeedByte>255)throw new RangeError('Source C5 and native caller output seeds required');
 if(!input.ignoreCollisionC5)return{heightRaw:input.callerHeightSeedRaw,materialByte:input.callerMaterialSeedByte,transformBaseHeightRaw:input.callerHeightSeedRaw,groundCallbackRequested:false as const,positionCommitBlockedByGround:false as const,actorPositionCommitted:false as const};
 if(!input.ground)throw new RangeError('Actual source ground callback outcome required');
 return{...nativeArthurGroundOutputsAfterCallback({callerHeightSeedRaw:input.callerHeightSeedRaw,callerMaterialSeedByte:input.callerMaterialSeedByte,ground:input.ground},{actualAcceptedWorld40fe684AndIgnoreCollisionTrue:true,actualCallerSeedsAndGroundBooleanResolved:true,separateOutputStorageNoCallbackPositionMutation:true}),groundCallbackRequested:true as const};
}
