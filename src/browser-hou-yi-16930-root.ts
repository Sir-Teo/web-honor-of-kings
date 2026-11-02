import {nativeBasicActionClockStep,type NativeActionRate} from './native-basic-attack-action-speed';
import {NATIVE_HOU_YI_16930_ROOT_PROFILE as P} from './native-hou-yi-16930-root-profile';
import {nativeArthurDelayAbortEnterPrepared,nativeArthurDelayAbortLeavePrepared} from './native-arthur-silence-delayed-stop';
export {NATIVE_HOU_YI_16930_ROOT_SOURCE,NATIVE_HOU_YI_16930_ROOT_PROFILE} from './native-hou-yi-16930-root-profile';
export interface BrowserHouYi16930RootGuards {
 actual16930RootAndInstalledRateNoLaterMutation:true;
 ordinaryEffectiveSkin16900AndNoAvatarOrConditionalOverrides:true;
 ordinaryActionStartNoStopPhaseOrReentrantCallbacks:true;
 actualActor0SkillComponentAndContextSlot3:true;
 selectedExportedSpell3AndNamedManagedLegacyPath:true;
}
export interface BrowserHouYi16930Root {
 readonly rate:NativeActionRate;rootMs:number;ended:boolean;
 delayAD:boolean;pendingAC:boolean;stopQueued:boolean;
 duration:Record<number,{entered:boolean;left:boolean}>;ticks:Set<number>;
 readonly animation:{skillId:16930;clipName:'Spell3';clipSha256:string;legacy:true;clipStartSeconds:0;clipEndSeconds:number;clipLengthSeconds:number;speed:number};
}
export interface BrowserHouYi16930RootRequest {track:number;operation:'enter'|'leave'|'update'|'tick';localMs:number;fields:Readonly<Record<string,unknown>>}
const durations=[{track:1,start:0,end:150,fields:{attackerId:0,bChangeRotateByFlash:true,unportedDirectionConsumer:true}},
 {track:2,start:0,end:350,fields:{attackerId:0,forbidMove:true,forbidSkill:false,forbidMoveButCanRotate:false,forbidMoveRotate:false,forbidSkillAbort:true,delaySkillAbort:true,abortFilterSkill0:false,abortFilterSkill1:false,abortFilterSkill2:false,abortFilterSkill3:false,abortFilterMove:false}},
 {track:3,start:350,end:700,fields:{attackerId:0,forbidMove:true,forbidSkill:false,forbidMoveButCanRotate:false,forbidMoveRotate:false,forbidSkillAbort:true,delaySkillAbort:true,abortFilterSkill0:true,abortFilterSkill1:true,abortFilterSkill2:true,abortFilterSkill3:true,abortFilterMove:true}},
 {track:4,start:0,end:700,fields:{targetId:0,cacheSkill:true,unportedOmittedDefaultsAndCachePolicy:true}},
 {track:5,start:600,end:700,fields:{targetId:0,cacheMove:true,unportedOmittedDefaultsAndCachePolicy:true}},
 {track:7,start:0,end:1200,fields:{targetId:0,clipName:'Spell3',layer:1,bLoop:false,crossFadeTime:Math.fround(.15),applyActionSpeed:false,playNextAnim:false}}] as const;
function integer(v:number){if(!Number.isInteger(v)||v<0||v>2147483647)throw new RangeError('Nonnegative signed32 clock required');return v;}
/** Exact default CD event fields, separately qualified to16930 root11 and valid slot3 context. */
export function nativeHouYi16930DefaultCdRequestPrepared(v:{contextSlotC8:number;contextGenerationValid:boolean;slotGenerationValid:boolean;slotReady:boolean},actualActor0ComponentAndUnchangedRoot11:true){
 if(actualActor0ComponentAndUnchangedRoot11!==true||v.contextSlotC8!==3)throw new RangeError('Actual16930 actor0/context slot3 required');
 for(const flag of[v.contextGenerationValid,v.slotGenerationValid,v.slotReady])if(typeof flag!=='boolean')throw new RangeError('Actual validity flags required');
 if(!v.contextGenerationValid||!v.slotGenerationValid)return null;
 return {slotIndex:3,w1:0,ratioW2:0,elapsedW3:0,overrideW4:0,specifiedCfgW5:0} as const;
}
/** Selected exported clip/request only. Actual clock/state/crossfade entry remains caller-owned. */
export function createBrowserHouYi16930Root(rate:NativeActionRate,g:BrowserHouYi16930RootGuards):BrowserHouYi16930Root {
 for(const flag of[g.actual16930RootAndInstalledRateNoLaterMutation,g.ordinaryEffectiveSkin16900AndNoAvatarOrConditionalOverrides,g.ordinaryActionStartNoStopPhaseOrReentrantCallbacks,g.actualActor0SkillComponentAndContextSlot3,g.selectedExportedSpell3AndNamedManagedLegacyPath])if(flag!==true)throw new RangeError('Source16930 prepared root admissions required');
 nativeBasicActionClockStep(0,0,rate);
 return {rate:{...rate},rootMs:0,ended:false,delayAD:false,pendingAC:false,stopQueued:false,duration:Object.fromEntries(durations.map(d=>[d.track,{entered:false,left:false}])),ticks:new Set(),animation:{skillId:16930,clipName:'Spell3',clipSha256:P.animation.clipSha256,legacy:true,clipStartSeconds:0,clipEndSeconds:P.animation.clipEndSeconds,clipLengthSeconds:P.animation.clipEndSeconds,speed:P.animation.conditionalLegacySpeed}};
}
/** Prepared current ordinary slot3; no external AD writers or reentrant mutation. */
export function requestBrowserHouYi16930RootStop(root:BrowserHouYi16930Root,delayed:boolean){
 if(root.ended||root.stopQueued)return 'inactive' as const;
 if(delayed&&root.delayAD){root.pendingAC=true;return 'deferred' as const;}
 root.stopQueued=true;return 'requested' as const;
}
function leaveDelay(root:BrowserHouYi16930Root){
 const out=nativeArthurDelayAbortLeavePrepared({cachedSlotHandleValid:true,cachedActiveSkillHandleValid:true,
  delayAD:root.delayAD,pendingAC:root.pendingAC,noDelayWhenLeave:false},
  {literalDelaySkillAbortTrueNoDynamicOverride:true,actualMatchingLeaveDelivered:true,noReentrantMutation:true});
 root.delayAD=out.delayAfter;root.pendingAC=out.pendingAfter;if(out.abortRequest)root.stopQueued=true;
}
/** Depth-zero cleanup: only entered durations leave. Stop-only18 remains enabled
 * until the normal track10 Tick; its 11018 request is independent of root11 CD. */
