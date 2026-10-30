import {nativeSector360Boundaries,nativeSector360Sphere3D,type NativeSector360SphereInput} from './native-sector360';
export const NATIVE_HOU_YI_S2_SECTOR_PROOF={url:'/reference/native-combat/hou-yi-s2-sector.json',sha256:'e66e575766d968e17b0b54e297880807a9844e4b6e7674d457cd68ae61bb80bb'} as const;
export type NativeHouYiS2SectorSphereInput=Omit<NativeSector360SphereInput,'effectiveSectorRadiusRaw'>&{effectiveSectorRadiusRaw:1500|3000};
export const nativeHouYiS2SectorBoundaries=nativeSector360Boundaries;
/** Original Afterglow radii only; shared integer kernel also has a separately authenticated Arthur3500 caller. */
export function nativeHouYiS2SectorSphere3D(v:NativeHouYiS2SectorSphereInput){if(v.effectiveSectorRadiusRaw!==1500&&v.effectiveSectorRadiusRaw!==3000)throw new RangeError('Selected Afterglow radius required');return nativeSector360Sphere3D(v);}
