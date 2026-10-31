import type { NativeRawInt3 } from './native-navigation-wall-kernels';
import { NATIVE_ARTHUR_SEARCH_TRIG as trig } from './native-arthur-search-trig-profile';
export interface NativeFlashOptimizedSearchAdmission {
  selectedOptimizedWrapperPointRejected: true;
  selectedFlushOptimization16a: true;
  zeroRadiusAndInitialized4000Ratio2000Cap: true;
  actualNavReceiverAndEntityMasksResolved: true;
  sameInitializedFrame0: true;
  currentFrozenTrigTables: true;
  allowedFramesEmptyResolved: true;
  noInterveningProviderMutation: true;
}
export interface NativeFlashOptimizedProbe {
  index:number;angleDegrees:number;radiusRaw:number;
  trial:NativeRawInt3;center:NativeRawInt3;
  includeMask:129;excludedFrameMask:0;secondaryMask:0;flags:0;
  excludedFrameKeys:readonly [];
}
export type NativeFlashOptimizedProviderResult={status:'resolved';positionRaw:NativeRawInt3;success:boolean}|{status:'unsupported';reason:string};
function point(p:NativeRawInt3){for(const v of p)if(!Number.isInteger(v)||v< -2147483648||v>2147483647)throw new RangeError('Signed32 point required');}
const s64=(n:bigint)=>BigInt.asIntN(64,n);
const i32=(n:bigint)=>Number(BigInt.asIntN(32,n));
function round(n:bigint,d:bigint){if(d===0n)return 0n;const half=d/2n;return s64(n+(((n<0n)!==(d<0n))?-half:half))/d;}
function root(n:bigint){if(n<0n||n>0x7fffffffffffffffn)throw new RangeError('Unproved signed64 length');let a=n,b=(n+1n)/2n;while(b<a){a=b;b=(b+n/b)/2n;}return a;}
function normalize(v:NativeRawInt3,length:number):NativeRawInt3 {
  const scaled=v.map(n=>BigInt(n)*128n),sum=scaled.reduce((n,v)=>n+v*v,0n);
  if(sum===0n)return [...v];
  const magnitude=root(sum);if(magnitude>2147483647n)throw new RangeError('Unproved positive signed32 sqrt');
  return scaled.map(n=>i32(round(s64(n*BigInt(length)),magnitude)))as unknown as NativeRawInt3;
}
function distanceXZ(a:NativeRawInt3,b:NativeRawInt3){const x=BigInt((a[0]-b[0])|0),z=BigInt((a[2]-b[2])|0);const d=x*x+z*z;if(d>0x7fffffffffffffffn)throw new RangeError('Unproved squared distance');return d;}
/** Flash literal radius0 calls237f980: unchanged initialized table91 rows1407/1408
 * give min(trunc(wrap32(XZdistance*4000)/10000),2000). This helper only
 * covers that bounded source configuration and the subsequent ordered search.
 * Complete ordered-search/controller seam. The supplied35b5654 provider must
 * resolve actual projection geometry. This function never substitutes point
 * acceptance, unchanged position, or an identity projection for that callback. */
export function nativeFlashOptimizedDestinationSearchPrepared(
  input:{current:NativeRawInt3;requested:NativeRawInt3},
  provider:(probe:NativeFlashOptimizedProbe)=>NativeFlashOptimizedProviderResult,
  admission:NativeFlashOptimizedSearchAdmission,
){
  for(const key of ['selectedOptimizedWrapperPointRejected','selectedFlushOptimization16a','zeroRadiusAndInitialized4000Ratio2000Cap','actualNavReceiverAndEntityMasksResolved','sameInitializedFrame0','currentFrozenTrigTables','allowedFramesEmptyResolved','noInterveningProviderMutation']as const)
    if(admission[key]!==true)throw new RangeError(`Unproved ${key}`);
  point(input.current);point(input.requested);
  const distance=Number(root(distanceXZ(input.current,input.requested)));
  if(distance>100000)throw new RangeError('Unproved Flash search distance');
  const baseRadiusRaw=Math.min(2000,Math.trunc(Math.imul(distance,4000)/10000));
  const delta:NativeRawInt3=[(input.requested[0]-input.current[0])|0,(input.requested[1]-input.current[1])|0,(input.requested[2]-input.current[2])|0];
  let best:NativeRawInt3=[...input.current],success=false;
  const probes:NativeFlashOptimizedProbe[]=[];
  for(let index=0;index<37;index++){
    if(index===9&&success)break;
    const pass=index+1,angleDegrees=Math.trunc(pass/2)*10*(index%2?-1:1);
    const angleNumerator=Math.imul(angleDegrees,31416);
    const tableIndex=Number(s64(BigInt(trig.multiplier)*BigInt(angleNumerator))/(1800000n*62832n))&4095;
    const sin=BigInt(trig.sine[tableIndex]),cos=BigInt(trig.cosine[tableIndex]);
    const rotated:NativeRawInt3=[i32(round(s64(cos*10000n*BigInt(delta[0])+sin*10000n*BigInt(delta[2])),100000000n)),0,i32(round(s64(cos*10000n*BigInt(delta[2])-sin*10000n*BigInt(delta[0])),100000000n))];
    const radiusRaw=index>=9&&index<=35?baseRadiusRaw*2:baseRadiusRaw;
    const offset=normalize(normalize(rotated,1000),radiusRaw);
    const trial:NativeRawInt3=[(input.requested[0]+offset[0])|0,input.requested[1],(input.requested[2]+offset[2])|0];
    const center:NativeRawInt3=[...(index>=9&&index<=35?input.requested:input.current)];
    const probe:NativeFlashOptimizedProbe={index,angleDegrees,radiusRaw,trial,center,includeMask:129,excludedFrameMask:0,secondaryMask:0,flags:0,excludedFrameKeys:[]};probes.push(probe);
    const result=provider(probe);
    if(result.status==='unsupported')return{status:'unsupported' as const,reason:result.reason,probes,geometryResolved:false as const};
    point(result.positionRaw);
    if(index<9&&distanceXZ(result.positionRaw,input.current)<distanceXZ(input.requested,input.current))continue;
    if(!result.success)continue;
    success=true;
    const bestIsCurrent=best.every((n,i)=>n===input.current[i]);
    if(bestIsCurrent||distanceXZ(result.positionRaw,input.requested)<distanceXZ(best,input.requested))best=[...result.positionRaw];
  }
  return{status:'resolved' as const,success,positionRaw:success?best:[...input.current] as NativeRawInt3,probes,geometryResolved:true as const,baseRadiusRaw,groundHeightResolved:false as const,actorPositionCommitted:false as const};
}
