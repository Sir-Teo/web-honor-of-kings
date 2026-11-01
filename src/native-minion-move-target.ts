import type {NativeJungleBtStatus} from './native-jungle-bt-sequence';

/** Prepared ordinary actor-target action. Caller validates handles/state and
 * owns movement/clear requests. Bounded battlefield XZ, nonnegative inputs;
 * the search boundary runs before attack reach, both inclusive. */
export function nativeMinionMoveTargetStatus(dxRaw:number,dzRaw:number,searchRangeRaw:number,attackRangeRaw:number,targetExtentRaw:number,targetExtensionRaw=0):NativeJungleBtStatus{
  const squared=dxRaw*dxRaw+dzRaw*dzRaw;
  if(squared>searchRangeRaw*searchRangeRaw)return 2;
  const reach=attackRangeRaw+targetExtentRaw+targetExtensionRaw;
  return squared<=reach*reach?1:3;
}
