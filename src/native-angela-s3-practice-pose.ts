import {nativeProjectileNormalize1000} from './native-projectile-direction';
import {nativeOrdinarySpawnRaw} from './native-projectile-spawn';
import type {NativeRawPoint} from './native-movement';
/** Conditional source Box24 pose math only. P2/F2 are the caller's CURRENT trigger
 * pose. Choosing them equal to the caster each update is an explicit practice
 * policy; this helper does not prove native parenting, aim or shape installation.
 * Evidence: /reference/native-combat/angela-s3-practice-adapter.json.
 */
export function nativeAngelaS3OrdinaryBox24Pose(triggerPositionRaw:NativeRawPoint,triggerForwardRaw:NativeRawPoint){
  const f=triggerForwardRaw;
  if(f.y!==0||!Number.isInteger(f.x)||!Number.isInteger(f.z)||Math.abs(f.x)>1000||Math.abs(f.z)>1000||f.x*f.x+f.z*f.z<998000||f.x*f.x+f.z*f.z>1002000)throw new RangeError('Flat, nonzero approximately1000-normalized current trigger forward required');
  const normal=nativeProjectileNormalize1000(f);
  const boxCenterRaw=nativeOrdinarySpawnRaw(triggerPositionRaw,normal,{x:0,y:0,z:6000},false).position;
  const rightAxisRaw=nativeOrdinarySpawnRaw(triggerPositionRaw,f,{x:0,y:0,z:0},false).right;
  return{boxCenterRaw,rightAxisRaw,upAxisRaw:{x:0,y:1000,z:0},forwardAxisRaw:{...f},centerNormalRaw:normal,
    selectedCollisionTrack:24 as const,halfExtentsRaw:{x:1000,y:4000,z:6250},boxBoundRaw:8837};
}
