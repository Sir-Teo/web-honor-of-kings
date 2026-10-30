import {nativeStructurePrepareHeroAttempt,nativeStructureCompleteHeroAttempt,nativeStructureTargetChangeD4False,nativeStructureCounterUpdatePrepared,
  type NativeStructureCounterState} from './native-structure-counter';
import {nativeTowerPublishedCount} from './native-structure-branch';
import {nativeStructureTargetChangeD4True} from './native-structure-counter-mode';

const ADMISSION={originalOrganControllerAndUseParam:true,noReentrantCounterOrContextMutation:true,preparedNativeClockAndContextFlags:true} as const;
export interface BrowserStructureTargetLossInputs {
  oldHandleValid:boolean;dxRaw:number;dzRaw:number;cached730Squared:bigint;
  oldValidControllerState1With3d5False:boolean;oldTargetVisibleToOwner:boolean;
}
/** Caller selects the source mode flag and forceCountOne=false. Current/remembered
 * IDs map its stable units to the source handle-selection roles. Native target
 * acquisition, callback dispatch and current mode inputs remain separate. */
export class BrowserStructureCounter {
  state:NativeStructureCounterState;
  currentTargetId:number|null=null;
  rememberedTargetId:number|null=null;
  currentActorType:number|null=null;
  constructor(preparedConfiguredTimeoutMs:number,readonly contextD4:boolean,readonly resetWhenNoTarget7d:boolean){
    if(typeof contextD4!=='boolean'||typeof resetWhenNoTarget7d!=='boolean')throw new RangeError('Explicit source mode/config flags required');
    if(!Number.isInteger(preparedConfiguredTimeoutMs)||preparedConfiguredTimeoutMs<0||preparedConfiguredTimeoutMs>0xffffffff)throw new RangeError('Configured unsigned32 timeout required');
    this.state={count654:0,last720:0,timeout724:preparedConfiguredTimeoutMs};
  }
  select(targetId:number|null,validActorType:number|null,loss?:BrowserStructureTargetLossInputs){
    if(targetId!==null&&(!Number.isSafeInteger(targetId)||targetId<=0))throw new RangeError('Stable positive browser target ID required');
    if((targetId===null)!==(validActorType===null))throw new RangeError('Explicit valid target/type or null selection required');
    if(this.currentTargetId===targetId&&this.currentActorType===validActorType)return;
    const old=this.currentTargetId;
    if(this.contextD4){
      if(targetId===null&&!loss)throw new RangeError('Explicit true-context target-loss pose/state/visibility required');
      const result=nativeStructureTargetChangeD4True(this.state,{newHandleValid:targetId!==null,newMatchesRemembered:targetId!==null&&targetId===this.rememberedTargetId,
        resetWhenNoTarget7d:this.resetWhenNoTarget7d,...(loss??{oldHandleValid:false,dxRaw:0,dzRaw:0,cached730Squared:0n,
          oldValidControllerState1With3d5False:false,oldTargetVisibleToOwner:true})},{...ADMISSION,contextD4True:true,originalTargetChangeCallback:true,
          originalRememberedHandleEquality:true,ordinaryCommonCellPrimaryPositions:true,actualOrExplicitPreparedCached730:true});
      this.state=result.state;
      if(result.rememberOldTargetBeforeChecks)this.rememberedTargetId=old;
      if(result.clearRememberedTarget658)this.rememberedTargetId=null;
    }else{
      const result=nativeStructureTargetChangeD4False(this.state,validActorType,{...ADMISSION,contextD4False:true,originalTargetChangeCallback:true});
      this.state=result.state;
      if(result.clearRememberedTarget658)this.rememberedTargetId=null;
      else if(result.rememberOldTargetIfNewInvalid&&old!==null)this.rememberedTargetId=old;
    }
    this.currentTargetId=targetId;this.currentActorType=validActorType;
  }
  acceptHero(clockBefore:number,baseAccepted=true,clockAfter=clockBefore){
    if(this.currentTargetId===null||this.currentActorType!==0)throw new RangeError('Valid selected hero required');
    const plan=nativeStructurePrepareHeroAttempt(this.state,{clockBefore,contextD4:this.contextD4,forceCountOne:false,validCurrentType0Target:true},ADMISSION);
    const result=nativeStructureCompleteHeroAttempt(plan,baseAccepted,clockAfter,ADMISSION);this.state=result.state;
    return{accepted:result.accepted,acceptedCountSnapshot:result.useParamD0};
  }
  update(input:Parameters<typeof nativeStructureCounterUpdatePrepared>[1]){
    const result=nativeStructureCounterUpdatePrepared(this.state,input,{...ADMISSION,ordinaryCommonCellPrimaryPositions:true,originalUpdateSelection:true});
    this.state=result.state;if(result.clearRememberedTarget658)this.rememberedTargetId=null;
  }
  publishedMovementCount(){
    return nativeTowerPublishedCount({validSourceOrganAndCountKeyAdmitted:true,validCurrentType0TargetController:this.currentTargetId!==null&&this.currentActorType===0,
      organControllerCount654:this.state.count654});
  }
}
