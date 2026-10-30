import type {NativeJungleBtStatus} from './native-jungle-bt-sequence';
/** Prepared child results only. Aborting an old branch is reported, never simulated. */
export function nativeJungleBtSelectorLoopPrepared(active:number,incoming:NativeJungleBtStatus,preconditions:readonly NativeJungleBtStatus[],actions:readonly NativeJungleBtStatus[]){
 const valid=(v:number)=>v===1||v===2||v===3;
 if(!Number.isInteger(active)||active< -1||active>=actions.length||actions.length>4096||preconditions.length!==actions.length||!valid(incoming)||![...actions,...preconditions].every(valid))throw new Error('Unadmitted SelectorLoop state');
 const calls:{kind:'precondition'|'action'|'abort';index:number}[]=[];const branchStatuses=actions.map(()=>0);
 if(incoming===1)return{status:1 as NativeJungleBtStatus,active,calls,branchStatuses};
 let selected=-1;
 for(let i=incoming===2?active+1:0;i<actions.length;i++){calls.push({kind:'precondition',index:i});if(preconditions[i]===1){selected=i;break;}}
 if(selected<0)return{status:2 as NativeJungleBtStatus,active,calls,branchStatuses};
 if(active!==-1&&active!==selected)calls.push({kind:'abort',index:active});
 for(let i=selected;i<actions.length;i++){
  if(i!==selected){calls.push({kind:'precondition',index:i});if(preconditions[i]!==1)continue;}
  calls.push({kind:'action',index:i});const status=actions[i];branchStatuses[i]=status;
  if(status===3)return{status,active:i,calls,branchStatuses};
  if(status===1)return{status,active,calls,branchStatuses};
 }
 return{status:2 as NativeJungleBtStatus,active,calls,branchStatuses};
}
