import type {NativeRawPoint} from './native-movement';
export const NATIVE_ROUTE_DEFAULT_ARRIVAL_SQUARED=99999;

/** Ordinary common-frame path through controller3592f28. Callers supply bounded
 * battlefield integers, valid current/next nodes and movement base speed.
 * These squared values remain exact in Number; Y does not enter this branch. */
export function nativeRouteWaypointAdvanceRaw(position:NativeRawPoint,current:NativeRawPoint,next:NativeRawPoint,baseSpeedRaw:number,hasAfterNext=false,defaultArrivalSquared=NATIVE_ROUTE_DEFAULT_ARRIVAL_SQUARED):0|1|2{
  const nx=position.x-next.x,nz=position.z-next.z,cx=position.x-current.x,cz=position.z-current.z;
  const sx=current.x-next.x,sz=current.z-next.z,nextSquared=nx*nx+nz*nz,currentSquared=cx*cx+cz*cz;
  const halfSpeed=Math.trunc(baseSpeedRaw/2);
  const progressed=nextSquared<sx*sx+sz*sz||nextSquared<currentSquared||currentSquared<halfSpeed*halfSpeed;
  // The later inclusive cache-arrival test sees the goal after this first
  // selection, so a second node can be consumed in the same getter call.
  if(progressed)return hasAfterNext&&nextSquared<=defaultArrivalSquared?2:1;
  return currentSquared<=defaultArrivalSquared?1:0;
}
