/** Exact3553374/3552d7c insertion and3553334 last-entry pop. */
export interface NativeNavPathQueueEntry {priority:number;recordIndex:number}
export interface NativeNavPathQueueRecord {cost:number;heuristic:number}
/** Entries retain old priority snapshots and duplicate pointers, as native storage does. */
export function nativeNavPathQueuePush(queue:NativeNavPathQueueEntry[],records:readonly NativeNavPathQueueRecord[],recordIndex:number){
 const record=records[recordIndex],priority=(record.cost+record.heuristic)>>>0;let low=0,high=queue.length;
 while(high>low){const mid=(high+low)>>>1,entry=queue[mid];if(priority>entry.priority)high=mid;else if(priority<entry.priority)low=mid+1;else if((record.heuristic>>>0)>(records[entry.recordIndex].heuristic>>>0))high=mid;else low=mid+1;}
 queue.splice(low,0,{priority,recordIndex});return low;
}
/** Smallest unsignedF, then smallest unsignedH; exact ties are newest-first. */
export function nativeNavPathQueuePop(queue:NativeNavPathQueueEntry[]):number|null{return queue.pop()?.recordIndex??null;}
export const NATIVE_NAV_PATH_RESET_DEFAULTS={heuristicMode:2,alternativeCostMode:false,campPenaltyTag:0}as const;
