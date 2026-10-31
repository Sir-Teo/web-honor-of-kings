import type {NativeRawInt3} from './native-navigation-wall-kernels';
import {nativeArthurFiveMapCoreGroundResult,type NativeArthurFiveMapGroundAdmission} from './native-arthur-five-map-ground';
export interface NativeFlashLeaveCleanupAdmission{
 literalFlashCleanupFlagsAndNullParent:true;
 statePredicateFalseNoComponentEntry:true;
 currentNavAndFrozenWorldPositive:true;
 nonmutatingNotifications:true;
}
/**WholeLeave's common3819d00 cleanup after the separate381221c correction.
 * With null parent it replaces B0 with ground, then raises currentY to B0+B4.
 * Ordinary238a840 repair must already have accepted current/nav/world. */
export function nativeFlashLeaveCleanupPrepared(input:{current:NativeRawInt3;physicalB0:number;physicalB4:number},geometry:NativeArthurFiveMapGroundAdmission,admission:NativeFlashLeaveCleanupAdmission){
 for(const key of ['literalFlashCleanupFlagsAndNullParent','statePredicateFalseNoComponentEntry','currentNavAndFrozenWorldPositive','nonmutatingNotifications']as const)if(admission[key]!==true)throw new RangeError(`Unproved Leave cleanup ${key}`);
 for(const n of [...input.current,input.physicalB0,input.physicalB4])if(!Number.isInteger(n)||n< -2147483648||n>2147483647)throw new RangeError('Signed32 Leave cleanup input required');
 const ground=nativeArthurFiveMapCoreGroundResult({positionRaw:input.current},geometry);
 if(ground.status==='unsupported')return ground;
 if(!ground.callbackAccepted)return{status:'unsupported'as const,reason:'leave-cleanup-current-navigation-repair-required'};
 const physicalB0=ground.outputHeightRaw,floor=(physicalB0+input.physicalB4)|0;
 const positionRequestRaw:NativeRawInt3|null=input.current[1]<floor?[input.current[0],floor,input.current[2]]:null;
 return{status:'resolved'as const,physicalB0,groundAccepted:true as const,groundOutputHeightRaw:physicalB0,positionRequestRaw,positionRaw:positionRequestRaw??[...input.current]as NativeRawInt3,actorPositionCommitted:false as const};
}
