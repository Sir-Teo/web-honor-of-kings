import type {NativeRawPoint} from './native-movement';
export const NATIVE_S2_POOL_ENTRY_POLICY_SOURCE={proofUrl:'/reference/native-combat/angela-s2-pool-entry-policy.json',proofSha256:'09bb7261764bf1ea5506f16906444d0b07c9da3439dffbce0e4f1f16546de461'} as const;
/** Presence is not inferred from hero ID or freshness. Caller supplies actual
 * source-actor absence at this evaluation, or explicitly owns that practice rule.
 * This only closes15→16; all other track18 admission remains separate. */
export function nativeS2AbsentSourceBuffGate(input:{sourceActor0Valid:true;sourceBuff225416Layers:0;ordinaryUnchangedFilter:true}){
 if(input.sourceActor0Valid!==true||input.sourceBuff225416Layers!==0||input.ordinaryUnchangedFilter!==true)throw new RangeError('Actual/admitted source actor0 absence required');
 return {filter15:false,stop18FromTrack16:false} as const;
}
function flat(p:NativeRawPoint){if(![p.x,p.y,p.z].every(x=>Number.isInteger(x)&&x>=-2147483648&&x<=2147483647)||p.y!==0)throw new RangeError('Resolved flat initialized integer direction required');return p;}
/** Values are already resolved native integer-frame packets, before distance
 * scaling. Null/zero bag falls back to CURRENT SOURCE forward, not object3.
 * To reuse missile direction, admit the same unchanged nonzero bag at both reads.
 */
export function nativeS2PoolEntryDirection(input:{actionBulletUseDir:NativeRawPoint|null;currentSourceForward:NativeRawPoint},admission:{selectedMoveType2BulletUseDir:true;commonInitializedFlatFrame:true;noDirectionHookOrCoordinateOverride:true}){
 for(const k of ['selectedMoveType2BulletUseDir','commonInitializedFlatFrame','noDirectionHookOrCoordinateOverride'] as const)if(admission[k]!==true)throw new RangeError(`Unproved direction branch: ${k}`);
 const d=input.actionBulletUseDir===null?null:flat(input.actionBulletUseDir);
 if(d&&(d.x!==0||d.z!==0))return {direction:{...d},source:'actionBulletUseDir' as const};
 const f=flat(input.currentSourceForward);if(f.x===0&&f.z===0)throw new RangeError('Zero fallback outside motion helper subset');
 return {direction:{...f},source:'currentSourceForward' as const};
}
