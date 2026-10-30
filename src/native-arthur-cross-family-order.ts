export {NATIVE_ARTHUR_CROSS_FAMILY_ORDER_SOURCE} from './native-arthur-cross-family-order-profile';
const uint=(v:number)=>Number.isInteger(v)&&v>=0&&v<=0xffffffff;
/** Fresh accepted ordinary BuffContexts register in the root's shared manager.
 * This is not an acceptance decision and does not assign skill/caster priority.
 * No-wrap qualification gives increasing creation keys and append order. */
export function nativeArthurSharedFreshActionRegistrationPrepared(counter78:number,existingKeys:readonly number[],g:{actualSameRootManagerOrdinaryFreshCreation:true;noReuseReentrancyOrMapMutation:true;noCounterWrapOrCollision:true}){
 if(!uint(counter78)||counter78===0xffffffff||g.actualSameRootManagerOrdinaryFreshCreation!==true||g.noReuseReentrancyOrMapMutation!==true||g.noCounterWrapOrCollision!==true||existingKeys.some((k,i)=>!uint(k)||k>counter78||(i>0&&k<=existingKeys[i-1])))throw new RangeError('Actual fresh shared-manager nonwrapping registration required');
 return{counter78After:counter78+1,managerKey:counter78+1,insertionIndex:existingKeys.length};
}
export interface NativeArthurSharedActionRecord{
 token:string;managerKey:number;combineId:number;
 generationValidAtCopy:boolean;generationValidAtDispatch:boolean;actionStop231:boolean;
}
/** Original map→fixed snapshot keeps ascending unsigned keys across families.
 * Callback-time validation remains distinct from map-copy validation. This
 * helper admits nonmutating callbacks; changed flags require another prepared
 * traversal rather than treating this returned list as unconditional execution.
 * Stop-queue draining occurs before this phase and is not synthesized here. */
export function nativeArthurSharedActionSnapshotPrepared(records:readonly NativeArthurSharedActionRecord[],g:{actualSharedManagerMapOrderAndSnapshotPhase:true;noImmediateOrExtraUpdatePass:true;noCallbackOrMapMutationDuringTraversal:true}){
 if(g.actualSharedManagerMapOrderAndSnapshotPhase!==true||g.noImmediateOrExtraUpdatePass!==true||g.noCallbackOrMapMutationDuringTraversal!==true)throw new RangeError('Actual common Action snapshot phase required');
 const tokens=new Set<string>();
 for(let i=0;i<records.length;i++){const r=records[i];if(!r.token||tokens.has(r.token)||!uint(r.managerKey)||!uint(r.combineId)||(i>0&&r.managerKey<=records[i-1].managerKey)||[r.generationValidAtCopy,r.generationValidAtDispatch,r.actionStop231].some(v=>typeof v!=='boolean'))throw new RangeError('Exact sorted map records and validity state required');tokens.add(r.token);}
 const snapshot=records.filter(r=>r.generationValidAtCopy);
 return{snapshotTokens:snapshot.map(r=>r.token),updateTokens:snapshot.filter(r=>r.generationValidAtDispatch&&!r.actionStop231).map(r=>r.token)};
}
/** Ordinary BuffContext uses level+d73, distinct from SpawnBullet's d72.
 * Registration has already happened even when this returns no initial update.
 * A selected immediate branch receives the whole current FrameSynchr58 delta. */
export function nativeArthurOrdinaryBuffStartupPrepared(context60:boolean,levelD73:boolean,currentFrameDeltaMs:number,g:{actualOrdinaryActivationAfterRegistrationAndTargetListAppend:true;validSameActionAndUnmutatedFrameReceiver:true}){
 if(typeof context60!=='boolean'||typeof levelD73!=='boolean'||!Number.isInteger(currentFrameDeltaMs)||currentFrameDeltaMs<0||currentFrameDeltaMs>2147483647||g.actualOrdinaryActivationAfterRegistrationAndTargetListAppend!==true||g.validSameActionAndUnmutatedFrameReceiver!==true)throw new RangeError('Actual ordinary BuffContext startup gate required');
 return{initialUpdateDeltaMs:context60||levelD73?currentFrameDeltaMs:null,registrationAlreadyCompleted:true as const};
}
