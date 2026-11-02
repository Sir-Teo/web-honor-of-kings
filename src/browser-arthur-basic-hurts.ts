import {NATIVE_ARTHUR_BASIC,nativeArthurBasicHurtStartupPrepared,nativeArthurBasicHurtTickPrepared} from './native-arthur-basic';
import {nativeArthurRule3ReadmissionPrepared} from './native-arthur-primary-readmission';
import type {NativePreparedPhysicalLifestealSnapshot} from './native-physical-lifesteal';
import type {NativePreparedCriticalSnapshot} from './native-critical-hit';

export interface BrowserArthurBasicHurtRequest{source:number;target:number;sourceLife:string;targetLife:string;amount:number;critical?:NativePreparedCriticalSnapshot;lifesteal?:NativePreparedPhysicalLifestealSnapshot}
interface Action extends BrowserArthurBasicHurtRequest{
  actionId:number;actionMs:number;consumed:boolean;contextActive:boolean;stopRequested:boolean;
}
export type BrowserArthurBasicHurtTick=Readonly<Action>;
const admission={originalTargetBuffListAndSourceGetter:true,originalRule3ResolvedMaxOneAndStopFlagFalse:true,
  originalEmptyOriginatorFilter:true,noReentrantCallbacksDuringAdmission:true} as const;
const delta=(n:number)=>{if(!Number.isInteger(n)||n<0||n>1000)throw new RangeError('Bounded integer Action delta required');};

/** Selected166000 unit-rate target contexts. Requests are non-immediate;
 * callers advance the old snapshot before producing new requests, then drain
 * queued stops at their shared boundary. Query-time amount/life identities and
 * actual context validity are Game policies, not native snapshot observations. */
export class BrowserArthurBasicHurts{
  private actions:Action[]=[];
  private nextId=1;
  private busy=false;
  private counts={hurtRequests:0,hurtReplacements:0,hurtExpired:0,hurtOwnerLoss:0};
  request(request:BrowserArthurBasicHurtRequest){
    if(this.busy)throw Error('Reentrant basic hurt request is outside this composition');
    for(const id of [request.source,request.target])if(!Number.isSafeInteger(id)||id<1||id>0xffffffff)throw RangeError('Stable positive uint32 actor ID required');
    if(typeof request.sourceLife!=='string'||!request.sourceLife||typeof request.targetLife!=='string'||!request.targetLife||!Number.isInteger(request.amount)||request.amount<0||request.amount>2147483647)throw RangeError('Stable lives and nonnegative signed32 amount required');
    nativeArthurBasicHurtStartupPrepared(true,true);
    const previous=this.actions.filter(a=>a.target===request.target);
    const plan=nativeArthurRule3ReadmissionPrepared(166000,previous.map(a=>({combineId:166000,
      contextGenerationValid:a.targetLife===request.targetLife,actionHandleValid:a.contextActive,actionEnded231:false,
      alreadyStopped76:a.stopRequested,overlayCount:1})),admission);
    for(const index of plan.stopIndicesInSourceOrder){this.stop(previous[index]);this.counts.hurtReplacements++;}
    const action:Action={...request,actionId:this.nextId++,actionMs:0,consumed:false,contextActive:true,stopRequested:false};
    this.actions.push(action);this.counts.hurtRequests++;return action.actionId;
  }
  private stop(action:Action){action.contextActive=false;action.stopRequested=true;}
  advance(deltaMs:number,valid:(action:BrowserArthurBasicHurtTick)=>boolean):BrowserArthurBasicHurtTick[]{
    delta(deltaMs);if(this.busy)throw Error('Reentrant basic hurt snapshot is outside this composition');
    const events:BrowserArthurBasicHurtTick[]=[];this.busy=true;
    try{for(const action of this.actions){
      if(!action.contextActive)continue;
      if(!valid(action)){this.stop(action);this.counts.hurtOwnerLoss++;continue;}
      const requested=action.actionMs+deltaMs;action.actionMs=Math.min(requested,NATIVE_ARTHUR_BASIC.primaryDeclaredMs);
      if(nativeArthurBasicHurtTickPrepared(action.actionMs,action.consumed,true)){action.consumed=true;events.push({...action});}
      if(requested>NATIVE_ARTHUR_BASIC.primaryDeclaredMs){this.stop(action);this.counts.hurtExpired++;}
    }}finally{this.busy=false;}
    return events;
  }
  flushStops(){
    if(this.busy)throw Error('Stop drain must be outside the basic snapshot');
    let retained=0;for(const action of this.actions)if(!action.stopRequested)this.actions[retained++]=action;
    this.actions.length=retained;
  }
  removeTarget(target:number){if(this.busy)throw Error('Target cleanup must be outside the basic snapshot');for(const a of this.actions)if(a.target===target)this.stop(a);}
  reset(){if(this.busy)throw Error('Reset must be outside the basic snapshot');this.actions=[];}
  actionActive(actionId:number){return this.actions.some(a=>a.actionId===actionId&&a.contextActive&&!a.stopRequested);}
  inspect(){return this.actions.map(a=>({...a}));}
  presentation(){return{...this.counts,pendingHurts:this.actions.filter(a=>a.contextActive&&!a.consumed).length,
    activeHurtContexts:this.actions.filter(a=>a.contextActive).length};}
}
