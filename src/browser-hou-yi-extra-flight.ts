import {prepareNativeHouYiExtraBezier,sampleNativeBezierCubic,nativeBezierNoAccelerationClock,type NativeBezierPoint} from './native-hou-yi-bezier';
import {nativeFloorSquareRoot64,type NativeRawPoint} from './native-movement';

export interface BrowserHouYiExtraMotionInput {
  speedRaw:14000|16000;controlXRaw:3000|2000|1000|-3000|-2000|-1000;
  moveEndMs:number;objectEndMs:number;actionDurationMs:number;
}
/** Fresh, unit-rate ordinary common-cell child. Caller owns exact source
 * profile/birth/destination, actor validity, scheduler and hurt admission. */
export interface BrowserHouYiExtraFlight {
  readonly targetId:number;readonly start:NativeBezierPoint;readonly initialHorizontalDistance:number;
  readonly prepared:BrowserHouYiExtraMotionInput;
  positionRaw:NativeRawPoint;childMs:number;entered:boolean;left:boolean;hitConsumed:boolean;ended:boolean;
}
const point=(p:NativeRawPoint):NativeBezierPoint=>[p.x,p.y,p.z];
export function createBrowserHouYiExtraFlight(targetId:number,start:NativeRawPoint,initialDestination:NativeRawPoint,prepared:BrowserHouYiExtraMotionInput):BrowserHouYiExtraFlight{
  if(!Number.isSafeInteger(targetId)||targetId<=0||![14000,16000].includes(prepared.speedRaw)||![3000,2000,1000,-3000,-2000,-1000].includes(prepared.controlXRaw)||
    ![prepared.moveEndMs,prepared.objectEndMs,prepared.actionDurationMs].every(n=>Number.isInteger(n)&&n>0)||prepared.moveEndMs>prepared.objectEndMs||prepared.objectEndMs>prepared.actionDurationMs)
    throw new RangeError('Selected extra profile, positive stable target and source windows required');
  // Constructor validates all raw coordinates using the retained integer kernel.
  prepareNativeHouYiExtraBezier(point(start),point(initialDestination),prepared.controlXRaw);
  const dx=BigInt((initialDestination.x-start.x)|0),dz=BigInt((initialDestination.z-start.z)|0),distance2=dx*dx+dz*dz;
  if(distance2>0x7fffffffffffffffn)throw new RangeError('Positive native chord branch required');
  return{targetId,start:point(start),initialHorizontalDistance:Number(nativeFloorSquareRoot64(distance2)),prepared:{...prepared},positionRaw:{...start},
    childMs:0,entered:false,left:false,hitConsumed:false,ended:false};
}
/** Retargeting rebuilds the source curve from the ORIGINAL start and current
 * endpoint. The initial chord duration stays fixed; equality at that duration
 * samples the endpoint but does not imply arrival. No collision interception. */
export function advanceBrowserHouYiExtraFlight(flight:BrowserHouYiExtraFlight,deltaMs:number,currentDestination:NativeRawPoint|null,browserRecipientAdmitted:boolean){
  if(!Number.isInteger(deltaMs)||deltaMs<0||deltaMs>2147483647-flight.childMs)throw new RangeError('Bounded nonnegative integer child delta required');
  if(flight.ended)return null;
  flight.childMs+=deltaMs;
  if(!currentDestination||flight.childMs>flight.prepared.objectEndMs){flight.ended=true;return null;}
  if(flight.left||(!flight.entered&&flight.childMs===0))return null;
  flight.entered=true;
  const now=Math.min(flight.childMs,flight.prepared.actionDurationMs);
  if(now>flight.prepared.moveEndMs){flight.left=true;return null;}
  const clock=nativeBezierNoAccelerationClock(flight.initialHorizontalDistance,flight.prepared.speedRaw,now);
  const curve=prepareNativeHouYiExtraBezier(flight.start,point(currentDestination),flight.prepared.controlXRaw);
  const position=clock.durationMs===0?point(currentDestination):sampleNativeBezierCubic(curve,clock.numerator,clock.denominator);
  flight.positionRaw={x:position[0],y:position[1],z:position[2]};
  if(!clock.arrived||flight.hitConsumed)return null;
  flight.hitConsumed=true;flight.ended=true;
  return browserRecipientAdmitted?{targetId:flight.targetId}:null;
}
