import {BROWSER_SPARKFORGED_CHAIN_PROFILE as P} from './browser-sparkforged-chain-profile';
import {nativeDirectionDisplacementRaw,type NativeRawPoint} from './native-movement';
import {nativeProjectileNoCapScalar} from './native-projectile-kinematics';

function integer(value:number){
  if(!Number.isInteger(value)||value< -2147483648||value>2147483647)throw new RangeError('Signed32 Sparkforged input required');
  return value;
}
function point(value:NativeRawPoint){integer(value.x);integer(value.y);integer(value.z);return value;}

/** Ordinary item-origin1135/missing slot, current source level and neutral layer1. */
export function nativeSparkforgedBounceAmountPrepared(sourceLevel:number){
  if(integer(sourceLevel)<1)throw new RangeError('Positive source soul level required');
  return Math.trunc(((P.damageBase+Math.imul(Math.min(sourceLevel,P.levelCap)-1,P.damageGrowth))|0)/10000)|0;
}

export interface SparkforgedCandidate {
  id:number;
  actorType:0|1|2;
  position:NativeRawPoint;
  hitCount:number;
  rejected:boolean;
}

/** Scene enumeration, generation/camp/controller eligibility and filter result
 * are caller-owned. Native selected radius/history/hero/distance/tie behavior
 * executes here; source search-area handle must be absent. */
export function nativeSparkforgedCandidatePrepared<T extends SparkforgedCandidate>(center:NativeRawPoint,candidates:readonly T[]){
  point(center);let selected:T|undefined,best=0n;
  const radiusSquared=BigInt(P.searchRadiusRaw)**2n;
  for(const candidate of candidates){
    point(candidate.position);integer(candidate.id);integer(candidate.hitCount);
    if(![0,1,2].includes(candidate.actorType)||candidate.hitCount<0||typeof candidate.rejected!=='boolean')throw new RangeError('Represented Sparkforged candidate and nonnegative history required');
    if(candidate.actorType===2||candidate.rejected||candidate.hitCount>=P.maxTargetCount)continue;
    const dx=(candidate.position.x-center.x)|0,dz=(candidate.position.z-center.z)|0;
    const squared=BigInt(dx)**2n+BigInt(dz)**2n;
    if(squared>=radiusSquared)continue;
    const priority=candidate.actorType===0,previousPriority=selected?.actorType===0;
    if(!selected||priority&&!previousPriority||priority===previousPriority&&squared<best){selected=candidate;best=squared;}
  }
  return selected;
}

/** Selected unchanged30000/zero acceleration/gravity/height-query-false path.
 * Inputs are actual resolved physical points and monotonic event timestamps;
 * output is a requested position, before native receiver/collision publication. */
export function nativeSparkforgedBounceStepPrepared(position:NativeRawPoint,destination:NativeRawPoint,previousMs:number,currentMs:number){
  point(position);point(destination);integer(previousMs);integer(currentMs);
  if(previousMs<0||currentMs<previousMs||currentMs>P.motionDurationMs)throw new RangeError('Monotonic Sparkforged event time0..4950 required');
  const deltaMs=currentMs-previousMs,distanceRaw=nativeProjectileNoCapScalar(P.velocityRaw,0,deltaMs).distance;
  const remaining={x:(destination.x-position.x)|0,y:(destination.y-position.y)|0,z:(destination.z-position.z)|0};
  const reached=BigInt(distanceRaw)**2n>=BigInt(remaining.x)**2n+BigInt(remaining.z)**2n;
  if(reached)return{position:{...destination},reached,distanceRaw,previousMs:currentMs};
  const norm=(BigInt(remaining.x)**2n+BigInt(remaining.y)**2n+BigInt(remaining.z)**2n)<<14n;
  if(norm>2147483647n**2n)throw new RangeError('Sparkforged direction outside ordinary positive norm subset');
  const offset=nativeDirectionDisplacementRaw(remaining,distanceRaw);
  return{position:{x:(position.x+offset.x)|0,y:(position.y+offset.y)|0,z:(position.z+offset.z)|0},reached,distanceRaw,previousMs:currentMs};
}
