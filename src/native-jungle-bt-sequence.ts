/** Prepared native BT numeric statuses: 1 success, 2 failure, 3 running. */
export type NativeJungleBtStatus=1|2|3;
const status=(v:number):NativeJungleBtStatus=>{if(v!==1&&v!==2&&v!==3)throw new Error('Unsupported BT status');return v;};
export function nativeJungleBtSequencePrepared(index:number,childCount:number,incoming:NativeJungleBtStatus,childStatuses:readonly NativeJungleBtStatus[],noValidEndConditionA0:true){
 if(noValidEndConditionA0!==true||!Number.isInteger(index)||!Number.isInteger(childCount)||index<0||index>=childCount||childCount>4096)throw new Error('Unadmitted sequence state');
 let result=status(incoming);const invoked:number[]=[];
 for(;;){if(result===3){if(childStatuses[index]===undefined)throw new Error('Missing prepared child result');invoked.push(index);result=status(childStatuses[index]);}if(result!==1)return{index,status:result,invoked};index++;if(index>=childCount)return{index,status:1 as const,invoked};result=3;}
}
export function nativeJungleBtReenterSequencePrepared(previousStatus:NativeJungleBtStatus,index:number){status(previousStatus);if(!Number.isInteger(index)||index<0)throw new Error('Invalid sequence index');return previousStatus===3?index:0;}
export function nativeJungleBtUntilTrueInfinitePrepared(incoming:NativeJungleBtStatus,childResult:NativeJungleBtStatus,decorateWhenChildEnds:true){
 if(decorateWhenChildEnds!==true)throw new Error('Unadmitted running-child decoration');const i=status(incoming),r=i===3?status(childResult):i;return{status:(r===1?1:3)as NativeJungleBtStatus,childUpdates:i===3?1:0};
}
export function nativeJungleBtOuterInfinitePrepared(incoming:NativeJungleBtStatus,childResult:NativeJungleBtStatus,decorateWhenChildEnds:true,doneWithinFrame:false){
 if(decorateWhenChildEnds!==true||doneWithinFrame!==false)throw new Error('Unadmitted loop branch');const i=status(incoming);if(i===3)status(childResult);return{status:3 as const,childUpdates:i===3?1:0};
}