export function stopBrowserHouYi16930Root(root:BrowserHouYi16930Root){
 if(root.ended&&!root.stopQueued)return{requests:[] as BrowserHouYi16930RootRequest[],refundRequested:false};
 const requests:BrowserHouYi16930RootRequest[]=[];
 for(const d of durations){const s=root.duration[d.track];if(s.entered&&!s.left){s.left=true;if(d.track===2||d.track===3)leaveDelay(root);requests.push({track:d.track,operation:'leave',localMs:Math.max(0,root.rootMs-d.start),fields:d.fields});}}
 const refundRequested=!root.ticks.has(10);
 if(refundRequested)requests.push({track:18,operation:'tick',localMs:1200,fields:{targetId:0,SelfSkillCombineID_1:11018}});
 root.ended=true;root.stopQueued=false;return{requests,refundRequested};
}
/** Selected forward source pass. Event requests are ordered by root track, not assumed applied controller writes.
 * No synthetic first frame, cached cast replay, pose rotation or C8zero rate producer.
 * A delayed stop queued by track2 leave does not short-circuit this root pass. */
export function advanceBrowserHouYi16930Root(root:BrowserHouYi16930Root,deltaMs:number,cdValidity:{contextGenerationValid:boolean;slotGenerationValid:boolean;slotReady:boolean}={contextGenerationValid:true,slotGenerationValid:true,slotReady:true}) {
 integer(deltaMs);if(deltaMs>1000)throw new RangeError('Bounded manager pass <=1000ms required');
 const requests:BrowserHouYi16930RootRequest[]=[];
 if(root.ended)return {requests,effectiveActionDeltaMs:0,firstPositive:false,releaseRequested:false,cdRequest:null,movementForbidden:false,skillForbidden:false as const,rotationConsumerUnported:true as const};
 const previous=integer(root.rootMs),requested=nativeBasicActionClockStep(previous,deltaMs,root.rate);
 if(requested<previous)throw new RangeError('Prepared monotonic root clock required');
 const current=Math.min(requested,1200);root.rootMs=current;const firstPositive=previous===0&&current>0;
 for(const d of durations){const s=root.duration[d.track];if(!s.entered&&current>d.start){s.entered=true;if(d.track===2||d.track===3)root.delayAD=nativeArthurDelayAbortEnterPrepared(root.delayAD,true,{literalDelaySkillAbortTrueNoOverride:true}).delayAfter;requests.push({track:d.track,operation:'enter',localMs:current-d.start,fields:d.fields});}
  if(s.entered&&!s.left){if(current>d.end){s.left=true;if(d.track===2||d.track===3)leaveDelay(root);requests.push({track:d.track,operation:'leave',localMs:current-d.start,fields:d.fields});}else requests.push({track:d.track,operation:'update',localMs:current-d.start,fields:d.fields});}}
 const tick=(track:number,time:number,fields:Record<string,unknown>)=>{if(!root.ticks.has(track)&&current>time){root.ticks.add(track);requests.push({track,operation:'tick',localMs:current-time,fields});return true;}return false;};
 tick(0,0,{targetId:0,stopMove:true,clearMove:false,stopCurSkill:false,delayStopCurSkill:false,unportedBehaviorController:true});
 tick(6,0,{targetId:0,operatorType:0,bSelectSkinID:true,skinIDs:[16907],selectedResult:false});
 tick(10,300,{trackId:18,alsoStopNotStartedTrack:true,normalTrack18AlreadyInactive:true});
 const cdDelivered=tick(11,0,{targetId:0});const cdRequest=cdDelivered?nativeHouYi16930DefaultCdRequestPrepared({contextSlotC8:3,...cdValidity},true):null;
 const releaseRequested=tick(12,300,{targetId:0,childProgramKey:'9cef8032ce9a85d0',immediate:false,bDestroyedBySpecialBullet:true});
 tick(13,700,{targetId:0,unportedOmittedDefaultsAndCachePolicy:true});
 requests.sort((a,b)=>a.track-b.track);
 root.ended=requested>1200;
 if(root.ended)for(const d of durations){const s=root.duration[d.track];if(s.entered&&!s.left){s.left=true;requests.push({track:d.track,operation:'leave',localMs:current-d.start,fields:d.fields});}}
 return {requests,effectiveActionDeltaMs:current-previous,firstPositive,releaseRequested,cdRequest,movementForbidden:!root.ended&&[2,3].some(i=>root.duration[i].entered&&!root.duration[i].left),skillForbidden:false as const,rotationConsumerUnported:true as const};
}
