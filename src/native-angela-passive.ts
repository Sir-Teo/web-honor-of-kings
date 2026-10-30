import {NATIVE_ANGELA_PASSIVE_PROFILE as source} from './native-angela-passive-profile';
export interface NativeAngelaMark { readonly count:number; readonly elapsedMs:number }
function int32(value:number,label:string){
  if(!Number.isInteger(value)||value < -2147483648||value > 2147483647)throw new RangeError(`${label} must be signed32 integer`);
  return value;
}
function mark(value:NativeAngelaMark){
  if(!Number.isInteger(value.count)||value.count<0||value.count>source.maxLayers)throw new RangeError('Ordinary mark count0..10 required');
  int32(value.elapsedMs,'elapsedMs');return value;
}
/** One admitted ADDMARK, including refresh when already capped. Caller owns
 * event dispatch, actor/recipient binding and lifecycle admission. */
export function addNativeAngelaMark(previous:NativeAngelaMark|undefined):NativeAngelaMark{
  if(previous)mark(previous);
  return{count:Math.min(source.maxLayers,(previous?.count??0)+1),elapsedMs:0};
}
/** Actor-owned integer clock; expiry zeros layers and does not invent object deletion. */
export function advanceNativeAngelaMark(previous:NativeAngelaMark,deltaMs:number):NativeAngelaMark{
  mark(previous);int32(deltaMs,'deltaMs');if(deltaMs<0)throw new RangeError('Nonnegative actor delta required');
  const elapsedMs=(previous.elapsedMs+deltaMs)|0;
  return{count:elapsedMs>=source.markLifetimeMs?0:previous.count,elapsedMs};
}
/** Caller-supplied SSF+224=n multiplies each parameter before signed64 AP division.
 * This calculation does not admit a producer, recipient or final HP route. */
export function nativeAngelaPassiveBaseline(magicAttackSnapshot:number,layers:number){
  const ap=BigInt(int32(magicAttackSnapshot,'magicAttackSnapshot'));
  if(!Number.isInteger(layers)||layers<1||layers>source.maxLayers)throw new RangeError('Triggered mark layer1..10 required');
  return Number(BigInt.asIntN(32,BigInt(source.flatPerLayer*layers)+ap*BigInt(source.magicCoefficientPerLayer*layers)/BigInt(source.basis)));
}
/** Selected mark-track gate only, not complete producer/HP admission. Ordinary
 * absent-buff S2 case; present-buff aggregate predicates need their own adapter. */
export function requireNativeAngelaMarkProducer(skillId:number,buff225416Layers:number){
  if(![14210,14220,14230].includes(skillId))throw new RangeError('Selected Angela skill required');
  int32(buff225416Layers,'buff225416Layers');
  if(buff225416Layers<0||skillId===14220&&buff225416Layers!==0)throw new RangeError('S2 nonzero gate buff is outside ordinary absent-buff admission');
}
