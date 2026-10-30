/**50028 immediate update request. Raw frame delta must pass through the actual
 * Action rate/clock before any AGE Tick/Duration eligibility calculation. */
export const NATIVE_JUNGLE_BORN_ACTION_STARTUP_SOURCE={url:'/reference/native-entities/jungle-born-action-startup.json',sha256:'d7eec49a748c8808b8e7d667367d0b3d621fbd327fd7ea07cd8355b0fb70725a'} as const;
export function nativeJungleBornActionStartupPrepared(actualFrameDeltaMs:number,g:{actual50028RowA4OneCopiedToOwner60:true;actualSuccessfulGenericActionConstructionAndOriginalStartupTail:true;actualFrameSynchr58InputAndNoReentrantMutation:true}){
 if(!Number.isInteger(actualFrameDeltaMs)||actualFrameDeltaMs<0||actualFrameDeltaMs>2147483647||g.actual50028RowA4OneCopiedToOwner60!==true||g.actualSuccessfulGenericActionConstructionAndOriginalStartupTail!==true||g.actualFrameSynchr58InputAndNoReentrantMutation!==true)throw new RangeError('Exact prepared50028 immediate startup path required');
 return{initialActionUpdateDeltaMs:actualFrameDeltaMs,actionRateStillRequired:true as const,actionInstalledByThisHelper:false as const};
}
