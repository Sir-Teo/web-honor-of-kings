import {BrowserJungleAttackRuntime,BROWSER_JUNGLE_ATTACK_ROOTS,type JungleAttackSkill,type JungleAttackPoint,type JungleAttackRequest,type JungleCombineRequest} from './browser-jungle-attack-runtime';
import {nativeBasicActionClockStep} from './native-basic-attack-action-speed';
import {nativeJungleHeroTargetDamageFunctionPrepared} from './native-jungle-function-selector';
import {nativeJungleAcceptSkillChangePrepared,advanceNativeJungleSkillChangePrepared,type NativeJungleChangeSkillState,type NativeJungleChangeSkillEvent} from './native-jungle-change-skill';
export {BROWSER_JUNGLE_ATTACK_ROOTS};export type {JungleAttackSkill,JungleAttackPoint};
export const BROWSER_JUNGLE_GAMEPLAY_POLICY=Object.freeze({rate:'browser-unit-rate-1/1',nativeRatesCertified:false,rootCompletion:'source-requested-time-strictly-greater-than-duration;forward-clamped-end',phase:'roots-then-old-children;new-children-defer-next-action-pass',conditional:'sample-filter-on-first-positive-child-pass;freeze;own-track-clock=child-elapsed-browser-policy',snapshot:'physical-attack-at-accepted-root-browser-policy',slotExpiry:'source-strict-negative-unit-clock;zero-CD-request-blocks-expiry-Actor-pass',targetPolicy:'host-admitted-hero-snapshot;no-retarget',sourceDeath:'constructor-selects-released-child-policy'});
export type JungleGameplayActor={alive:boolean;physicalAttackRaw:number};
export type JungleGameplayAttack={rootId:string;sourceLifeId:string;targetLifeId:string;skillId:JungleAttackSkill;localMs:number;declaredDurationMs:number};
export type JungleGameplayRelease=JungleGameplayAttack&{requestId:string;programKey:string;declaredChildDurationMs:number};
export type JungleGameplayProjectile=JungleGameplayAttack&{childId:string;positionRaw:JungleAttackPoint;childLocalMs:number};
export type JungleGameplayRootEvent=Extract<JungleAttackRequest,{kind:'root-event'}>&{browserCleanup?:true};
export type JungleGameplayDamageClock={childId:string;rootId:string;sourceLifeId:string;targetLifeId:string;skillId:JungleAttackSkill;combineId:number;localMs:number;durationMs:number;selectedFunctionIndex:0|1|null};
export type JungleGameplayDamage={rootId:string;childId:string;sourceLifeId:string;targetLifeId:string;skillId:JungleAttackSkill;combineId:number;rawBeforeModifiers:number;functionIndex:0|1};
export interface BrowserJungleGameplayHost{
 getActor(lifeId:string):JungleGameplayActor|undefined;
 acceptedBoxTargets(attack:JungleGameplayAttack):readonly string[];
 birthProjectile(release:JungleGameplayRelease):JungleAttackPoint|null;
 projectileDestination(projectile:JungleGameplayProjectile):JungleAttackPoint|null;
 commitProjectileMovement(projectile:JungleGameplayProjectile,move:{requestedPositionRaw:JungleAttackPoint;arrivalCandidate:boolean;distanceRaw:number}):{positionRaw:JungleAttackPoint;publishedReached:0|1};
 /** FIRST matching valid context layers; explicit0forabsence, not a summed layer count. Target is host-admitted Hero. */
 getFirstMatchingBuffLayers(combineId:number,targetLifeId:string):Readonly<Record<number,number>>;
 applyPhysicalDamage(request:JungleGameplayDamage):void;
 canReceiveProjectileHit?(projectile:JungleGameplayProjectile):boolean;
 canUseAttack?(sourceLifeId:string,skillId:JungleAttackSkill):boolean;
 onRootEvent?(attack:JungleGameplayAttack,event:JungleGameplayRootEvent):void;
 onBoxEvent?(attack:JungleGameplayAttack,event:Extract<JungleAttackRequest,{kind:'box-event'}>):void;
 onProjectile?(projectile:JungleGameplayProjectile,phase:'birth'|'update'|'end'):void;
 onSlotChanged?(sourceLifeId:string,selectedSkillId:JungleAttackSkill,events:readonly NativeJungleChangeSkillEvent[]):void;
 onExternalCombine?(attack:JungleGameplayAttack,request:JungleCombineRequest):void;
 onDiagnostic?(reason:string,attack?:JungleGameplayAttack):void;
}
const unitRate={numerator:1n,denominator:1n}as const;
const changeGuard={actualActor0Slot0AndLiveChangeUnit:true,unchangedLiteralDefaultsAndNoRemap:true,successfulConfigLookupAndAlternateInstall:true,noNotificationMutationOrExternalReset:true,validRecoveryAndCdStartReceiver:true}as const;
const filterGuard={sourceMonsterType1:true,actualTargetActor1HeroType0:true,unchangedLiteralDefaultsAndNoOverrides:true,ordinaryAggregateAndEmptyCategoryFallbackAdmitted:true,actualOneShotFilterTickDelivery:true,noHistoricalDisabledTrackResults:true}as const;
const projectileGuard={actualAcceptedRootAndFreshKind0Child:true,unchangedMove0Gravity0Template:true,actualChildClockAndDestinationProducer:true,noContextRemapOrMovementOverride:true,sameCellZeroInteger:true}as const;
type Root=JungleGameplayAttack&{physicalAttackSnapshot:number;events:Map<number,JungleGameplayRootEvent>};
type Source={initialSkill:JungleAttackSkill;selectedSkill:JungleAttackSkill;change?:NativeJungleChangeSkillState;cdActorFence:number};
type DamageChild={childId:string;attack:Root;combineId:number;localMs:number;durationMs:number;nonphysicalReported?:boolean;selection?:ReturnType<typeof nativeJungleHeroTargetDamageFunctionPrepared>};
type ProjectileChild={childId:string;attack:Root;localMs:number;durationMs:number;positionRaw:JungleAttackPoint;publishedReached:0|1};
function delta(n:number){if(!Number.isInteger(n)||n<0||n>0x7fffffff)throw new RangeError('nonnegative integer logical delta required');}
function skill(n:number):JungleAttackSkill{if(!(n in BROWSER_JUNGLE_ATTACK_ROOTS))throw new RangeError('unsupported ordinary jungle skill');return n as JungleAttackSkill;}
/** Concrete browser gameplay policy over sealed prepared leaves. No native rate/complete controller claim. */
export class BrowserJungleGameplay{
 readonly runtime=new BrowserJungleAttackRuntime();private sources=new Map<string,Source>();private roots=new Map<string,Root>();private damage=new Map<string,DamageChild>();private bullets=new Map<string,ProjectileChild>();private serial=0;
 constructor(readonly policy:{releasedChildrenOnSourceDeath:'cancel'|'continue'}){if(!['cancel','continue'].includes(policy.releasedChildrenOnSourceDeath))throw new RangeError('explicit released child death policy');}
 selectedSkill(sourceLifeId:string,initialSkillId:JungleAttackSkill){skill(initialSkillId);return this.sources.get(sourceLifeId)?.selectedSkill??initialSkillId;}
 currentRoot(sourceLifeId:string){return this.runtime.currentRoot(sourceLifeId);}
 canAttack(sourceLifeId:string,host:BrowserJungleGameplayHost){const s=this.sources.get(sourceLifeId);return host.getActor(sourceLifeId)?.alive===true&&this.currentRoot(sourceLifeId)===null&&(!s||s.cdActorFence===0)&&(!s||host.canUseAttack?.(sourceLifeId,s.selectedSkill)!==false);}
 canMove(sourceLifeId:string){const r=this.roots.get(this.currentRoot(sourceLifeId)??'');return !r||![...r.events.values()].some(e=>e.authored.eventClass==='AGE::ForbidAbilityDuration'&&e.authored.properties.forbidMove===true);}
 acceptAttack(sourceLifeId:string,targetLifeId:string,initialSkillId:JungleAttackSkill,host:BrowserJungleGameplayHost){skill(initialSkillId);if(!this.canAttack(sourceLifeId,host)||host.getActor(targetLifeId)?.alive!==true)return false;let s=this.sources.get(sourceLifeId);if(!s){s={initialSkill:initialSkillId,selectedSkill:initialSkillId,cdActorFence:0};this.sources.set(sourceLifeId,s);}if(host.canUseAttack?.(sourceLifeId,s.selectedSkill)===false)return false;const ad=host.getActor(sourceLifeId)!.physicalAttackRaw;if(!Number.isInteger(ad)||ad<0||ad>0x7fffffff)throw new RangeError('nonnegative integer source AD snapshot');const rootId=`jungle-root:${++this.serial}`;const r:Root={rootId,sourceLifeId,targetLifeId,skillId:s.selectedSkill,localMs:0,declaredDurationMs:BROWSER_JUNGLE_ATTACK_ROOTS[s.selectedSkill].declaredDurationMs,physicalAttackSnapshot:ad,events:new Map()};this.runtime.acceptRoot({rootId,sourceId:sourceLifeId,targetSnapshotId:targetLifeId,skillId:r.skillId,admitted:true});this.roots.set(rootId,r);return true;}
 private projectile(c:ProjectileChild):JungleGameplayProjectile{return{...c.attack,childId:c.childId,positionRaw:{...c.positionRaw},childLocalMs:c.localMs};}
 private endRoot(r:Root,host:BrowserJungleGameplayHost){for(const e of r.events.values())host.onRootEvent?.(r,{...e,phase:'leave',browserCleanup:true});r.events.clear();this.runtime.finishRoot(r.rootId);this.roots.delete(r.rootId);}
 /** Caller has admitted the actual ordinary current-slot stop. Slot changes
  * and released children keep their independent state; death cleanup differs. */
 interruptAttack(sourceLifeId:string,host:BrowserJungleGameplayHost){
  const root=this.roots.get(this.currentRoot(sourceLifeId)??'');if(!root)return false;
  this.endRoot(root,host);return true;
 }
 private endBullet(c:ProjectileChild,host:BrowserJungleGameplayHost){host.onProjectile?.(this.projectile(c),'end');this.runtime.finishChild(c.childId);this.bullets.delete(c.childId);}
 private endDamage(c:DamageChild){this.runtime.finishChild(c.childId);this.damage.delete(c.childId);}
 private requests(requests:readonly JungleAttackRequest[],attack:Root,host:BrowserJungleGameplayHost){for(const q of requests){
  if(q.kind==='root-event'){
   if(q.phase==='enter')attack.events.set(q.authored.track,q);else if(q.phase==='leave')attack.events.delete(q.authored.track);
   if(q.phase==='tick'&&q.authored.eventClass==='AGE::ChangeSkillTriggerTick'){const s=this.sources.get(attack.sourceLifeId);if(s){const a=nativeJungleAcceptSkillChangePrepared(attack.skillId,s.change?.paused??false,changeGuard);s.change=a.state;s.selectedSkill=skill(a.state.selectedSkillId);host.onSlotChanged?.(attack.sourceLifeId,s.selectedSkill,a.events);}}
   host.onRootEvent?.(attack,q);
  }else if(q.kind==='box-event')host.onBoxEvent?.(attack,q);
  else if(q.kind==='projectile-release'){
   const position=host.birthProjectile({...attack,requestId:q.requestId,programKey:q.programKey,declaredChildDurationMs:q.declaredDurationMs});if(!position){this.runtime.closeRequest(q.requestId);host.onDiagnostic?.('projectile-birth-rejected',attack);continue;}
   const childId=`jungle-projectile:${++this.serial}`;this.runtime.acceptProjectile(q.requestId,{childId,positionRaw:position,admission:projectileGuard});const c:ProjectileChild={childId,attack,localMs:0,durationMs:q.declaredDurationMs,positionRaw:{...position},publishedReached:0};this.bullets.set(childId,c);host.onProjectile?.(this.projectile(c),'birth');
  }else if(q.kind==='combine'){
   const target=host.getActor(q.targetSnapshotId);if(!target?.alive){this.runtime.closeRequest(q.requestId);continue;}
   if(q.combineId===206001){host.onExternalCombine?.({...attack,targetLifeId:q.targetSnapshotId},q);if(!host.onExternalCombine)host.onDiagnostic?.('external206001-status-receiver-unconfigured',attack);this.runtime.closeRequest(q.requestId);continue;}
   const childId=`jungle-damage:${++this.serial}`;this.runtime.acceptDamageChild(q.requestId,{childId});this.damage.set(childId,{childId,attack:{...attack,targetLifeId:q.targetSnapshotId},combineId:q.combineId,localMs:0,durationMs:q.declaredDurationMs});
  }else if(q.kind==='damage')host.applyPhysicalDamage({rootId:q.rootId,childId:q.childId,sourceLifeId:attack.sourceLifeId,targetLifeId:q.targetId,skillId:q.skillId,combineId:q.combineId,functionIndex:q.functionIndex,rawBeforeModifiers:q.rawBeforeModifiers});
  else host.onDiagnostic?.(q.reason,attack);
 }}
 /** Game Action phase. New children born anywhere in this pass are deferred to the next pass. */
 advanceActions(deltaMs:number,host:BrowserJungleGameplayHost){delta(deltaMs);const oldBullets=[...this.bullets.values()],oldDamage=[...this.damage.values()];
  for(const r of [...this.roots.values()]){if(host.getActor(r.sourceLifeId)?.alive!==true){this.removeSource(r.sourceLifeId,host);continue;}const requestedRootMs=nativeBasicActionClockStep(r.localMs,deltaMs,unitRate);r.localMs=Math.min(r.declaredDurationMs,requestedRootMs);const requests=this.runtime.advanceRoot(r.rootId,r.localMs,{boxWorkerEligible:true,acceptedBoxTargets:()=>host.acceptedBoxTargets(r).filter(id=>host.getActor(id)?.alive===true),snapshotTargetAccepted:host.getActor(r.targetLifeId)?.alive===true});this.requests(requests,r,host);if(requestedRootMs>r.declaredDurationMs)this.endRoot(r,host);}
  for(const c of oldBullets){if(!this.bullets.has(c.childId))continue;if(this.policy.releasedChildrenOnSourceDeath==='cancel'&&host.getActor(c.attack.sourceLifeId)?.alive!==true){this.endBullet(c,host);continue;}const requestedChildMs=nativeBasicActionClockStep(c.localMs,deltaMs,unitRate);c.localMs=Math.min(c.durationMs,requestedChildMs);if(host.getActor(c.attack.targetLifeId)?.alive!==true){this.endBullet(c,host);continue;}const destination=host.projectileDestination(this.projectile(c));if(!destination){this.endBullet(c,host);continue;}const requests=this.runtime.advanceProjectile(c.childId,{childLocalMs:c.localMs,destinationRaw:destination,commitMovement:move=>{const p=host.commitProjectileMovement(this.projectile(c),move);c.positionRaw={...p.positionRaw};c.publishedReached=p.publishedReached;return p;},positiveHitTrackDelivered:c.localMs>0,targetAccepted:host.canReceiveProjectileHit?.(this.projectile(c))!==false,admission:projectileGuard});this.requests(requests,c.attack,host);host.onProjectile?.(this.projectile(c),'update');if((c.publishedReached===1&&c.localMs>0)||requestedChildMs>c.durationMs)this.endBullet(c,host);}
  for(const c of oldDamage){if(!this.damage.has(c.childId))continue;if((this.policy.releasedChildrenOnSourceDeath==='cancel'&&host.getActor(c.attack.sourceLifeId)?.alive!==true)||host.getActor(c.attack.targetLifeId)?.alive!==true){this.endDamage(c);continue;}const requestedChildMs=nativeBasicActionClockStep(c.localMs,deltaMs,unitRate);c.localMs=Math.min(c.durationMs,requestedChildMs);if(c.localMs>0&&!c.selection)c.selection=nativeJungleHeroTargetDamageFunctionPrepared(c.combineId,host.getFirstMatchingBuffLayers(c.combineId,c.attack.targetLifeId),filterGuard);if(c.selection){if(c.selection.physicalRecordMatches)this.requests(this.runtime.advanceDamageChild(c.childId,{functionIndex:c.selection.functionIndex,actualConditionalTrackLocalMs:c.localMs,physicalAttackSnapshot:c.attack.physicalAttackSnapshot,actualConditionalAdmission:true}),c.attack,host);else if(c.localMs>c.selection.ownTickThresholdMs&&!c.nonphysicalReported){c.nonphysicalReported=true;host.onDiagnostic?.('nonphysical-selected-child-function',c.attack);}}
   if(requestedChildMs>c.durationMs)this.endDamage(c);
  }
 }
 /** Unit Actor phase timer is deliberately independent of Action clocks. */
 advanceActor(sourceLifeId:string,deltaMs:number,host:BrowserJungleGameplayHost){delta(deltaMs);if(host.getActor(sourceLifeId)?.alive!==true){this.removeSource(sourceLifeId,host);return;}const s=this.sources.get(sourceLifeId);if(!s)return;if(s.cdActorFence>0)s.cdActorFence--;if(s.change){const a=advanceNativeJungleSkillChangePrepared(s.change,deltaMs,changeGuard);s.change=a.state;if(a.recoveryRequested){s.selectedSkill=skill(a.state.selectedSkillId);s.cdActorFence=1;}if(a.events.length)host.onSlotChanged?.(sourceLifeId,s.selectedSkill,a.events);}}
 presentation(sourceLifeId:string){const r=this.roots.get(this.currentRoot(sourceLifeId)??'');if(!r)return{rootId:null,skillId:null,localMs:0,declaredDurationMs:0,clipName:null,forbidMove:false,forbidSkill:false,forbidSkillAbort:false};const events=[...r.events.values()],anim=events.find(e=>e.authored.eventClass==='AGE::PlayAnimDuration'),locks=events.filter(e=>e.authored.eventClass==='AGE::ForbidAbilityDuration');return{rootId:r.rootId,skillId:r.skillId,localMs:r.localMs,declaredDurationMs:r.declaredDurationMs,clipName:typeof anim?.authored.properties.clipName==='string'?anim.authored.properties.clipName:null,forbidMove:locks.some(e=>e.authored.properties.forbidMove===true),forbidSkill:locks.some(e=>e.authored.properties.forbidSkill===true),forbidSkillAbort:locks.some(e=>e.authored.properties.forbidSkillAbort===true)};}
 removeSource(sourceLifeId:string,host:BrowserJungleGameplayHost){for(const r of [...this.roots.values()])if(r.sourceLifeId===sourceLifeId)this.endRoot(r,host);this.runtime.removeSource(sourceLifeId,this.policy.releasedChildrenOnSourceDeath==='cancel');if(this.policy.releasedChildrenOnSourceDeath==='cancel'){for(const c of [...this.bullets.values()])if(c.attack.sourceLifeId===sourceLifeId)this.endBullet(c,host);for(const c of [...this.damage.values()])if(c.attack.sourceLifeId===sourceLifeId)this.endDamage(c);}this.sources.delete(sourceLifeId);}
 inspect(){const damageClocks:JungleGameplayDamageClock[]=[...this.damage.values()].map(c=>({childId:c.childId,rootId:c.attack.rootId,sourceLifeId:c.attack.sourceLifeId,targetLifeId:c.attack.targetLifeId,skillId:c.attack.skillId,combineId:c.combineId,localMs:c.localMs,durationMs:c.durationMs,selectedFunctionIndex:c.selection?.functionIndex??null}));const referencedSourceLifeIds=[...new Set([...this.roots.values()].map(r=>r.sourceLifeId).concat([...this.bullets.values()].map(c=>c.attack.sourceLifeId),[...this.damage.values()].map(c=>c.attack.sourceLifeId)))];return{damageClocks,referencedSourceLifeIds,policy:BROWSER_JUNGLE_GAMEPLAY_POLICY,roots:[...this.roots.values()].map(r=>({rootId:r.rootId,sourceLifeId:r.sourceLifeId,targetLifeId:r.targetLifeId,skillId:r.skillId,localMs:r.localMs})),projectiles:[...this.bullets.keys()],damageChildren:[...this.damage.keys()],slots:[...this.sources.entries()].map(([sourceLifeId,s])=>({sourceLifeId,selectedSkill:s.selectedSkill,remainingMs:s.change?.remainingMs??null,cdActorFence:s.cdActorFence}))};}
}
