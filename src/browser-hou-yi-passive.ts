import {createNativeHouYiPassivePreparedState,nativeHouYiPassiveAcceptMainHitPrepared,nativeHouYiPassivePreparedSnapshot,
  nativeHouYiPassiveSetActionCurrentPrepared,nativeHouYiPassiveCompleteDeferredStopPrepared,type NativeHouYiPassiveHitContract} from './native-hou-yi-passive-state';
import {nativeHouYiPassiveInitialClockPrepared,nativeHouYiPassiveUnitClockStepPrepared} from './native-hou-yi-passive-clock';
export type BrowserHouYiHitProducer=NativeHouYiPassiveHitContract['producer'];
const CLOCK={freshActionResetAndNoLaterRateWriterAdmitted:true,selectedLiteralBuffAndOrdinaryEnabledUnpausedAdmitted:true,
  noReentrantOrExtraManagerPassAdmitted:true,resetRate:{numerator:1n,denominator:1n}} as const;
/** Practice chooses buff-before-input, hit-stage installation and an end-of-
 * projectile-pass stop drain. These phases are not whole native scheduling.
 * Zero-pass hits defer their whole registration to the next positive pass;
 * native zero-time registered contexts/pending event entry remain unported. */
export class BrowserHouYiPassive {
  state=createNativeHouYiPassivePreparedState();
  pendingZeroPassHits:BrowserHouYiHitProducer[]=[];
  snapshot(){return nativeHouYiPassivePreparedSnapshot(this.state);}
  accept(producer:BrowserHouYiHitProducer,frameDeltaMs:number){
    const initial=nativeHouYiPassiveInitialClockPrepared(frameDeltaMs,CLOCK);
    if(!initial.stateAdapterReady){this.pendingZeroPassHits.push(producer);return;}
    this.state=nativeHouYiPassiveAcceptMainHitPrepared(this.state,{producer,installedActionCurrentMs:initial.installedActionCurrentMs,
      successfulOrdinarySelfAdmission:true,sourceLiteralDefaults:true,noReferenceOverrides:true,synchronousOldAttackSpeedStopDepth0:true,noReentrantCallbacks:true}).state;
  }
  advance(deltaMs:number){
    this.drain();
    for(const effect of [...this.state.effects]){
      const step=nativeHouYiPassiveUnitClockStepPrepared(effect.actionCurrentMs,deltaMs,effect.combineId,CLOCK);
      this.state=nativeHouYiPassiveSetActionCurrentPrepared(this.state,effect.id,step.requestedCurrentMs);
    }
    if(deltaMs>0){const pending=this.pendingZeroPassHits;this.pendingZeroPassHits=[];for(const producer of pending)this.accept(producer,deltaMs);}
  }
  drain(){for(const id of this.snapshot().pendingStopEffectIds)this.state=nativeHouYiPassiveCompleteDeferredStopPrepared(this.state,id);}
  presentation(){const layer=this.state.effects.find(e=>e.combineId===169920);return{...this.snapshot(),stackSeconds:layer?Math.max(Number.EPSILON,(3000-layer.actionCurrentMs)/1000):0};}
}
