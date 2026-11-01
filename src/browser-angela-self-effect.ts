import {nativeAngelaRSelfEffectStartupPrepared} from './native-angela-r-self-effect-startup';
import {nativeAngelaRShieldBaselinePrepared} from './native-angela-r-shield-amount';
import {nativeSuperArmorControlPrepared} from './native-superarmor-control';
import {BROWSER_ANGELA_SELF_EFFECT_PROFILE as P,BROWSER_ANGELA_CONTROL_ROWS as ROWS} from './browser-angela-self-effect-profile';

/** Selected fresh child inside an existing Action snapshot. Its caller owns
 * shared pre/post drains and must not revisit a just-born child that pass. */
export class BrowserAngelaSelfEffect {
 private requestedMs=0;
 private entered=false;
 private stopReason:'expired'|'shield-depleted'|'owner-loss'|null=null;
 private stopped=false;
 private shield=0;
 private initialShield=0;
 private amountRank=0;
 private amountAp=0;
 readonly ownerLifeId:string;
 constructor(input:{ownerLifeId:string;freshRootCurrentMs:number;fullFrameDeltaMs:number;rank:number;effectiveAp:number}){
  if(!input.ownerLifeId)throw new RangeError('Stable effect owner life required');this.ownerLifeId=input.ownerLifeId;
  const entry=nativeAngelaRSelfEffectStartupPrepared({...input,validBuffActionHandle:true,levelD73Byte:0},
   {freshPreviousZeroUnchangedOrdinaryRootTrack5:true,successfulSelected142310ContextRequest:true,unitRate3300ChildAndNonmutatingCallbacks:true,actualFrameSynchr58Input:true});
  if(!entry.effectContextRequested)throw new RangeError('Self-hit must enter before child birth');
  this.advanceAction(entry.initialDeltaMs,{rank:input.rank,effectiveAp:input.effectiveAp});
 }
 advanceAction(deltaMs:number,amountInput?:{rank:number;effectiveAp:number}){
  if(!Number.isInteger(deltaMs)||deltaMs<0||deltaMs>1000)throw new RangeError('Prepared Action integer interval required');
  if(this.stopped||this.stopReason)return;
  const nextMs=this.requestedMs+deltaMs;
  if(!this.entered&&nextMs>0){
   if(!amountInput)throw new RangeError('Current amount provider required at first effect entry');
   const {rank,effectiveAp:ap}=amountInput;
   this.shield=this.initialShield=nativeAngelaRShieldBaselinePrepared(rank,ap,{actualOriginatingSlot3RankAndUnchanged142310Row:true,
    suppliedEffectiveApSnapshotFromSelectedNativeProvider:true,ordinarySingleLayerNoDynamicParameterOverrides:true,
    neutralPacketFactorsAndZeroShieldPropertyContribution:true,emptyReductionCollectionAndZeroPackedSourceWords:true});
   this.amountRank=rank;this.amountAp=ap;this.entered=true;
  }
  this.requestedMs=nextMs;
  if(this.requestedMs>P.durationMs)this.stopReason='expired';
 }
 /** Existing Game HP adapter can supply fractional numeric damage. Integer
  * source fixtures establish the exhaustion boundary; full hurt is separate. */
 absorb(incoming:number){
  if(!Number.isFinite(incoming)||incoming<=0||this.stopped||this.shield<=0)return 0;
  const absorbed=Math.min(this.shield,incoming);this.shield-=absorbed;
  if(this.shield<=0&&!this.stopReason)this.stopReason='shield-depleted';return absorbed;
 }
 requestOwnerLoss(){if(!this.stopped)this.stopReason='owner-loss';}
 drainStop(){if(!this.stopReason||this.stopped)return null;this.stopped=true;this.shield=0;return this.stopReason;}
 blocksControl(combineId?:number){
  const row=combineId===undefined?{effectType:2,ignoreImmuneMask:0}:(ROWS as Readonly<Record<number,{effectType:number;ignoreImmuneMask:number}>>)[combineId];
  if(!row)return false;
  return nativeSuperArmorControlPrepared({candidateContextValid:true,useContextValid:true,rowPresent:true,holderValid:true,
   kind3Count:this.entered&&!this.stopped?P.kind3Count:0,...row,sourceExemptionApplies:false,otherImmunityPoliciesNeutral:true})!.blockedByKind3;
 }
 inspect(){return{ownerLifeId:this.ownerLifeId,remainingActionMs:P.durationMs-Math.min(this.requestedMs,P.durationMs),requestedActionMs:this.requestedMs,
  entered:this.entered,stopQueued:!!this.stopReason&&!this.stopped,stopped:this.stopped,stopReason:this.stopReason,
  remainingShield:this.shield,initialShield:this.initialShield,amountRank:this.amountRank,effectiveApSnapshot:this.amountAp,kind3Count:this.entered&&!this.stopped?1:0};}
}
