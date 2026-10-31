import {nativeDirectionDisplacementRaw,type NativeRawPoint} from './native-movement';
export {NATIVE_FLASH_INITIAL_TARGET_SOURCE} from './native-flash-initial-target-profile';
const i32=(n:number)=>{if(!Number.isInteger(n)||n< -2147483648||n>2147483647)throw new RangeError('Native signed32 Flash component required');return n;};
const point=(p:NativeRawPoint)=>{i32(p.x);i32(p.y);i32(p.z);};
/** Source3814998 type2 initial request, before any teleport optimizer. Typed
 * direction lookup falls back to physical forward when missing. Shared-frame
 * tags and caller/controller admission are explicit; no final point is implied. */
export function nativeFlashInitialTargetPrepared(input:{current:NativeRawPoint;skillDirection:NativeRawPoint|null;physicalForward:NativeRawPoint},admission:{literalFlashType2WithNoDynamicOverrides:true;liveSelfInitializedCommonPhysicalFrame:true;physicalF4EnabledAndNoOtherAbortConditions:true}){
 for(const key of ['literalFlashType2WithNoDynamicOverrides','liveSelfInitializedCommonPhysicalFrame','physicalF4EnabledAndNoOtherAbortConditions']as const)if(admission[key]!==true)throw new RangeError(`Unproved Flash ${key}`);
 point(input.current);point(input.physicalForward);if(input.skillDirection)point(input.skillDirection);
 const source=input.skillDirection??input.physicalForward;
 if(input.skillDirection&&((Math.abs(source.y)|0)&0x7f800000)!==0)throw new RangeError('Unbound skill-direction frame conversion');
 const direction={x:source.x,y:0,z:source.z};
 const squared=BigInt.asIntN(64,BigInt(direction.x)**2n+BigInt(direction.z)**2n);
 if(squared<=1n)return null; // Native abort request precedes destination94.
 const offset=nativeDirectionDisplacementRaw(direction,4000);
 return{retainedDirection58:direction,distance38:4000 as const,
  requestedDestination94:{x:(input.current.x+offset.x)|0,y:input.current.y,z:(input.current.z+offset.z)|0}};
}
