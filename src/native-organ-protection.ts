/** Conditional organ protection lifecycle stages, before final damage/HP. */
export const NATIVE_ORGAN_PROTECTION_SOURCE={url:'/reference/native-combat/organ-protection-lifecycle.json',sha256:'02f296db951b1afa67c76a7e1d96fa9c4f8d4cf35031182e819a3a9397e40bdf',codeVersion:'12.1.1.6'} as const;
const int=(n:number)=>{if(!Number.isInteger(n)||n< -2147483648||n>2147483647)throw new RangeError('Signed32 protection input required');return n;};
const uint=(n:number)=>{if(!Number.isInteger(n)||n<0||n>0xffffffff)throw new RangeError('Unsigned32 actor/frame input required');return n;};
export interface NativeProtectionActor {actorId:number;camp:1|2;actorType:number;monsterSubtype:number}
export interface NativeProtectionTrackedActor extends NativeProtectionActor {frameStamp:number}
export interface NativeOrganProtectionState {counter6d0:number;tracked:readonly NativeProtectionTrackedActor[]}
export interface NativeOrganProtectionScanAdmission {standardContextAtMostThree:true;completeOpposingPredicateAcceptedList:true;allTrackedHandlesValid:true;actorTypesUnchanged:true;noPoolingOrExternalReset:true;notificationEffectsExcluded:true}
export interface ProtectionTrackingInput{ownerCamp:1|2;ownerActorId:number;frameIndex:number;periodFrames:5|10;accepted:readonly NativeProtectionActor[]}
/** Modulo is source frame index, not milliseconds. Period5/10 is explicitly supplied. */
export function nativeOrganProtectionScanDue(frameIndex:number,ownerActorId:number,periodFrames:5|10){uint(frameIndex);uint(ownerActorId);if(periodFrames!==5&&periodFrames!==10)throw new RangeError('Prepared source scan period5/10 required');return frameIndex%periodFrames===ownerActorId%periodFrames;}
/** Source subtype filter is separate from area admission; all opposing actor
 * categories remain tracked and can consume the single stale-removal budget. */
export function nativeOrganProtectionCounter(counter6d0:number,eventState:0|1|2,actorType:number,monsterSubtype:number){
 int(counter6d0);int(actorType);int(monsterSubtype);if(eventState!==0&&eventState!==1&&eventState!==2)throw new RangeError('Source event state0/1/2 required');
 if(actorType!==1||monsterSubtype!==1||eventState===1)return{counter6d0,boundaryEffects:'none' as const};
 const next=(counter6d0+(eventState===0?1:-1))|0;
 return{counter6d0:next,boundaryEffects:eventState===0&&counter6d0===0?'remove-no-enemy-defense' as const:eventState===2&&next===0?'restore-no-enemy-defense' as const:'none' as const};
}
/** Prepared complete current predicate results; this function does not invent
 * visibility, current radius, physical positions, invalid-handle or nav checks. */
export function nativeOrganProtectionScan(state:NativeOrganProtectionState,input:ProtectionTrackingInput,a:NativeOrganProtectionScanAdmission){
 for(const k of ['standardContextAtMostThree','completeOpposingPredicateAcceptedList','allTrackedHandlesValid','actorTypesUnchanged','noPoolingOrExternalReset','notificationEffectsExcluded']as const)if(a[k]!==true)throw new RangeError('Explicit prepared protection scan admissions required');
 return advanceOrganProtectionTracking(state,input);
}
/** Pure source tracking/counter algorithm for an explicitly supplied list.
 * Reusing it with a browser candidate policy does not establish native view,
 * nav, controller/handle or notification bindings. The native wrapper above
 * retains its stronger admission checks. */
