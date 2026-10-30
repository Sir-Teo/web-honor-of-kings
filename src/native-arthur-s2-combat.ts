import type {NativePoint3DRaw} from './native-projectile-collision-3d';
export const NATIVE_ARTHUR_S2_COMBAT_SOURCE={proofUrl:'/reference/native-combat/arthur-s2-combat.json',proofSha256:'417ecd396c0b2d3a79bd160f1cedb2bce3dc75ab0807e3394bcabbac1fa69cdf',skillId:16620,effectCombineId:166250,hurtCombineId:166200,secondaryCombineId:166130,effectActionMs:5000,queryIntervalMs:100,perTargetIntervalMs:900,perTargetAcceptedLimit:32,candidateBudget:32,radiusRaw:3500,dimension:'3D'} as const;
function i32(n:number,label:string){if(!Number.isInteger(n)||n< -2147483648||n>2147483647)throw new RangeError(`${label} must be signed32`);return n;}
/** Original ordinary physical HURT166200. Effective originating native slot rank
 * and physical attack snapshot are supplied; no armor/crit/output/secondary mark.
 */
export function nativeArthurSpinBaseline(resolvedNativeGrowthLevel:number,physicalAttackSnapshot:number){
 i32(resolvedNativeGrowthLevel,'resolved growth level');if(resolvedNativeGrowthLevel<1)throw new RangeError('Positive resolved native growth level required');
 const flat=(145+Math.imul(18,resolvedNativeGrowthLevel-1))|0;
 return Number(BigInt.asIntN(32,BigInt(flat)+BigInt(i32(physicalAttackSnapshot,'physical attack snapshot'))*8000n/10000n));
}
export interface NativeArthurSpinQueryClock {first:boolean;previousRelativeMs:number;accumulatorMs:number}
export function createNativeArthurSpinQueryClock():NativeArthurSpinQueryClock{return {first:true,previousRelativeMs:0,accumulatorMs:0};}
/** Hit-component update only. First eligible call queries immediately. Worker
 * invocation is not a selected candidate, accepted dispatch or HP damage. */
export function advanceNativeArthurSpinQueryClock(previous:NativeArthurSpinQueryClock,relativeMs:number,eligible:boolean){
 i32(relativeMs,'relative time');if(relativeMs<0||relativeMs>5000||typeof eligible!=='boolean'||typeof previous.first!=='boolean'||!Number.isInteger(previous.accumulatorMs)||previous.accumulatorMs<0||!Number.isInteger(previous.previousRelativeMs)||previous.previousRelativeMs<0||previous.previousRelativeMs>relativeMs)throw new RangeError('Admitted component-local5000ms clock required');
 if(!eligible)return {state:{...previous},workerInvoked:false,acceptedFlagReset:false};
 let accumulator=previous.accumulatorMs,invoke=previous.first;
 if(!previous.first){accumulator=(accumulator+relativeMs-previous.previousRelativeMs)|0;invoke=accumulator>=100;if(invoke)accumulator=(accumulator-100)|0;}
 return {state:{first:false,previousRelativeMs:relativeMs,accumulatorMs:accumulator},workerInvoked:invoke,acceptedFlagReset:true};
}
export function nativeArthurSpinRepeatRejected(relativeMs:number,history:{acceptedCount:number;lastAcceptedRelativeMs?:number}){
 i32(relativeMs,'relative time');i32(history.acceptedCount,'accepted count');if(relativeMs<0||relativeMs>5000||history.acceptedCount<0)throw new RangeError('Admitted native component accepted history required');
 if(history.lastAcceptedRelativeMs!==undefined){i32(history.lastAcceptedRelativeMs,'last accepted');if(history.lastAcceptedRelativeMs<0||history.lastAcceptedRelativeMs>relativeMs)throw new RangeError('Monotone accepted history required');if(((relativeMs-history.lastAcceptedRelativeMs)|0)<=900)return true;}
 return history.acceptedCount>=32;
}
export interface NativeArthurSpinEffectState {query:NativeArthurSpinQueryClock;requestedActionMs:number;ended:boolean}
export function createNativeArthurSpinEffect():NativeArthurSpinEffectState{return {query:createNativeArthurSpinQueryClock(),requestedActionMs:0,ended:false};}
/** Own S2E5 action clock: ordinary crossing first updates at clamped5000 then
 * stops. If a prior frame was exactly5000, crossing still updates at5000 with
 * zero delta; cadence may consume one backlog interval before stop.
 * No cast-to-self-effect startup time or battle cadence is inferred. */
