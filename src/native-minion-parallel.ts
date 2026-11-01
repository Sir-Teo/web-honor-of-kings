import type {NativeJungleBtStatus} from './native-jungle-bt-sequence';
export type NativeMinionBranchStatus=0|NativeJungleBtStatus;
export interface NativeMinionParallelHost{
  status(branch:0|1):NativeMinionBranchStatus;
  update(branch:0|1):NativeMinionBranchStatus;
  abort(branch:0|1):void;
}

/** Normal-tree Parallel2: LOOP, FAIL_ON_ONE, SUCCEED_ON_ALL, ABORT_RUNNING.
 * Both children update in source order before resolving the result. The owner
 * supplies task status writes and actual abort/accepted-Action lifecycle. */
export function nativeMinionParallel(host:NativeMinionParallelHost):NativeJungleBtStatus{
  host.status(0);const pursuit=host.update(0);
  host.status(1);const attack=host.update(1);
  const failed=pursuit===2||attack===2,running=pursuit===3||attack===3;
  // An INVALID0 child result does not change the source aggregate flags.
  const result=failed?2:running?3:1;
  if(result!==3){
    if(host.status(0)===3)host.abort(0);
    if(host.status(1)===3)host.abort(1);
  }
  return result;
}
