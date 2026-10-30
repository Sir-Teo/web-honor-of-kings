/** Prepared original bTowerWarmerAlways=true target-change branch, separate from full mode/target dispatch. */
import type { NativeStructureCounterAdmission, NativeStructureCounterState } from './native-structure-counter';
export { NATIVE_STRUCTURE_COUNTER_MODE_SOURCE, NATIVE_STRUCTURE_WARMER_BY_MAP, NATIVE_STRUCTURE_TARGET_FORBID_RESET_BY_CFG } from './native-structure-counter-mode-profile';
const i32=(v:number)=>{if(!Number.isInteger(v)||v< -2147483648||v>2147483647)throw new RangeError('Expected signed32');return v;};
const u32=(v:number)=>{if(!Number.isInteger(v)||v<0||v>4294967295)throw new RangeError('Expected unsigned32');return v;};
export function nativeStructureTargetChangeD4True(state:NativeStructureCounterState,input:{newHandleValid:boolean;newMatchesRemembered:boolean;oldHandleValid:boolean;resetWhenNoTarget7d:boolean;dxRaw:number;dzRaw:number;cached730Squared:bigint;oldValidControllerState1With3d5False:boolean;oldTargetVisibleToOwner:boolean},g:NativeStructureCounterAdmission & {contextD4True:true;originalTargetChangeCallback:true;originalRememberedHandleEquality:true;ordinaryCommonCellPrimaryPositions:true;actualOrExplicitPreparedCached730:true}) {
 if(g.originalOrganControllerAndUseParam!==true||g.noReentrantCounterOrContextMutation!==true||g.preparedNativeClockAndContextFlags!==true||g.contextD4True!==true||g.originalTargetChangeCallback!==true||g.originalRememberedHandleEquality!==true||g.ordinaryCommonCellPrimaryPositions!==true||g.actualOrExplicitPreparedCached730!==true)throw new RangeError('Unadmitted true-context target change');
 for(const x of[input.newHandleValid,input.newMatchesRemembered,input.oldHandleValid,input.resetWhenNoTarget7d,input.oldValidControllerState1With3d5False,input.oldTargetVisibleToOwner])if(typeof x!=='boolean')throw new RangeError('Expected prepared native predicate');
 if(!input.newHandleValid&&input.newMatchesRemembered)throw new RangeError('Invalid new handle cannot equal valid remembered handle');
 const before={count654:i32(state.count654),last720:u32(state.last720),timeout724:u32(state.timeout724)};
 const dx=BigInt(i32(input.dxRaw)),dz=BigInt(i32(input.dzRaw));
 if(typeof input.cached730Squared!=='bigint'||BigInt.asIntN(64,input.cached730Squared)!==input.cached730Squared)throw new RangeError('Expected actual/prepared signed64 cache730');
 const distanceSquared=BigInt.asIntN(64,dx*dx+dz*dz);
 const reset=input.newHandleValid ? !input.newMatchesRemembered : input.resetWhenNoTarget7d||!input.oldHandleValid||distanceSquared>=input.cached730Squared||input.oldValidControllerState1With3d5False||!input.oldTargetVisibleToOwner;
 return {state:reset?{...before,count654:0}:before,clearRememberedTarget658:reset,rememberOldTargetBeforeChecks:!input.newHandleValid,countChangedNotification:reset&&before.count654!==0,targetChangedEvent:input.newHandleValid&&!input.newMatchesRemembered};
}
