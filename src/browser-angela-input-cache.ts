import {NATIVE_ANGELA_INPUT_CACHE_PROFILE as P} from './native-angela-input-cache-profile';
export {NATIVE_ANGELA_INPUT_CACHE_SOURCE} from './native-angela-input-cache-profile';

export interface AngelaCachedSkill {readonly slot:1|2|3}
const clock=(ms:number)=>{if(!Number.isInteger(ms)||ms<0||ms>0xffffffff)throw new RangeError('Unsigned32 logical clock required');return ms;};

/** Ordinary14210/14220 skill frames with immutable caller-owned payloads.
 * No common/move/immediate cache, accuracy/force flags, external mask writers,
 * target-actor repair or reentrant cache mutation during replay. */
export class BrowserAngelaInputCache<T extends AngelaCachedSkill>{
 private frames:T[]=[];
 private enabled=false;
 private enteredAt=0;
 private listStartsAt=0;
 private ignoreCommonUntil=0;
 private counts={stored:0,replaced:0,appended:0,full:0,duplicates:0,uses:0,replayed:0,accepted:0,rejected:0,unready:0,expired:0};

 enter(skillId:14210|14220,logicalMs:number){
  clock(logicalMs);if(skillId!==14210&&skillId!==14220)throw new RangeError('Selected ordinary Angela cache required');
  this.enabled=true;this.enteredAt=logicalMs;
  const begin=P.listBeginMs[skillId];if(begin!==null)this.listStartsAt=(logicalMs+begin)>>>0;
  const ignore=P.ignoreCommonAttackMs[skillId];if(ignore>0)this.ignoreCommonUntil=(logicalMs+ignore)>>>0;
 }
 leave(){this.enabled=false;this.listStartsAt=0;}

 store(frame:T,logicalMs:number){
  clock(logicalMs);if(frame.slot!==1&&frame.slot!==2&&frame.slot!==3)throw new RangeError('Hero skill frame slot1/2/3 required');
  if(!this.enabled)return 'closed' as const;
  if(this.frames.includes(frame)){this.counts.duplicates++;return 'duplicate' as const;}
  if(this.listStartsAt!==0&&logicalMs>this.listStartsAt){
   if(this.frames.length>=P.maxSkillFrames){this.counts.full++;return 'full' as const;}
   this.frames.push(frame);this.counts.stored++;this.counts.appended++;return 'appended' as const;
  }
  // Keep the same tiny array across replacement; frame identity belongs to the
  // caller, matching native distinct command references rather than aim equality.
  this.frames.length=0;this.frames.push(frame);this.counts.stored++;this.counts.replaced++;return 'replaced' as const;
 }

 consume(logicalMs:number,ready:(frame:Readonly<T>)=>boolean,execute:(frame:Readonly<T>)=>boolean){
  clock(logicalMs);this.counts.uses++;
  if(((logicalMs-this.enteredAt)>>>0)>P.expiryMs){
   this.counts.expired+=this.frames.length;this.frames.length=0;this.ignoreCommonUntil=0;return 'empty' as const;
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
  this.frames.shift();this.ignoreCommonUntil=0;return result;
 }

 get used(){return this.counts.stored>0||this.counts.full>0;}
 inspect(){return{enabled:this.enabled,enteredAt:this.enteredAt,listStartsAt:this.listStartsAt,maxCacheNum:0,
  commonAttackIgnoredUntil:this.ignoreCommonUntil,frames:[...this.frames],...this.counts};}
}
