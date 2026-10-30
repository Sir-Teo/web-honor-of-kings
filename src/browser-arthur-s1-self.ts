import {nativeArthurS1MovementEnterPrepared,nativeArthurS1MovementLeavePrepared,nativeArthurS1SelfClockPrepared,
  nativeArthurS1StopPlanPrepared,nativeArthurS1A4RemovalTicksPrepared,nativeArthurS1SelfStartupPrepared,
  type NativeArthurS1MovementInstance} from './native-arthur-s1-lifecycle';

type Root={kind:'s1'|'a4';ms:number;firstTick:boolean;movementStopTick:boolean};
type Effect={ms:number;entered:boolean;instance?:NativeArthurS1MovementInstance};
const chargedRootBrand:unique symbol=Symbol('BrowserArthurChargedRootToken');
export interface BrowserArthurChargedRootToken {readonly id:number;readonly [chargedRootBrand]:true}
type ChargedTicks={indicator:boolean;movement:boolean};
type ExternalChargedRoot={ms:number;consumed:ChargedTicks};
export type BrowserArthurChargedRootSample=
  |{status:'inactive';complete:false}
  |{status:'sampled';consumed:ChargedTicks;complete:boolean};

/** Explicit browser composition: independent unit-rate self effects, with
 * legacy unit-rate roots OR externally supplied charged-root samples, FIFO
 * root passes and depth-zero buff removal. Slot selection, attack/CD acceptance,
 * actual actor property object and dash/hit are separate adapters.
 * Effect channels remain distinct even when they share a nominal duration. */
export class BrowserArthurS1Self {
  private roots:Root[]=[];
  private movement:Effect|null=null;
  private indicator:Effect|null=null;
  private percent64=0;
  private externalChargedRoots=new Map<BrowserArthurChargedRootToken,ExternalChargedRoot>();
  private nextExternalRootId=1;
  movementEntries=0;
  movementLeaves=0;
  indicatorEntries=0;
  indicatorLeaves=0;

  acceptSkill(){this.roots.push({kind:'s1',ms:0,firstTick:false,movementStopTick:false});}
  /** Legacy unit-rate A4 fallback. Choose this OR acceptChargedRoot for one
   * accepted attack; the latter never queues an internally advanced A4. */
  acceptChargedAttack(){this.roots.push({kind:'a4',ms:0,firstTick:false,movementStopTick:false});}
  /** The owner supplies actual clamped AS-scaled A4 clock samples later. */
  acceptChargedRoot():BrowserArthurChargedRootToken{
    const token=Object.freeze({id:this.nextExternalRootId++,[chargedRootBrand]:true as const});
    this.externalChargedRoots.set(token,{ms:0,consumed:{indicator:false,movement:false}});return token;
  }
  /** Samples only removal events. advance() still owns the independent self
   * effect clocks; calling this must not advance those clocks a second time.
   * A zero-full-frame immediate child cannot execute function70, so its pending
   * removal stays retryable on a later positive sample, even at the same age. */
  sampleChargedRoot(token:BrowserArthurChargedRootToken,actualClampedRootMs:number,fullFrameDeltaMs:number):BrowserArthurChargedRootSample{
    if(!Number.isInteger(actualClampedRootMs)||actualClampedRootMs<0||actualClampedRootMs>1200||
      !Number.isInteger(fullFrameDeltaMs)||fullFrameDeltaMs<0||fullFrameDeltaMs>2147483647)throw new RangeError('Actual clamped A4 age0..1200 and nonnegative signed32 full frame required');
    const root=this.externalChargedRoots.get(token);if(!root)return{status:'inactive',complete:false};
    if(actualClampedRootMs<root.ms)throw new RangeError('External charged root clock must be monotonic');
    root.ms=actualClampedRootMs;root.consumed=this.applyChargedRemovalSample(root.ms,root.consumed,fullFrameDeltaMs);
    return{status:'sampled',consumed:{...root.consumed},complete:root.consumed.indicator&&root.consumed.movement};
  }
  /** Cancellation/release invalidates the token only. It neither restores a
   * removed buff nor invents a removal for a tick the old root never executed. */
  cancelChargedRoot(token:BrowserArthurChargedRootToken){return this.externalChargedRoots.delete(token);}
  releaseChargedRoot(token:BrowserArthurChargedRootToken){return this.externalChargedRoots.delete(token);}
  reset(){this.leaveMovement();this.leaveIndicator();this.roots=[];this.externalChargedRoots.clear();}

