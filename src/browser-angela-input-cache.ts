import {NATIVE_ANGELA_INPUT_CACHE_PROFILE as P} from './native-angela-input-cache-profile';
import {NATIVE_ANGELA_MOVE_TICK_PROFILE as M} from './native-angela-move-tick-profile';
export {NATIVE_ANGELA_INPUT_CACHE_SOURCE} from './native-angela-input-cache-profile';
export {NATIVE_ANGELA_MOVE_TICK_SOURCE} from './native-angela-move-tick-profile';
export {NATIVE_ANGELA_COMMON_CACHE_SOURCE,NATIVE_ANGELA_COMMON_ROUTE_SOURCE} from './native-angela-common-cache-profile';

export interface AngelaCachedSkill {readonly slot:1|2|3}
const clock=(ms:number)=>{if(!Number.isInteger(ms)||ms<0||ms>0xffffffff)throw new RangeError('Unsigned32 logical clock required');return ms;};

/** Ordinary14210/14220 skill frames with immutable caller-owned payloads.
 * Movement retains only the default rotation-disabled Tick's one-visit marker;
 * live direction remains the caller's current command. Common frames keep the
 * chosen Game actor-ID intent. No synthetic tap motion, immediate cache,
 * external mask writers or reentrant replay mutation. */
export class BrowserAngelaInputCache<T extends AngelaCachedSkill>{
 private frames:T[]=[];
 private enabled=false;
 private enteredAt=0;
 private listStartsAt=0;
 private ignoreCommonUntil=0;
 private moveStored=0;
 private moveVisited=true;
 private moveAttempts=0;
 private moveSuppressed=0;
 private commonTarget:number|undefined;
 private commonIgnored=false;
 private commonCounts:{stored:number;replaced:number;uses:number;accepted:number;rejected:number;expired:number;clearedBySkill:number}|undefined;
 private counts={stored:0,replaced:0,appended:0,full:0,duplicates:0,uses:0,replayed:0,accepted:0,rejected:0,unready:0,expired:0};

 enter(skillId:14210|14220,logicalMs:number){
  clock(logicalMs);if(skillId!==14210&&skillId!==14220)throw new RangeError('Selected ordinary Angela cache required');
  this.enabled=true;this.enteredAt=logicalMs;
  const begin=P.listBeginMs[skillId];if(begin!==null)this.listStartsAt=(logicalMs+begin)>>>0;
  const ignore=P.ignoreCommonAttackMs[skillId];if(ignore>0)this.ignoreCommonUntil=(logicalMs+ignore)>>>0;
 }
 leave(){this.enabled=false;this.listStartsAt=0;}

 storeCommon(targetId:number,logicalMs:number){
  clock(logicalMs);if(!Number.isInteger(targetId)||targetId<0||targetId>0xffffffff)throw new RangeError('Unsigned32 actor ID required');
  if(!this.enabled)return 'closed' as const;
  const counts=this.commonCounts??= {stored:0,replaced:0,uses:0,accepted:0,rejected:0,expired:0,clearedBySkill:0};
  if(this.commonTarget!==undefined)counts.replaced++;
  if(this.ignoreCommonUntil!==0&&logicalMs<this.ignoreCommonUntil)this.commonIgnored=true;
  this.commonTarget=targetId;counts.stored++;return 'stored' as const;
 }

 storeMove(skillId:14210|14220,rootMs:number){
  if(skillId!==14210&&skillId!==14220)throw new RangeError('Selected ordinary Angela cache required');
  if(!Number.isInteger(rootMs)||rootMs<0)throw new RangeError('Nonnegative integer Action clock required');
  if(rootMs<=M.moveCacheStartMs[skillId]||rootMs>M.moveCacheEndMs[skillId])return false;
  this.moveStored++;this.moveVisited=false;return true;
 }

