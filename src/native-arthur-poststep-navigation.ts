import { NATIVE_FLAT_NAV_MESH } from './native-flat-navigation-mesh-profile';
import type { NativeFlatNavMesh } from './native-flat-navigation-resolver';
import { nativeFlatNavResolveStateless } from './native-flat-navigation-stateless';
import { nativeCurrentArenaInitialNode } from './native-navigation-recovery';
import type { NativeRawInt3 } from './native-navigation-wall-kernels';
export const NATIVE_ARTHUR_POSTSTEP_NAVIGATION_SOURCE={url:'/reference/native-combat/arthur-poststep-navigation.json',sha256:'94c3e17a24d598b957d9e943fc66ae86c71409a0fc0575633a019b1fdd6fffc8'}as const;
export interface NativeArthurPoststepNavigationAdmission {
  actualC5FalseNavigationSelected:true;
  actualDefaultMoveDirectionStateNull:true;
  entityNavigationF4True:true;
  actualFiveMapCoreAdmissionResolved:true;
  currentMatchesIndexedPhysicalGetter:true;
  initializedCommonFrame0:true;
  currentTransformParentNull:true;
  actualHeightTermsResolved:true;
  selectedTemplateF8Zero:true;
  chosenPrimaryGridAndGeometryResolved:true;
  noInterveningStateOrHeightMutation:true;
}
const mesh:NativeFlatNavMesh=NATIVE_FLAT_NAV_MESH;
const i=(n:number)=>n|0;
function int(v:number){if(!Number.isInteger(v)||v< -2147483648||v>2147483647)throw new RangeError('Native signed32 value required');}
/** Actual2383d24 chain, selected null-state ordinary frame0 navigation. This
 * creates no persistent wall state and does not borrow walking direction state.
 * Height terms are explicit current fields; rawB0 is never assumed alwayszero. */
export function nativeArthurPoststepNavigation(input:{current:NativeRawInt3;requestedDelta:NativeRawInt3;transformRawBaseB0:number;transformOffsetB4:number;entityHeightTerm80:number},admission:NativeArthurPoststepNavigationAdmission){
  for(const k of ['actualC5FalseNavigationSelected','actualDefaultMoveDirectionStateNull','entityNavigationF4True','actualFiveMapCoreAdmissionResolved','currentMatchesIndexedPhysicalGetter','initializedCommonFrame0','currentTransformParentNull','actualHeightTermsResolved','selectedTemplateF8Zero','chosenPrimaryGridAndGeometryResolved','noInterveningStateOrHeightMutation']as const)
    if(admission[k]!==true)throw new RangeError(`Unproved ${k}`);
  for(const n of [...input.current,...input.requestedDelta,input.transformRawBaseB0,input.transformOffsetB4,input.entityHeightTerm80])int(n);
  const end=input.current.map((n,j)=>i(n+input.requestedDelta[j]))as unknown as NativeRawInt3;
  if(input.requestedDelta[1]!==0||Math.abs(input.requestedDelta[0])>6000||Math.abs(input.requestedDelta[2])>6000||[...input.current,...end].some(n=>Math.abs(n)>100000))return{status:'unsupported'as const,reason:'outside-proved-poststep-navigation-domain'};
  const floor=i(input.transformRawBaseB0+input.transformOffsetB4);
  const early=(stage:'zero-horizontal-input'|'no-point-or-segment-node')=>{
    const positionRaw:NativeRawInt3=[input.current[0],Math.max(input.current[1],floor),input.current[2]];
    return{status:'resolved'as const,positionRaw,adjustedDelta:positionRaw.map((n,j)=>i(n-input.current[j]))as unknown as NativeRawInt3,outputStatus:input.transformRawBaseB0,outputCollision:false as const,ownerE0After:true,wallHandlerEntered:false,stage,moveDirectionStateCreated:false as const,actorPositionCommitted:false as const};
  };
  if(input.requestedDelta[0]===0&&input.requestedDelta[2]===0)return early('zero-horizontal-input');
  const entry=nativeCurrentArenaInitialNode(mesh,input.current,end,129);
  if(entry.kind==='unsupported')return{status:'unsupported'as const,reason:entry.reason};
  if(entry.kind==='none')return early('no-point-or-segment-node');
  const nav=nativeFlatNavResolveStateless(mesh,entry.nodeIndex!,input.current,end,129,entry.edgeHint);
  if(nav.status==='unsupported')return{status:'unsupported'as const,reason:nav.reason};
  const [x,geometryY,z]=nav.position;
  const heightA=i(i(input.entityHeightTerm80+geometryY)+input.requestedDelta[1]);
  const heightB=i(input.transformOffsetB4+geometryY);
  const positionRaw:NativeRawInt3=[x,Math.max(heightA,heightB,floor),z];
  return{status:'resolved'as const,positionRaw,adjustedDelta:positionRaw.map((n,j)=>i(n-input.current[j]))as unknown as NativeRawInt3,outputStatus:geometryY,outputCollision:false as const,ownerE0After:x!==end[0]||z!==end[2],wallHandlerEntered:nav.wallHandlerEntered,stage:entry.kind,moveDirectionStateCreated:false as const,actorPositionCommitted:false as const};
}
