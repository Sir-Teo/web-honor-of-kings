import {NativeBtUpdateClock} from './native-bt-update-clock';
import {nativeMinionParallel,type NativeMinionBranchStatus,type NativeMinionParallelHost} from './native-minion-parallel';
import type {NativeJungleBtStatus} from './native-jungle-bt-sequence';

/** Prepared ordinary Attack_Path leaves. Agent admission and actual movement,
 * skill handles and recursive abort belong to the host. Aborting a tree task
 * must not implicitly erase an accepted attack or its projectile. */
export interface NativeMinionAttackPathHost{
  targetType(id:number):number;
  attackable(id:number):boolean;
  nearest(range:number,abandon:number,currentLine:boolean):number;
  replacement(id:number,range:number):number;
  routeDistance():number;
  selectTarget(id:number):void;
  setSkill():1|2;
  needsApproach():boolean;
  canMove():1|2;
  moveToTarget(range:number):NativeJungleBtStatus;
  idle():void;
  canUseSkill():1|2;
  useSkill():1|2;
  skillCompleted():boolean;
  followRoute():1|2;
  abortAttackTask():void;
}

/** Compiled normal-tree Sequence105 / Parallel2 / SelectorLoop29. Stateless
 * authored conditions/assignments run in order; the moving action and skill
 * wait preserve their sequence position. One update is one admitted tree step,
 * not a choice of the native outer actor-ID/frame period. */
export class NativeMinionAttackPath implements NativeMinionParallelHost{
  private target=0;
  private abandon=0;
  private pursue=0;
  private choose=0;
  private parallelRunning=false;
  private active=-1;
  private phase:0|1|2|3=0; // entry, moving, cast prefix, completion wait
  private branches:[NativeMinionBranchStatus,NativeMinionBranchStatus]=[0,0];
  private readonly clock=new NativeBtUpdateClock();
  constructor(readonly searchRange:number,private readonly host:NativeMinionAttackPathHost){}
  get targetId(){return this.target;}
  get approachingTargetId(){return this.parallelRunning&&this.phase===1?this.target:0;}

  step():NativeJungleBtStatus{
    if(!this.parallelRunning){
      this.active=-1;this.phase=0;
      if(this.clock.canUpdate(3)&&!this.host.attackable(this.target))this.target=this.host.nearest(this.searchRange,this.abandon,true);
      this.pursue=0;
      if(this.target>0&&(this.clock.canUpdate(3)||this.host.targetType(this.target)===0)&&this.host.routeDistance()>10000)this.abandonTarget();
    }
    const result=nativeMinionParallel(this);
    this.parallelRunning=result===3;
    this.clock.finishTreeStep();this.clock.finishAgentUpdate();
    return result;
  }

  status(branch:0|1){return this.branches[branch];}
  update(branch:0|1):NativeJungleBtStatus{
    const result=branch===0?this.pursuit():this.selector();
    this.branches[branch]=result;return result;
  }
  abort(branch:0|1){if(branch===1){this.phase=0;this.host.abortAttackTask();}}
  private abandonTarget(){this.abandon=this.target;this.target=0;}
  private pursuit():1|2{
    if(this.pursue>=30){
      if(this.host.targetType(this.target)===2||this.host.targetType(this.target)===1)this.pursue=0;
      else{this.abandonTarget();return 2;}
    }
    this.pursue=(this.pursue+1)|0;
    if(this.pursue>16&&this.host.targetType(this.target)===0&&this.host.routeDistance()>10000)this.abandonTarget();
    return 1;
  }
  private precondition(branch:number):boolean{
    if(branch===0){
      if(!this.clock.canUpdate(3)||this.target===0)return false;
      this.choose=(this.choose+1)&0xffff;
      if(this.choose<=5)return false;
      const replacement=this.host.replacement(this.target,this.searchRange);this.choose=0;
      if(replacement===this.target)return false;
      this.target=replacement;return true;
    }
    return branch===1?this.target>0:this.clock.canUpdate(3)&&this.target===0;
  }
  private selector():NativeJungleBtStatus{
    let selected=-1;
    for(let i=0;i<3;i++)if(this.precondition(i)){selected=i;break;}
    if(selected<0)return 2;
    if(this.active!==-1&&this.active!==selected){this.phase=0;this.host.abortAttackTask();}
    for(let i=selected;i<3;i++){
      if(i!==selected&&!this.precondition(i))continue;
      const result=i===0?2:i===1?this.attack():this.host.followRoute();
      if(result===3){this.active=i;return 3;}
      if(result===1)return 1;
    }
    return 2;
  }
  private attack():NativeJungleBtStatus{
    if(this.phase===0){
      if(!this.host.attackable(this.target)){
        this.target=this.host.nearest(this.searchRange,this.abandon,false);return 1;
      }
      this.abandon=0;this.host.selectTarget(this.target);
      if(this.host.setSkill()===2)return 2;
      this.pursue=0;
      if(this.host.needsApproach()){
        if(this.host.canMove()===2)return 2;
        this.phase=1;
      }else this.phase=2;
    }
    if(this.phase===1){
      const result=this.host.moveToTarget(this.searchRange);
      if(result===3)return 3;
      if(result===2){this.target=0;return 2;}
      this.phase=2;
    }
    if(this.phase===2){
      this.host.idle();
      if(this.host.canUseSkill()===2||this.host.useSkill()===2)return 2;
      this.phase=3;
    }
    return this.host.skillCompleted()?1:3;
  }
  inspect(){return{targetId:this.target,abandonTargetId:this.abandon,pursueTime:this.pursue,chooseTargetCount:this.choose,
    phase:this.phase,activeBranch:this.active,parallelRunning:this.parallelRunning,clock:this.clock.inspect()};}
}
