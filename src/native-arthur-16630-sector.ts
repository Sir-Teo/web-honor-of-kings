import {nativeSector360Boundaries,nativeSector360Sphere3D,type NativeSector360SphereInput} from './native-sector360';
export {NATIVE_ARTHUR_16630_SOURCE} from './native-arthur-16630-profile';
export type NativeArthur16630SectorSphereInput=Omit<NativeSector360SphereInput,'effectiveSectorRadiusRaw'>&{effectiveSectorRadiusRaw:3500};
/** Selected U1B1 Sector3/Sphere2 already-updated common-frame leaf only. The
 * caller resolves source birth, actual shape installation/flags, ground height,
 * target config/radius, broadphase order and Duration callback eligibility. */
export function nativeArthur16630SectorSphere3D(v:NativeArthur16630SectorSphereInput){
 if(v.effectiveSectorRadiusRaw!==3500)throw new RangeError('Original Arthur U1B1 radius3500 required');
 return nativeSector360Sphere3D(v);
}
export const nativeArthur16630SectorBoundaries=nativeSector360Boundaries;
