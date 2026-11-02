/** Selected unit-rate target restriction. Strict crossing queues Leave;
 * callers drain it at their Action stop boundary, independently of Actor time. */
export class BrowserHitControl{
  private currentMs=0;
  private entered=false;
  private stopRequested=false;
  private disposed=false;
  constructor(readonly ownerLifeId:string,deltaMs:number,private readonly durationMs:number,private readonly beforeEnter?:()=>void){
    if(!ownerLifeId)throw new RangeError('Stable target life required');
    if(!Number.isSafeInteger(durationMs)||durationMs<=0)throw new RangeError('Positive integer control duration required');
    this.advance(deltaMs);
  }
  advance(deltaMs:number){
    if(!Number.isInteger(deltaMs)||deltaMs<0||deltaMs>1000)throw new RangeError('Bounded integer Action delta required');
    if(this.stopRequested)return;
    const requested=this.currentMs+deltaMs;
    if(!this.entered&&requested>0){this.beforeEnter?.();this.entered=true;}
    this.currentMs=Math.min(requested,this.durationMs);if(requested>this.durationMs)this.stopRequested=true;
  }
  requestStop(){this.stopRequested=true;}
  flushStops(){if(!this.stopRequested||this.disposed)return false;this.entered=false;this.disposed=true;return true;}
  blocksAbilities(){return this.entered;}
  inspect(){return{currentMs:this.currentMs,entered:this.entered,stopRequested:this.stopRequested,remainingActionMs:this.durationMs-this.currentMs};}
}