export function advanceNativeArthurSpinEffect(state:NativeArthurSpinEffectState,requestedActionMs:number,eligible:boolean,ordinaryUnchangedActionAndQueryClock:true){
 if(ordinaryUnchangedActionAndQueryClock!==true||!Number.isSafeInteger(requestedActionMs)||requestedActionMs<state.requestedActionMs||requestedActionMs<0)throw new RangeError('Ordinary caller-owned monotone action clock required');
 if(state.ended)return {state:{...state},queryRelativeMs:null,workerInvoked:false};
 const now=Math.min(requestedActionMs,5000),q=advanceNativeArthurSpinQueryClock(state.query,now,eligible);
 return {state:{query:q.state,requestedActionMs,ended:requestedActionMs>5000},queryRelativeMs:now,workerInvoked:q.workerInvoked};
}
export interface NativeArthurSpinSpherePair {
 triggerCenter:NativePoint3DRaw;targetCenter:NativePoint3DRaw;
 effectiveTriggerRadiusRaw:3500;effectiveTargetRadiusRaw:number;
 installedTriggerKind:2;installedTargetKind:2;triggerShapeFlags:number;targetShapeFlags:number;
 alreadyUpdatedGeometry:true;initializedCommonFrame:true;
}
/** Configured shape alone is not installed geometry. Direct native Sphere3D,
 * preserving signed32 differences and signed64 sum wrapping. */
export function nativeArthurSpinSphere3D(v:NativeArthurSpinSpherePair){
 for(const p of [v.triggerCenter,v.targetCenter])for(const k of ['x','y','z'] as const)i32(p[k],k);
 if(v.effectiveTriggerRadiusRaw!==3500||i32(v.effectiveTargetRadiusRaw,'target radius')<0||v.installedTriggerKind!==2||v.installedTargetKind!==2||v.alreadyUpdatedGeometry!==true||v.initializedCommonFrame!==true)throw new RangeError('Installed updated unchanged common-frame Sphere2 pair required');
 for(const flag of [v.triggerShapeFlags,v.targetShapeFlags])if(!Number.isInteger(flag)||flag<0||flag>255||(flag&9)!==0)throw new RangeError('Dirty/projection flags outside admitted subset');
 const sum=BigInt((v.effectiveTriggerRadiusRaw+v.effectiveTargetRadiusRaw)|0),d=(k:'x'|'y'|'z')=>BigInt((v.triggerCenter[k]-v.targetCenter[k])|0);
 return BigInt.asIntN(64,d('x')**2n+d('y')**2n+d('z')**2n)<=BigInt.asIntN(64,sum*sum);
}
/** Category/default subset only; current native state/selection/geometry remain
 * admissions. Enemy alive nonself ordinary Hero0 or lane Monster1 subtype1 pass;
 * normal Organ2 is excluded by authored bFileterOrgan. */
export function nativeArthurSpinOrdinaryRole(nativeActorType:0|1|2,admission:{enemyAliveNonself:true;noSpecialOrOtherTargetStateFilter:true;ordinaryMonsterSubtype1?:true;normalOrgan?:true}){
 if(admission.enemyAliveNonself!==true||admission.noSpecialOrOtherTargetStateFilter!==true)throw new RangeError('Ordinary target state admission required');
 if(nativeActorType===0)return true;if(nativeActorType===1&&admission.ordinaryMonsterSubtype1===true)return true;if(nativeActorType===2&&admission.normalOrgan===true)return false;throw new RangeError('Outside admitted ordinary categories');
}
export const NATIVE_ARTHUR_SPIN_SECONDARY={combineId:166130,functionType:29,markId:16610,addsMark:false,directHurt:false,qualification:'TRIGGERMARK on existing candidate/originator-keyed16610. Absent mark can be an explicit practice admission; present mark P5 effects are separate.'} as const;
