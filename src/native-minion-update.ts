/** Lane ObjAgent admission arithmetic. Callers own enabled/resource/valid
 * controller and force107 decisions. Inputs represent native uint32 fields;
 * zero keeps ARM UDIV0/MSUB semantics instead of inventing a period. */
export function nativeMinionFrameSelected(actorId:number,logicalFrame5c:number,period:number):boolean{
  const sum=(actorId+logicalFrame5c)>>>0,divisor=period>>>0;
  return divisor===0?sum===0:sum%divisor===0;
}
