import {nativeAngelaS1BoxSphere3D,type NativeAngelaS1BoxSphere3DInput,type NativePoint3DRaw} from './native-projectile-collision-3d';
export const NATIVE_S2_COLLISION_SOURCE={proofSha256:'fac7538a8936fe82c29da64be4647606c9dd052eba4ece121742522d761d6b77',missile:{requestedRuntimeKind:1,localCenterRaw:[0,0,0],fullSizeRaw:[1500,8000,1500],halfExtentsRaw:[750,4000,750],boundRaw:5656,intervalMs:30,perTargetIntervalMs:30,candidateBudget:1,perTargetAcceptedLimit:1,selectMode:3},pool:{requestedRuntimeKind:2,radiusRaw:2200,intervalMs:500,perTargetIntervalMs:30,candidateBudget:32,perTargetAcceptedLimit:-1,totalAcceptedLimit:-1}} as const;
export type NativeS2HitKind='missile'|'pool';
function integer(n:number,name:string){if(!Number.isInteger(n)||n< -2147483648||n>2147483647)throw new RangeError(`${name} must be signed32`);return n;}
function point(p:NativePoint3DRaw){for(const k of ['x','y','z'] as const)integer(p[k],k);}
/** S2 configured Box has the exact retained half/bound specialization. Supplied
 * center must be S2 already-updated center0; S1 local−500 must not be reused. */
export function nativeS2MissileBoxSphere3D(input:NativeAngelaS1BoxSphere3DInput){if((input.triggerShapeFlags&4)!==0)throw new RangeError('Ordinary Box bit2-clear branch required');return nativeAngelaS1BoxSphere3D(input);}
export interface NativeS2PoolSpherePair {
 poolCenter:NativePoint3DRaw;targetCenter:NativePoint3DRaw;effectivePoolRadiusRaw:number;effectiveTargetRadiusRaw:number;
 installedTriggerKind:number;installedTargetKind:number;triggerShapeFlags:number;targetShapeFlags:number;
 alreadyUpdatedGeometry:boolean;initializedCommonFrame:boolean;
}
/** Selected ordinary Sphere2/Sphere2 fast2D→false3D fallback. No candidate state,
 * collider installation or source-configured radius→current-radius assumption. */
export function nativeS2PoolSpherePair(v:NativeS2PoolSpherePair){
 point(v.poolCenter);point(v.targetCenter);integer(v.effectivePoolRadiusRaw,'pool radius');integer(v.effectiveTargetRadiusRaw,'target radius');
 if(v.installedTriggerKind!==2||v.installedTargetKind!==2||!v.alreadyUpdatedGeometry||!v.initializedCommonFrame)throw new RangeError('Installed updated common-frame Sphere2 pair required');
 if(v.effectivePoolRadiusRaw!==2200||v.effectiveTargetRadiusRaw<0)throw new RangeError('Unchanged effective pool radius2200 and nonnegative target radius required');
 for(const flag of [v.triggerShapeFlags,v.targetShapeFlags])if(!Number.isInteger(flag)||flag<0||flag>255||(flag&9)!==0)throw new RangeError('Dirty/projection shape flags outside ordinary subset');
 const i64=(n:bigint)=>BigInt.asIntN(64,n),d=(axis:'x'|'y'|'z')=>BigInt((v.poolCenter[axis]-v.targetCenter[axis])|0);
 const radius=BigInt((v.effectivePoolRadiusRaw+v.effectiveTargetRadiusRaw)|0),limit=i64(radius*radius),xz=i64(d('x')**2n+d('z')**2n);
 if(xz<=limit)return{intersects:true,path:'2D' as const};return{intersects:i64(xz+d('y')**2n)<=limit,path:'3D-fallback' as const};
}
export interface NativeS2QueryClock {first:boolean;previousRelativeMs:number;accumulatorMs:number}
export function createNativeS2QueryClock():NativeS2QueryClock{return{first:true,previousRelativeMs:0,accumulatorMs:0};}
/** Only call at the bound hit-component update (missile midpoint or independent
 * pool track clock). Eligible includes source actor/flag/no-override gates. */
export function advanceNativeS2QueryClock(previous:NativeS2QueryClock,kind:NativeS2HitKind,relativeMs:number,eligible:boolean){
 const end=kind==='missile'?858:kind==='pool'?3000:NaN;if(!Number.isInteger(relativeMs)||relativeMs<0||relativeMs>end||!Number.isFinite(end)||typeof eligible!=='boolean')throw new RangeError('Admitted hit-component event clock required');
 integer(previous.previousRelativeMs,'previous');integer(previous.accumulatorMs,'accumulator');if(previous.previousRelativeMs<0||previous.previousRelativeMs>relativeMs||previous.accumulatorMs<0||typeof previous.first!=='boolean')throw new RangeError('Invalid native query state');
 if(!eligible)return{state:{...previous},workerInvoked:false,acceptedFlagReset:false};
 const interval=kind==='missile'?30:500;let accumulator=previous.accumulatorMs,invoke=previous.first;
 if(!previous.first){accumulator=(accumulator+relativeMs-previous.previousRelativeMs)|0;invoke=accumulator>=interval;if(invoke)accumulator=(accumulator-interval)|0;}
 return{state:{first:false,previousRelativeMs:relativeMs,accumulatorMs:accumulator},workerInvoked:invoke,acceptedFlagReset:true};
}
/** Candidate pre-admission repeat rejection. Dictionaries belong to this one
 * hit component. Accepted-dispatch count/time are external, not HP damage count. */
export function nativeS2RepeatRejected(kind:NativeS2HitKind,currentRelativeMs:number,history:{acceptedCount:number;lastAcceptedRelativeMs?:number}){
 integer(currentRelativeMs,'current');integer(history.acceptedCount,'count');if(currentRelativeMs<0||history.acceptedCount<0)throw new RangeError('Nonnegative accepted history required');
 if(history.lastAcceptedRelativeMs!==undefined){integer(history.lastAcceptedRelativeMs,'last');if(((currentRelativeMs-history.lastAcceptedRelativeMs)|0)<=30)return true;}
 if(kind==='missile')return history.acceptedCount>=1;if(kind==='pool')return false;throw new RangeError('Unknown S2 hit component');
}
/** Source SelectMode3 comparator only. Origin is bound attacker0 physical position,
 * not projectile center. Equal distances return0; full tie/selection policy external. */
export function compareNativeS2SelectMode3(origin:NativePoint3DRaw,a:NativePoint3DRaw,b:NativePoint3DRaw){
 point(origin);point(a);point(b);const distance=(p:NativePoint3DRaw)=>BigInt.asIntN(64,BigInt((p.x-origin.x)|0)**2n+BigInt((p.z-origin.z)|0)**2n);const x=distance(a),y=distance(b);return x<y?-1:x>y?1:0;
}
