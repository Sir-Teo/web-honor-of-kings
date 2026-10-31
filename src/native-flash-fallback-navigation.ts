import {NATIVE_FLAT_NAV_MESH} from './native-flat-navigation-mesh-profile';
import {nativeCurrentArenaInitialNode} from './native-navigation-recovery';
import {nativeFlatNavResolveStateless} from './native-flat-navigation-stateless';
import type {NativeRawInt3} from './native-navigation-wall-kernels';
export interface NativeFlashFallbackNavigationAdmission{
 originalFallbackWrapperWithOriginalDisplacement:true;
 actualFiveMapCoreAndChosenPrimaryGeometry:true;
 sameInitializedFrame0AndMasks129ZeroZero:true;
 entityF4TrueE4E7ZeroFAOne:true;
 actualDefaultMoveDirectionStateNull:true;
 currentMatchesPhysicalGetterAndParentNull:true;
 actualHeightTermsAndNonmutatingCallbacks:true;
}
const i32=(n:number)=>{if(!Number.isInteger(n)||n< -2147483648||n>2147483647)throw new RangeError('Signed32 Flash fallback input required');return n;};
/**2383444/23834ec/2384060 fallback, not the later2383d24 height-floor wrapper.
 * The original Flash displacement survives the outer optimizer's failure.
 * The other pointer is a null movement-state handle, never a zero delta. */
export function nativeFlashFallbackNavigationPrepared(input:{current:NativeRawInt3;displacement:NativeRawInt3;physicalB0:number;physicalB4:number;entityHeightTerm80:number},admission:NativeFlashFallbackNavigationAdmission){
 for(const k of ['originalFallbackWrapperWithOriginalDisplacement','actualFiveMapCoreAndChosenPrimaryGeometry','sameInitializedFrame0AndMasks129ZeroZero','entityF4TrueE4E7ZeroFAOne','actualDefaultMoveDirectionStateNull','currentMatchesPhysicalGetterAndParentNull','actualHeightTermsAndNonmutatingCallbacks']as const)if(admission[k]!==true)throw new RangeError(`Unproved Flash fallback ${k}`);
 for(const n of [...input.current,...input.displacement,input.physicalB0,input.physicalB4,input.entityHeightTerm80])i32(n);
 const end=input.current.map((n,j)=>(n+input.displacement[j])|0)as unknown as NativeRawInt3;
 if(input.displacement[1]!==0||Math.abs(input.displacement[0])>6000||Math.abs(input.displacement[2])>6000||[...input.current,...end].some(n=>Math.abs(n)>100000))return{status:'unsupported'as const,reason:'outside-proved-flash-fallback-navigation-domain'};
 const early=(stage:'zero-horizontal-input'|'no-point-or-segment-node')=>({status:'resolved'as const,positionRaw:[...input.current]as unknown as NativeRawInt3,metadata:0 as const,ownerE0:1 as const,outputStatus:input.physicalB0,wallHandlerEntered:false,stage,actorPositionCommitted:false as const});
 if(input.displacement[0]===0&&input.displacement[2]===0)return early('zero-horizontal-input');
 const entry=nativeCurrentArenaInitialNode(NATIVE_FLAT_NAV_MESH,input.current,end,129);
 if(entry.kind==='unsupported')return{status:'unsupported'as const,reason:entry.reason};
 if(entry.kind==='none')return early('no-point-or-segment-node');
 const nav=nativeFlatNavResolveStateless(NATIVE_FLAT_NAV_MESH,entry.nodeIndex!,input.current,end,129,entry.edgeHint);
 if(nav.status==='unsupported')return{status:'unsupported'as const,reason:nav.reason};
 const[x,y,z]=nav.position;
 const height=Math.max(((input.entityHeightTerm80+y)|0)+input.displacement[1]|0,(input.physicalB4+y)|0);
 return{status:'resolved'as const,positionRaw:[x,height,z]as NativeRawInt3,metadata:0 as const,ownerE0:(x!==end[0]||z!==end[2]?1:0)as 0|1,
  outputStatus:y,wallHandlerEntered:nav.wallHandlerEntered,stage:entry.kind,actorPositionCommitted:false as const};
}
