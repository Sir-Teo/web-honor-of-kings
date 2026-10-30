import {NATIVE_ANGELA_TOUCH_PREVIEW as P} from './native-angela-touch-preview-profile';
import type {NativeGuideWorldPoint} from './native-angela-effective-range';
export {NATIVE_ANGELA_TOUCH_PREVIEW} from './native-angela-touch-preview-profile';
const f=Math.fround;
function signed32(n:number){if(!Number.isInteger(n)||n< -2147483648||n>2147483647)throw new RangeError('Signed32 guide field required');return n;}
function finite(n:number){if(!Number.isFinite(n)||!Number.isFinite(f(n)))throw new RangeError('Finite float32 prepared input required');return f(n);}
/** Selected appointType2 prepared-axis multiply. Upstream touch/camera/strategy
 * processing is caller-owned. Native branch does not clamp these axes. */
export function nativeAngelaS1PreparedTouchOffsetWorld(preparedX:number,preparedZ:number,managedGuideExtensionRaw:number):NativeGuideWorldPoint {
 const guide=(P.guideRaw+signed32(managedGuideExtensionRaw))|0;
 if(guide<0)throw new RangeError('Ordinary nonnegative guide required');
 const scale=f(f(guide)/1000);return{x:f(finite(preparedX)*scale),y:0,z:f(finite(preparedZ)*scale)};
}
/** Conditional RefreshPos contract: active13c, pending15c, valid base skill,
 * indicatorType!=3 and source beyondVisualfalse. Not per-frame interpolation. */
export function nativeAngelaS1PreparedTouchCandidateWorld(reference:NativeGuideWorldPoint,preparedX:number,preparedZ:number,managedGuideExtensionRaw:number):NativeGuideWorldPoint {
 const d=nativeAngelaS1PreparedTouchOffsetWorld(preparedX,preparedZ,managedGuideExtensionRaw);
 return{x:f(finite(reference.x)+d.x),y:finite(reference.y),z:f(finite(reference.z)+d.z)};
}
/** Exact control decision of extension-triggered guide refresh. Old guide is
 * snapshotted before IncAtkRangeExt changes managed138. Does not choose a new
 * cursor position or assert that a touch route invokes this method. */
export function nativeAngelaS1GuideRefreshRescaleNeeded(distanceRaw:number,currentGuideRaw:number,oldGuideRaw:number):boolean {
 const d=finite(distanceRaw),guide=signed32(currentGuideRaw),old=signed32(oldGuideRaw);
 return d>f(.1)&&(d>f(guide)||(guide>old&&f(d+200)>f(old)));
}
