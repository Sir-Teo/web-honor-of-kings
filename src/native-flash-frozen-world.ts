import {nativeWorldEmptyValidationFromRegionSnapshot,type NativeWorldRegionSnapshot} from './native-world-region-query';
import {NATIVE_WORLD_REGION_GRID_SNAPSHOTS,NATIVE_WORLD_REGION_GRID_SOURCE} from './native-world-region-grid-profile';
import type {NativeRawInt3} from './native-navigation-wall-kernels';
export {NATIVE_WORLD_REGION_GRID_SOURCE};
/** Frozen source profile only. Both captured world alternatives have actual
 * category9 counts for every grid cell. This checks candidate discovery;
 * service-array pointers and navigation acceptance do not imply emptiness. */
export function nativeFlashFrozenWorldValidationPrepared(position:NativeRawInt3,admission:{selectedRetainedFrame0WorldCountProfile:true;noNewCategory9Registrations:true},snapshots:readonly NativeWorldRegionSnapshot[]=NATIVE_WORLD_REGION_GRID_SNAPSHOTS){
 if(admission.selectedRetainedFrame0WorldCountProfile!==true||admission.noNewCategory9Registrations!==true)throw new RangeError('Explicit frozen Flash world profile and stable category9 registration required');
 for(const n of position)if(!Number.isInteger(n)||Math.abs(n)>100000)throw new RangeError('Admitted Flash core-arena raw point required');
 if(snapshots.length!==2||snapshots[0].fallbackIndex!==0||snapshots[1].fallbackIndex!==1)throw new RangeError('Both explicit source world alternatives required');
 const queries=[];
 for(const snapshot of snapshots){
  const query=nativeWorldEmptyValidationFromRegionSnapshot({snapshot,x:position[0],z:position[2],frame:0},{callerAdmitsSnapshotForPreparedQuery:true,actualFrameMappingResolved:true,regionRegistrationStableDuringQuery:true});
  if(query.status!=='empty')return{status:'unsupported'as const,reason:query.reason,worldAlternative:snapshot.fallbackIndex,query};
  queries.push({fallbackIndex:snapshot.fallbackIndex,rectangle:query.rectangle,cells:query.cells});
 }
 return{status:'resolved'as const,accepted:true as const,discoveredProviderCount:0 as const,queries,actualTlsSelectionObserved:false as const,sourceProfileOnly:true as const,actorPositionCommitted:false as const};
}
