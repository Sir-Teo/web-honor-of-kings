import {BROWSER_RECOVERY_PROFILE as P} from './browser-recovery-profile';
import {nativeRecoveryPeriodicStepPrepared,nativeRecoveryHealthBaselinePrepared,nativeRecoveryCooldownStepPrepared,type NativeRecoveryPeriodicState} from './native-recovery-timing';
import {nativeRecoveryManaRequestPrepared} from './native-recovery-mana';
import {nativeArthurU1DefaultCdStartRequestPrepared} from './native-arthur-u1-cd-trigger';
import {nativeArthurCdStartArithmeticPrepared} from './native-arthur-cd-start-arithmetic';

export interface BrowserRecoveryOwner{maximumHp:number;currentMana:number;maximumMana:number;resourceKind:number}
export interface BrowserRecoveryHost{
 /** Returns only the admitted live owner generation. */
 getOwner(lifeId:string):BrowserRecoveryOwner|null;
 heal(lifeId:string,request:{amount:number;phase:0|1;actionMs:number}):void;
 restoreMana(lifeId:string,request:{desiredMana:number;phase:0|1;actionMs:number}):void;
}
type Root={ownerLifeId:string;localMs:number;entered:boolean};
type Effect={ownerLifeId:string;localMs:number;entered:boolean;health:NativeRecoveryPeriodicState;mana:NativeRecoveryPeriodicState};
const ms=(n:number)=>{if(!Number.isInteger(n)||n<0||n>2147483647)throw new RangeError('Nonnegative integer Recovery clock required');return n;};
const manaGuard={actualFunction58AndLiteralParameters:true,validTargetAndResourceHandles:true,noOtherAmountTermsOrParameterOverrides:true,neutralEnergyPreSetterHooks:true}as const;

/** Source-bound literal90003 actions with explicit browser delivery policies.
 * Children are deferred, cooldown uses Actor time, and each periodic track has
 * its own accumulator. Native slot-install/interrupt/output hooks are separate. */
