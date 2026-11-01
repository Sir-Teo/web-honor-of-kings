import {nativeArthurS2Lifecycle} from './native-arthur-s2-lifecycle';
import {nativeChildActionSchedule} from './native-child-action-schedule';
import {nativeArthurOrdinaryBuffStartupPrepared} from './native-arthur-cross-family-order';

const P = nativeArthurS2Lifecycle({ordinary16600SourceContextAdmitted:true,unchangedRootAndChildProgramsAdmitted:true,registeredMecanimWrapperRouteAdmitted:true});
interface Cast {id:number;source:number;life:string;rootMs:number;rootEnded:boolean;childMs:number|null;animationToken?:number;animationReleased:boolean}
export interface BrowserArthurSpinHost {
  ownerValid(source:number,life:string):boolean;
  playAnimation(source:number):number;
  releaseAnimation(source:number,token:number):void;
  requestEffect(source:number,life:string):void;
}
/** Ordinary16600, unit-rate, initialized D72/D73=false, fixed normal snapshot.
 * This supplies separate source Actions, not a whole native manager/controller. */
export class BrowserArthurSpin {
  private casts:Cast[]=[];
  private nextId=1;
  accept(source:number,life:string){
    this.casts.push({id:this.nextId++,source,life,rootMs:0,rootEnded:false,childMs:null,animationReleased:false});
  }
  advance(deltaMs:number,host:BrowserArthurSpinHost){
    if(!this.casts.length)return;
    if(!Number.isInteger(deltaMs)||deltaMs<0||deltaMs>1000)throw new RangeError('Bounded integer Action delta required');
    this.casts=this.casts.filter(cast=>{
      if(!host.ownerValid(cast.source,cast.life)){
        if(cast.animationToken!==undefined&&!cast.animationReleased)host.releaseAnimation(cast.source,cast.animationToken);
        return false;
      }
      const existingChild=cast.childMs!==null;
      if(!cast.rootEnded){const requested=cast.rootMs+deltaMs;cast.rootMs=Math.min(requested,P.rootActionDeclaredMs);cast.rootEnded=requested>P.rootActionDeclaredMs;}
      if(!existingChild){
        if(cast.rootMs>0){
          const schedule=nativeChildActionSchedule({contextInitializerMode:1,supportedContextInitializerAndNoLaterOverwriteAdmitted:true,
            freshChildActionCreatedInsideCurrentManagerSnapshot:true,noReentrantOrExtraManagerPassAdmitted:true,spawnImmediateFlag:false,frameDeltaMs:deltaMs});
          if(schedule.initializationUpdateRequested)throw new Error('Unexpected prepared S2 child startup');
          cast.childMs=0;
        }
        return true;
      }
      const previous=cast.childMs!,requested=previous+deltaMs;cast.childMs=Math.min(requested,P.childActionDeclaredMs);
      if(previous===0&&cast.childMs>0){
        cast.animationToken=host.playAnimation(cast.source);
        const startup=nativeArthurOrdinaryBuffStartupPrepared(false,false,deltaMs,{actualOrdinaryActivationAfterRegistrationAndTargetListAppend:true,validSameActionAndUnmutatedFrameReceiver:true});
        if(startup.initialUpdateDeltaMs!==null)throw new Error('Unexpected prepared S2 effect startup');
        host.requestEffect(cast.source,cast.life);
      }
      if(!cast.animationReleased&&requested>P.heroAnimationEvent.durationMs){
        if(cast.animationToken!==undefined)host.releaseAnimation(cast.source,cast.animationToken);
        cast.animationReleased=true;
      }
      return requested<=P.childActionDeclaredMs;
    });
  }
  inspect(){return this.casts.map(c=>({...c,abortForbidden:c.childMs!==null&&c.childMs>0&&c.childMs<=P.childControlEvent.durationMs}));}
}
