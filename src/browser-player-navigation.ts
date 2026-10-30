import {NATIVE_FLAT_NAV_MESH} from './native-flat-navigation-mesh-profile';
import type {NativeFlatNavMesh} from './native-flat-navigation-resolver';
import {nativeFlatNavResolveRecovered} from './native-flat-navigation-resolver-recovery';
import {nativeCurrentArenaInitialNode} from './native-navigation-recovery';
import {nativeMoveDirectionStateUpdate,type NativeMoveDirectionState,type NativeRawInt3} from './native-navigation-wall-kernels';

const emptyState=():NativeMoveDirectionState=>({active:false,vectors:[[0,0,0],[0,0,0],[0,0,0],[0,0,0]]});
/** Prepared player direction bridge over the retained Solo key0 mesh. Static
 * mesh selection, command-change requests and physical commit are browser
 * choices. Point/segment entry and ordered ring repair use recovered source
 * arithmetic. A no-node or unsupported result holds position in this browser
 * adapter and records a diagnostic;
 * this is not a source fallback or complete navigation/pathfinding claim. */
export class BrowserPlayerNavigation {
  state=emptyState();
  resolvedSteps=0;
  segmentEntrySteps=0;
  unsupportedSteps=0;
  private command:NativeRawInt3=[0,0,0];
  lastResult:{status:'resolved'|'unsupported';reason?:string;contacted?:boolean;node?:number;entry?:'point'|'segment'}|null=null;
  constructor(readonly mesh:NativeFlatNavMesh=NATIVE_FLAT_NAV_MESH){}
  request(command:NativeRawInt3){
    if(command.every((v,i)=>v===this.command[i]))return;
    this.state=nativeMoveDirectionStateUpdate(this.state,command);this.command=[...command];
  }
  stop(){this.request([0,0,0]);}
  reset(){this.state=emptyState();this.command=[0,0,0];this.lastResult=null;}
  step(current:NativeRawInt3,candidate:NativeRawInt3):NativeRawInt3{
    if([...current,...candidate].some(v=>!Number.isInteger(v)||v< -2147483648||v>2147483647)||
      candidate[1]!==current[1]||Math.abs(candidate[0]-current[0])>6000||Math.abs(candidate[2]-current[2])>6000){
      this.unsupportedSteps++;this.lastResult={status:'unsupported',reason:'outside-admitted-frame-step'};return[...current];
    }
    const entry=nativeCurrentArenaInitialNode(this.mesh,current,candidate,129);
    if(entry.kind==='unsupported'||entry.kind==='none'){
      this.unsupportedSteps++;this.lastResult={status:'unsupported',reason:entry.kind==='none'?'no-native-point-or-segment-node':entry.reason};return[...current];
    }
    const node=entry.nodeIndex!;
    const result=nativeFlatNavResolveRecovered(this.mesh,node,current,candidate,this.state,129,entry.edgeHint);
    if(result.status!=='resolved'){this.unsupportedSteps++;this.lastResult={status:'unsupported',reason:result.reason,node,entry:entry.kind};return[...current];}
    this.resolvedSteps++;if(entry.kind==='segment')this.segmentEntrySteps++;
    this.state=result.state;this.lastResult={status:'resolved',contacted:result.contacted,node,entry:entry.kind};return result.position;
  }
}