export class BrowserRecovery{
 private root:Root|null=null;
 private effect:Effect|null=null;
 private cooldown={remainingMs:0,ready:true};
 private diagnostics={accepted:0,cooldownStarts:0,healthRequests:0,manaRequests:0,completedEffects:0,cancelled:0,damageInterrupts:0};
 constructor(readonly selection:{skillId:90003;logicSlot:5;configuredCooldownMs:60000}){
  if(selection.skillId!==P.skillId||selection.logicSlot!==P.logicSlot||selection.configuredCooldownMs!==P.configuredCooldownMs)throw new RangeError('Prepared PVP16 Recovery90003 selection required');
 }
 get canCast(){return this.root===null&&this.cooldown.ready;}
 accept(ownerLifeId:string){
  if(!ownerLifeId)throw new RangeError('Stable Recovery owner generation required');
  if(!this.canCast)return false;
  this.root={ownerLifeId,localMs:0,entered:false};this.diagnostics.accepted++;return true;
 }
 private dispatch(effect:Effect,channel:'health'|'mana',phase:0|1,host:BrowserRecoveryHost){
  const owner=host.getOwner(effect.ownerLifeId);if(!owner)return;
  if(channel==='health'){
   const amount=nativeRecoveryHealthBaselinePrepared(owner.maximumHp,P.health.mode,P.health.amount,true);
   host.heal(effect.ownerLifeId,{amount,phase,actionMs:effect.localMs});this.diagnostics.healthRequests++;
  }else{
   const request=nativeRecoveryManaRequestPrepared({currentMana:owner.currentMana,maximumMana:owner.maximumMana,
    calculationType:P.mana.mode,amount:P.mana.amount,phase,resourceKind:owner.resourceKind,resolvedConfigKind:P.mana.configuredResourceKind},manaGuard);
   if(request){host.restoreMana(effect.ownerLifeId,{desiredMana:request.desiredMana,phase,actionMs:effect.localMs});this.diagnostics.manaRequests++;}
  }
 }
 advanceActions(deltaMs:number,host:BrowserRecoveryHost){
  ms(deltaMs);const previousEffect=this.effect;
  if(this.root){
   const root=this.root;
   if(!host.getOwner(root.ownerLifeId))this.cancelForLife(root.ownerLifeId);
   else{
    const requested=ms(root.localMs+deltaMs);root.localMs=Math.min(P.rootDurationMs,requested);
    if(!root.entered&&root.localMs>0){
     root.entered=true;
     // Both authored Tick0 tracks are ordinary enabled tracks. Context-slot5
     // and omitted CD-event defaults select the shared cached-CD start worker.
     const request=nativeArthurU1DefaultCdStartRequestPrepared({contextSlotC8:this.selection.logicSlot,contextGenerationValid:true,slotGenerationValid:true,slotReady:this.cooldown.ready},true)!;
     const started=nativeArthurCdStartArithmeticPrepared({cache:this.selection.configuredCooldownMs,ratio:request.ratioW2,elapsed:request.elapsedW3,override:request.overrideW4});
     this.cooldown={remainingMs:started.remaining,ready:started.ready};this.diagnostics.cooldownStarts++;
     this.effect={ownerLifeId:root.ownerLifeId,localMs:0,entered:false,health:{previousRelativeMs:0,accumulatorMs:0},mana:{previousRelativeMs:0,accumulatorMs:0}};
    }
    if(requested>P.rootDurationMs)this.root=null;
   }
  }
  // No immediate execution is requested by combine90019. Births above cannot
  // consume this pass a second time; replacement makes the old context inert.
  if(!previousEffect||this.effect!==previousEffect)return;
  const effect=previousEffect;
  if(!host.getOwner(effect.ownerLifeId)){this.cancelForLife(effect.ownerLifeId);return;}
  const requested=ms(effect.localMs+deltaMs);effect.localMs=Math.min(P.effectDurationMs,requested);
  const entering=!effect.entered&&effect.localMs>0;
  if(entering)effect.entered=true;
  // The internal4983ms event end is inclusive. Crossing it leaves before
  // ordinary Update; the whole5000ms Action clamp does not extend this window.
  if(effect.entered){
   for(const channel of ['health','mana']as const){
    if(entering)this.dispatch(effect,channel,0,host);
    if(effect.localMs<=P.periodicEndMs){
     const step=nativeRecoveryPeriodicStepPrepared(effect[channel],effect.localMs,true);effect[channel]=step.state;
     if(step.dispatchPhase1)this.dispatch(effect,channel,1,host);
    }
   }
  }
  if(requested>P.effectDurationMs){this.effect=null;this.diagnostics.completedEffects++;}
 }
 advanceActors(deltaMs:number){this.cooldown=nativeRecoveryCooldownStepPrepared(this.cooldown,ms(deltaMs),true);}
 /** The caller has admitted the native clear-rule consumer. It removes the
  * matching Buff context only; the accepted root and cooldown remain live. */
 clearEffectForDamage(ownerLifeId:string){
  if(this.effect?.ownerLifeId!==ownerLifeId)return false;
  this.effect=null;this.diagnostics.damageInterrupts++;return true;
 }
 cancelForLife(ownerLifeId:string){
  const active=this.root?.ownerLifeId===ownerLifeId||this.effect?.ownerLifeId===ownerLifeId;
  if(this.root?.ownerLifeId===ownerLifeId)this.root=null;
  if(this.effect?.ownerLifeId===ownerLifeId)this.effect=null;
  if(active)this.diagnostics.cancelled++;
 }
 inspect(){return{...this.diagnostics,skillId:P.skillId,logicSlot:P.logicSlot,cooldownMs:this.cooldown.remainingMs,ready:this.canCast,
  rootMs:this.root?.localMs??null,effectMs:this.effect?.localMs??null,ownerLifeId:this.effect?.ownerLifeId??this.root?.ownerLifeId??null,
  periodicEndMs:P.periodicEndMs,healthPeriodic:this.effect?{...this.effect.health}:null,manaPeriodic:this.effect?{...this.effect.mana}:null,
  policy:P.policy};}
}
