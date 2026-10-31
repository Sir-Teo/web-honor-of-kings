import {BROWSER_RECALL_PROFILE as P} from './browser-recall-profile';
const ms=(n:number)=>{if(!Number.isInteger(n)||n<0||n>2147483647)throw new RangeError('Nonnegative signed32 Recall delta required');return n;};
/** The prepared kind1/Map20011 channel at ordinary Action rate. Cast admission,
 * repeat-input cancellation and the destination are explicit browser policies.
 * This owns the channel through its return request, not the native trailing slot. */
export class BrowserRecall{
 private localMs:number|null=null;
 private accepted=0;private cancelled=0;private returned=0;
 get active(){return this.localMs!==null;}
 get remainingMs(){return this.localMs===null?0:Math.max(1,P.channelMs-this.localMs);}
 accept(){if(this.active)return false;this.localMs=0;this.accepted++;return true;}
 cancel(){if(!this.active)return false;this.localMs=null;this.cancelled++;return true;}
 advanceActions(deltaMs:number){
  ms(deltaMs);if(this.localMs===null)return false;
  this.localMs=Math.min(P.rootDurationMs,ms(this.localMs+deltaMs));
  // Duration Enter is strictly after its authored start. A late first pass
  // can Enter and Leave together; it still issues the synchronous return.
  if(this.localMs<=P.channelMs)return false;
  this.localMs=null;this.returned++;return true;
 }
 inspect(){return{active:this.active,actionMs:this.localMs,remainingMs:this.remainingMs,
  channelMs:P.channelMs,accepted:this.accepted,cancelled:this.cancelled,returned:this.returned};}
}
