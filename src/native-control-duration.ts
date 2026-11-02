export interface NativeControlDurationInput {
  durationMs:number;controlReduction17:number;effectType:number;clearRule:number;effectSubType:number;
}
/** Original target36ABB88 specialized to effective TENACITY28=0. Caller owns
 * base/source duration adjustment and the actual effective Property17 getter.
 * Snapshot once during Action initialization; later gear edits do not rescale it.
 * No invented minimum: native signed32 multiplication precedes division. */
export function nativeControlDurationPrepared(input:NativeControlDurationInput,admission:{effectiveProperty28Zero:true;ordinarySourceSetupAndNoOtherDurationModifiers:true}){
  if(admission.effectiveProperty28Zero!==true||admission.ordinarySourceSetupAndNoOtherDurationModifiers!==true)throw new RangeError('Prepared ordinary duration and neutral Property28 required');
  for(const value of Object.values(input))if(!Number.isInteger(value)||value< -2147483648||value>2147483647)throw new RangeError('Native signed32 duration inputs required');
  if(input.effectType!==2||input.clearRule===3||input.effectSubType===16||input.controlReduction17===0)return input.durationMs;
  return Math.trunc(Math.imul(input.durationMs,(10000-input.controlReduction17)|0)/10000)|0;
}
