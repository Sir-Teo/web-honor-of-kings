export{NATIVE_ARTHUR_GROUND_OUTPUT_SEEDS_SOURCE}from'./native-arthur-ground-output-seeds-profile';
export type NativeArthurGroundCallbackOutcome={accepted:false}|{accepted:true;heightRaw:number;materialByte:number};
/** Selected40fe684 accepted world branch. A false ground callback preserves
 * caller output seeds and still reaches physical storage. Its temporary
 * output values are ignored. The raw transformB0 receives the effective height
 * after physical XYZ storage; caller seed acquisition remains separate. */
export function nativeArthurGroundOutputsAfterCallback(input:{callerHeightSeedRaw:number;callerMaterialSeedByte:number;ground:NativeArthurGroundCallbackOutcome},g:{actualAcceptedWorld40fe684AndIgnoreCollisionTrue:true;actualCallerSeedsAndGroundBooleanResolved:true;separateOutputStorageNoCallbackPositionMutation:true}){
 for(const k of ['actualAcceptedWorld40fe684AndIgnoreCollisionTrue','actualCallerSeedsAndGroundBooleanResolved','separateOutputStorageNoCallbackPositionMutation']as const)if(g[k]!==true)throw new RangeError(`Unproved ${k}`);
 const height=(n:number)=>{if(!Number.isInteger(n)||n< -2147483648||n>2147483647)throw new RangeError('Native signed32 height required');return n;};
 const material=(n:number)=>{if(!Number.isInteger(n)||n<0||n>255)throw new RangeError('Native output material byte required');return n;};
 height(input.callerHeightSeedRaw);material(input.callerMaterialSeedByte);
 if(typeof input.ground.accepted!=='boolean')throw new RangeError('Actual ground boolean required');
 const heightRaw=input.ground.accepted?height(input.ground.heightRaw):input.callerHeightSeedRaw;
 const materialByte=input.ground.accepted?material(input.ground.materialByte):input.callerMaterialSeedByte;
 return{heightRaw,materialByte,transformBaseHeightRaw:heightRaw,positionCommitBlockedByGround:false as const,actorPositionCommitted:false as const};
}
