import {nativeArthurChargedDistance31Prepared,type NativeArthurChargedPoint} from './native-arthur-s1-charged';
import type {NativeArthurDirectTickState} from './native-arthur-direct-track-lifecycle';
export {NATIVE_ARTHUR_ULTIMATE_DIRECT_SOURCE} from './native-arthur-ultimate-direct-profile';
export interface NativeArthurUltimateDirectState {rootMs:number;publishedMove9:boolean;publishedDistance10:boolean;tracks:Record<10|14,NativeArthurDirectTickState>}
export interface NativeArthurUltimateDirectInput {rootMs:number;effectiveActionDeltaMs:number;actualMove9Result:boolean;sourcePoint:NativeArthurChargedPoint|null;targetPoint:NativeArthurChargedPoint|null}
export interface NativeArthurUltimateDirectAdmission {
 actualOriginalForwardConditionalPass:true;
 unchangedU1Track10And14TemplatesAndResultFlags:true;
 actualMove9PublishedBeforeConditionalPass:true;
 actualActor0And1HandleResolutionAndCurrentPoints:true;
 validPointsInSamePackedCellOrCommonFrame:true;
 freshStateAndEverySelectedPassNoExternalResetOrResultMutation:true;
 noReentrantCallbacksOrActorMutationBetween10And14:true;
}
const uint=(v:number)=>{if(!Number.isInteger(v)||v<0||v>2147483647)throw new RangeError('Nonnegative signed32 clock required');};
const bool=(v:unknown)=>{if(typeof v!=='boolean')throw new RangeError('Actual native boolean required');};
export function createNativeArthurUltimateDirectState():NativeArthurUltimateDirectState{const t=():NativeArthurDirectTickState=>({current:0,previous:0,starts:0,active:false,finished:false});return{rootMs:0,publishedMove9:false,publishedDistance10:false,tracks:{10:t(),14:t()}};}
/** Lower source-pass seam: incomingDirty is the ACTUAL Action235 value, not a
 * request to resample every frame. Invalid actor lookup consumes Tick10 with no
 * publication. Tick14 body/allocation is not executed: authored request order is
 * returned separately from successful target/child admission. */
export function advanceNativeArthurUltimateDirectPassPrepared(previous:NativeArthurUltimateDirectState,input:NativeArthurUltimateDirectInput,incomingDirty:boolean,a:NativeArthurUltimateDirectAdmission){
 for(const k of ['actualOriginalForwardConditionalPass','unchangedU1Track10And14TemplatesAndResultFlags','actualMove9PublishedBeforeConditionalPass','actualActor0And1HandleResolutionAndCurrentPoints','validPointsInSamePackedCellOrCommonFrame','freshStateAndEverySelectedPassNoExternalResetOrResultMutation','noReentrantCallbacksOrActorMutationBetween10And14']as const)if(a[k]!==true)throw new RangeError('Prepared original U1 direct pass required');
 uint(input.rootMs);uint(previous.rootMs);uint(input.effectiveActionDeltaMs);if(input.rootMs>2000||input.rootMs<previous.rootMs)throw new RangeError('Monotonic clamped U1 root0..2000 required');
 if(input.rootMs<=150&&input.actualMove9Result)throw new RangeError('Actual Move9 cannot publish true before its strict150 entry');
 for(const v of [previous.publishedMove9,previous.publishedDistance10,input.actualMove9Result,incomingDirty])bool(v);
 const state:NativeArthurUltimateDirectState={rootMs:input.rootMs,publishedMove9:input.actualMove9Result,publishedDistance10:previous.publishedDistance10,tracks:{...previous.tracks}};
 let dirty=incomingDirty;let distancePublication:boolean|null=null;let conditionalTick14Delivered=false;
 const entered:Array<10|14>=[];
 for(const track of[10,14]as const){const t={...previous.tracks[track]};state.tracks[track]=t;uint(t.current);uint(t.previous);if((t.starts!==0&&t.starts!==1)||typeof t.active!=='boolean'||typeof t.finished!=='boolean'||(t.active&&t.finished)||(t.starts===0&&(t.active||t.finished||t.current!==0||t.previous!==0)))throw new RangeError('Ordinary U1 Tick state required');if(t.finished)continue;
  const predicate=track===10?state.publishedMove9:state.publishedDistance10;
  if(!t.active&&t.starts===0&&dirty&&predicate){t.active=true;t.starts=1;t.current=0;t.previous=0;}
  if(!t.active)continue;t.previous=t.current;t.current+=input.effectiveActionDeltaMs;uint(t.current);if(t.current<=0)continue;
  entered.push(track);t.active=false;t.finished=true;
  if(track===10){if(input.sourcePoint!==null&&input.targetPoint!==null){const value=nativeArthurChargedDistance31Prepared(input.sourcePoint,input.targetPoint,{validResolvedSourceAndTargetHandles:true,samePackedCellOrBothCommonFrame:true,noTemplateOrParameterOverride:true});distancePublication=value;if(value!==state.publishedDistance10)dirty=true;state.publishedDistance10=value;}}
  else conditionalTick14Delivered=true;
 }
 return{state,entered,distancePublication,distance10Result:state.publishedDistance10,conditionalTick14Delivered,authoredTargetCombines:conditionalTick14Delivered?[166300,166130]as const:[]as const,dirtyAfterPass:false as const};
}
/** Fresh coherent selected graph: original setter marks235 when Move9 changes
 * value (valid/special flags unchanged). Other ordinary-track dirty changes
 * cannot unlock10 while9false or after its one-shot consumption. No skipped
 * selected pass, seeded true result, external table mutation or cancellation. */
export function advanceNativeArthurUltimateDirectPrepared(previous:NativeArthurUltimateDirectState,input:NativeArthurUltimateDirectInput,a:NativeArthurUltimateDirectAdmission){return advanceNativeArthurUltimateDirectPassPrepared(previous,input,previous.publishedMove9!==input.actualMove9Result,a);}
/** Actual delivered14 is authorized by retained10 and its own Tick lifecycle.
 * Current9 is not a new gate: pending10 can finish after9 becomes false.
 * This exposes authored requests only; target/buff admission stays external. */
export function nativeArthurUltimateDeliveredDirectRequestsPrepared(distance10Result:boolean,conditionalTick14Delivered:boolean,actualSourceTrack10And14Delivery:true){
 bool(distance10Result);bool(conditionalTick14Delivered);if(actualSourceTrack10And14Delivery!==true)throw new RangeError('Actual source conditional delivery required');
 if(conditionalTick14Delivered&&!distance10Result)throw new RangeError('Delivered14 requires retained true distance10');
 return conditionalTick14Delivered?[166300,166130]as const:[]as const;
}