  private applyChargedRemovalSample(actualRootMs:number,consumed:ChargedTicks,fullFrameDeltaMs:number):ChargedTicks{
    const removals=nativeArthurS1A4RemovalTicksPrepared(actualRootMs,consumed,true),next={...consumed};
    for(const request of removals.requests){
      const startup=nativeArthurS1SelfStartupPrepared(request.selfCombineId,fullFrameDeltaMs,true);
      if(!startup.firstZeroStartEventCanEnter)continue;
      if(request.removesCombineId===166150){this.leaveMovement();next.movement=true;}
      else{this.leaveIndicator();next.indicator=true;}
    }
    return next;
  }

  private leaveMovement(){
    if(this.movement?.entered){
      const stop=nativeArthurS1StopPlanPrepared(166150,0,true);
      if(!stop.leaveSynchronous)throw new Error('Explicit depth-zero composition required');
      const left=nativeArthurS1MovementLeavePrepared(this.percent64,this.movement.instance!,{
        property15Mode94True:true,admittedSameInstanceSSFState2:true,noDuplicateOrReentrantLeave:true});
      this.percent64=left.nextPercent64;this.movement.instance=left.state;this.movementLeaves++;
    }
    this.movement=null;
  }
  private leaveIndicator(){
    if(this.indicator?.entered){nativeArthurS1StopPlanPrepared(166151,0,true);this.indicatorLeaves++;}
    this.indicator=null;
  }
  private startSelfEffects(initialDeltaMs:number){
    // Ordinary max-one browser recast policy: stop an old context before
    // installing the fresh one. Native overlay arbitration remains separate.
    this.leaveMovement();this.leaveIndicator();
    const movementStartup=nativeArthurS1SelfStartupPrepared(166150,initialDeltaMs,true);
    const indicatorStartup=nativeArthurS1SelfStartupPrepared(166151,initialDeltaMs,true);
    const clock=nativeArthurS1SelfClockPrepared(movementStartup.initializationUpdateDeltaMs,true);
    if(clock.naturalStopRequested)return;
    const entered=movementStartup.firstZeroStartEventCanEnter&&!clock.naturalStopRequested;
    this.movement={ms:clock.storedActionMs,entered};
    this.indicator={ms:clock.storedActionMs,entered:indicatorStartup.firstZeroStartEventCanEnter&&!clock.naturalStopRequested};
    if(entered){
      const entry=nativeArthurS1MovementEnterPrepared(this.percent64,{entered:false,left:false,savedApplied114:0},{
        property15Mode94True:true,ordinarySingleOverlayAmount3000:true,admittedSSFState0:true,noDuplicateOrReentrantEnter:true});
      this.percent64=entry.nextPercent64;this.movement.instance=entry.state;this.movementEntries++;this.indicatorEntries++;
    }
  }

  advance(deltaMs:number){
    if(!Number.isInteger(deltaMs)||deltaMs<0||deltaMs>2147480647)throw new RangeError('Bounded nonnegative integer action delta required');
    // Already allocated contexts take this pass before newly spawned immediate
    // contexts. Fresh bAgeImmeExcute1 contexts get the full current frame once.
    if(this.movement){const clock=nativeArthurS1SelfClockPrepared(this.movement.ms+deltaMs,true);this.movement.ms=clock.storedActionMs;if(clock.naturalStopRequested)this.leaveMovement();}
    if(this.indicator){const clock=nativeArthurS1SelfClockPrepared(this.indicator.ms+deltaMs,true);this.indicator.ms=clock.storedActionMs;if(clock.naturalStopRequested)this.leaveIndicator();}
    this.roots=this.roots.filter(root=>{
      root.ms=Math.min(root.kind==='s1'?100:1200,root.ms+deltaMs);
      if(root.kind==='s1'&&!root.firstTick&&root.ms>0){
        root.firstTick=true;
        this.startSelfEffects(deltaMs);
      }
      if(root.kind==='s1')return !root.firstTick;
      const consumed=this.applyChargedRemovalSample(root.ms,{indicator:root.firstTick,movement:root.movementStopTick},deltaMs);
      root.firstTick=consumed.indicator;root.movementStopTick=consumed.movement;
      return !root.movementStopTick;
    });
  }

  movementPercentBasisPoints(){
    return this.percent64;
  }
  presentation(){
    return {movementPercentBasisPoints:this.movementPercentBasisPoints(),movementActionMs:this.movement?.ms??null,
      indicatorPresent:!!this.indicator?.entered,indicatorActionMs:this.indicator?.ms??null,
      pendingRoots:this.roots.length+[...this.externalChargedRoots.values()].filter(root=>!root.consumed.indicator||!root.consumed.movement).length,
      externalChargedRoots:this.externalChargedRoots.size,movementEntries:this.movementEntries,movementLeaves:this.movementLeaves,
      indicatorEntries:this.indicatorEntries,indicatorLeaves:this.indicatorLeaves};
  }
}