 /** Native default Tick queries reason14 before validating current movement.
  * Skill/common attempts suppress it, including unready/rejected attempts.
  * Release does not invent a new move or discard this separate visit marker. */
 consumeMove(skillAttempt:boolean,abort:()=>boolean){
  if(!this.moveStored||this.moveVisited)return 'inactive' as const;
  if(skillAttempt)this.moveSuppressed++;else{this.moveAttempts++;abort();}
  this.moveVisited=true;return skillAttempt?'skill-priority' as const:'attempted' as const;
 }

 store(frame:T,logicalMs:number){
  clock(logicalMs);if(frame.slot!==1&&frame.slot!==2&&frame.slot!==3)throw new RangeError('Hero skill frame slot1/2/3 required');
  if(!this.enabled)return 'closed' as const;
  if(this.frames.includes(frame)){this.counts.duplicates++;return 'duplicate' as const;}
  // The original earlier duplicate filter skips this clear; an admitted skill
  // request still clears common when later full-list storage fails (F4=false).
  if(this.commonTarget!==undefined){this.commonTarget=undefined;this.commonCounts!.clearedBySkill++;}
  if(this.listStartsAt!==0&&logicalMs>this.listStartsAt){
   if(this.frames.length>=P.maxSkillFrames){this.counts.full++;return 'full' as const;}
   this.frames.push(frame);this.counts.stored++;this.counts.appended++;return 'appended' as const;
  }
  // Keep the same tiny array across replacement; frame identity belongs to the
  // caller, matching native distinct command references rather than aim equality.
  this.frames.length=0;this.frames.push(frame);this.counts.stored++;this.counts.replaced++;return 'replaced' as const;
 }

 consume(logicalMs:number,ready:(frame:Readonly<T>)=>boolean,execute:(frame:Readonly<T>)=>boolean,executeCommon?:(targetId:number)=>boolean){
  clock(logicalMs);this.counts.uses++;
  if(((logicalMs-this.enteredAt)>>>0)>P.expiryMs){
   if(this.commonTarget!==undefined)this.commonCounts!.expired++;
   this.commonTarget=undefined;this.commonIgnored=false;
   this.counts.expired+=this.frames.length;this.frames.length=0;this.ignoreCommonUntil=0;return 'empty' as const;
  }
  if(this.commonTarget!==undefined&&(!this.commonIgnored||this.frames.length===0)){
   if(!executeCommon)throw new Error('Common replay callback required');
   const counts=this.commonCounts!;counts.uses++;const accepted=executeCommon(this.commonTarget);
   if(accepted)counts.accepted++;else counts.rejected++;
   // Slot0 removal with ordinary FC=false clears the skill list as well, even
   // when common replay fails. A released input does not erase its prior intent.
   this.commonTarget=undefined;this.frames.length=0;this.commonIgnored=false;this.ignoreCommonUntil=0;
   return accepted?'common-accepted' as const:'common-rejected' as const;
  }
  const frame=this.frames[0];if(!frame)return 'empty' as const;
  let result:'accepted'|'rejected'|'unready';
  if(!ready(frame)){this.counts.unready++;result='unready';}
  else{
   this.counts.replayed++;const accepted=execute(frame);result=accepted?'accepted':'rejected';
   if(accepted)this.counts.accepted++;else this.counts.rejected++;
  }
  // Original cache-use removes the selected frame after its callback. A failed
  // readiness/execute never falls through to another frame in this same visit.
  this.frames.shift();this.ignoreCommonUntil=0;this.commonIgnored=false;return result;
 }

 get used(){return this.counts.stored>0||this.counts.full>0||this.moveStored>0||!!this.commonCounts?.stored;}
 inspect(){return{enabled:this.enabled,enteredAt:this.enteredAt,listStartsAt:this.listStartsAt,maxCacheNum:0,
  commonAttackIgnoredUntil:this.ignoreCommonUntil,frames:[...this.frames],...this.counts,
  ...(this.moveStored?{movement:{stored:this.moveStored,visited:this.moveVisited,attempts:this.moveAttempts,suppressed:this.moveSuppressed}}:{}),
  ...(this.commonCounts?{common:{targetId:this.commonTarget??null,ignored:this.commonIgnored,...this.commonCounts}}:{})};}
}
