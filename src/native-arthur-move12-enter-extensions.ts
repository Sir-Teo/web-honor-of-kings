import type{NativeArthurRawPosition as Point}from'./native-arthur-s1-target-offset';
export{NATIVE_ARTHUR_MOVE12_ENTER_EXTENSIONS_SOURCE}from'./native-arthur-move12-enter-extensions-profile';
function point(p:Readonly<Point>){for(const v of[p.x,p.y,p.z])if(!Number.isInteger(v)||v< -2147483648||v>2147483647)throw new RangeError('Native signed32 point required');}
/** Original initial direction degeneracy, distinct from a successful CC/step
 * entry. C0 callback/result publication remain separately admitted by caller. */
export function nativeArthurMove12ZeroInitialDirectionPrepared(input:{sourceRaw:Point;targetRaw:Point},g:{unchangedType0Dest1IgnoreYAndNoOverrides:true;actualValidActorsCommonFrameAndEntityF4Enabled:true;actualFreshResetAndNonMutatingCompletionCallback:true}){
 for(const k of['unchangedType0Dest1IgnoreYAndNoOverrides','actualValidActorsCommonFrameAndEntityF4Enabled','actualFreshResetAndNonMutatingCompletionCallback']as const)if(g[k]!==true)throw new RangeError(`Unproved ${k}`);
 point(input.sourceRaw);point(input.targetRaw);
 if(input.sourceRaw.x!==input.targetRaw.x||input.sourceRaw.z!==input.targetRaw.z)return null;
 return{initializerReturned:false as const,completion1a4:true as const,skipFurtherEnter1a5:true as const,directionReadyCC:false as const,positionRequest:null,protectedStepRequired:false as const};
}
/** Independent Enter producer, not the realtime update flags adapter. */
export function nativeArthurMove12AcceptedEnterFlagsPrepared(g:{actualWholeType0SetupLiteralIgnoreCollisionTrue:true;actualFreshResetAndNoInterveningFlagMutation:true;actualInitialPointAndWorldAcceptedUnchangedNoRecovery:true;allEnterActorCallbacksNonMutating:true}){
 for(const k of['actualWholeType0SetupLiteralIgnoreCollisionTrue','actualFreshResetAndNoInterveningFlagMutation','actualInitialPointAndWorldAcceptedUnchangedNoRecovery','allEnterActorCallbacksNonMutating']as const)if(g[k]!==true)throw new RangeError(`Unproved ${k}`);
 return{ignoreCollisionC5:true as const,special1ac:false as const};
}