export function advanceOrganProtectionTracking(state:NativeOrganProtectionState,input:ProtectionTrackingInput){
 int(state.counter6d0);if(input.ownerCamp!==1&&input.ownerCamp!==2)throw new RangeError('Ordinary camp1/2 required');
 const opponent=input.ownerCamp===1?2:1;const check=(r:NativeProtectionActor)=>{uint(r.actorId);int(r.actorType);int(r.monsterSubtype);if(r.camp!==opponent)throw new RangeError('Opposing-camp list required');};
 const tracked=state.tracked.map(r=>{check(r);uint(r.frameStamp);return{...r};});const unique=(rows:readonly NativeProtectionActor[])=>{if(new Set(rows.map(r=>r.actorId)).size!==rows.length)throw new RangeError('Unique source actor IDs required');};unique(tracked);unique(input.accepted);input.accepted.forEach(check);
 let counter=state.counter6d0;const events:{actorId:number;state:0|1|2;boundaryEffects:string}[]=[];
 if(!nativeOrganProtectionScanDue(input.frameIndex,input.ownerActorId,input.periodFrames))return{state:{counter6d0:counter,tracked},events,scanned:false};
 for(const actor of input.accepted){const existing=tracked.find(r=>r.actorId===actor.actorId);const eventState=existing?1:0;if(existing){if(existing.actorType!==actor.actorType||existing.monsterSubtype!==actor.monsterSubtype)throw new RangeError('Actor type/subtype mutation excluded');existing.frameStamp=input.frameIndex;}else tracked.push({...actor,frameStamp:input.frameIndex});const r=nativeOrganProtectionCounter(counter,eventState,actor.actorType,actor.monsterSubtype);counter=r.counter6d0;events.push({actorId:actor.actorId,state:eventState,boundaryEffects:r.boundaryEffects});}
 tracked.sort((x,y)=>x.actorId-y.actorId);let stale=-1,oldest=input.frameIndex;for(let i=0;i<tracked.length;i++)if(tracked[i].frameStamp<oldest){oldest=tracked[i].frameStamp;stale=i;}
 if(stale!==-1){const actor=tracked.splice(stale,1)[0];const r=nativeOrganProtectionCounter(counter,2,actor.actorType,actor.monsterSubtype);counter=r.counter6d0;events.push({actorId:actor.actorId,state:2,boundaryEffects:r.boundaryEffects});}
 return{state:{counter6d0:counter,tracked},events,scanned:true};
}
/** Source caller's valid handles/controllers must be resolved before this scalar eligibility. */
export function nativeOrganProtectionAttackerEligible(ownerActorType:number,ownerOrganType:number,attackerActorType:number,attackerMonsterVirtual100:number,validAttackerHandle:boolean){
 for(const n of[ownerActorType,ownerOrganType,attackerActorType,attackerMonsterVirtual100])int(n);if(typeof validAttackerHandle!=='boolean')throw new RangeError('Explicit handle validity required');
 return !(ownerActorType===2&&ownerOrganType===16)&&validAttackerHandle&&(attackerActorType===0||attackerActorType===4||(attackerActorType===1&&attackerMonsterVirtual100===25));
}
export interface NativeOrganProtectionRow {blockAc:number;timeB0:number;blockB4:number;timeB8:number;reduceBc:number;reduceC0:number;noEnemyReduceD8:number;reduceMaxDc:number}
/** Payload15c/18c subset, before the separately recovered reduction fold.
 * Caller resolves attacker eligibility. Out-of-range blockC4 and finalminimum14c are separate. */
export function nativeOrganProtectionPayload(input:{counter6d0:number;payloadF8:number;logicalTimeMs:number;block15c:number;reduction18c:number;row:NativeOrganProtectionRow;attackerEligibilityResolved:boolean},a:{unchangedPreparedRow:true;outOfRangeBlockC4Zero:true;actualCounterAndClockResolved:true}){
 if(a.unchangedPreparedRow!==true||a.outOfRangeBlockC4Zero!==true||a.actualCounterAndClockResolved!==true)throw new RangeError('Explicit source payload stage admissions required');
 int(input.counter6d0);int(input.payloadF8);uint(input.logicalTimeMs);int(input.block15c);int(input.reduction18c);Object.values(input.row).forEach(int);if(input.row.timeB0<0||input.row.timeB8<0)throw new RangeError('Ordinary nonnegative protection deadlines required');if(typeof input.attackerEligibilityResolved!=='boolean')throw new RangeError('Explicit eligibility required');
 let block=input.block15c,reduction=input.reduction18c;if(!input.attackerEligibilityResolved)return{block15c:block,reduction18c:reduction};const row=input.row;
 if(input.payloadF8===0){if(row.timeB0===0||input.logicalTimeMs<=row.timeB0){block=(block+row.blockAc)|0;reduction=(reduction+row.reduceBc)|0;}if(input.counter6d0===0&&(row.timeB8===0||input.logicalTimeMs<=row.timeB8)){block=(block+row.blockB4)|0;reduction=(reduction+row.reduceC0)|0;}}
 if(input.counter6d0===0)reduction=(reduction+row.noEnemyReduceD8)|0;if(row.reduceMaxDc>=1&&reduction>row.reduceMaxDc)reduction=row.reduceMaxDc;return{block15c:block,reduction18c:reduction};
}

/** Complete2fe6190 worker with payload+1e bit6 clear: no data-bag scaling.
 * Positive blocks subtract with signed32 wrap, then clamp to zero. Other
 * flags, intermediate limits and the full final hurt pipeline are separate. */
export const NATIVE_STRUCTURE_FLAT_BLOCK_SOURCE={url:'/reference/native-combat/structure-flat-block.json',sha256:'05aa07618c166c697f9e892c62b778b0f076408870d2d3c6a190adf34a94099b'} as const;
export function nativeOrganProtectionFlatBlockNoScaling(amount:number,block:number){
 int(amount);int(block);return block>0?Math.max(0,(amount-block)|0):amount;
}
