import {nativeOrdinaryLifestealPrepared} from './native-lifesteal';
export type {NativePreparedLifestealSnapshot as NativePreparedPhysicalLifestealSnapshot} from './native-lifesteal';
export {nativeLifestealHPPrepared as nativePhysicalLifestealHPPrepared} from './native-lifesteal';

/** Compatibility adapter for the original physical-only prepared input. */
export function nativePhysicalLifestealPrepared(input:{stageDamage:number;rate9:number;allVamp47:number;coefficient118:number;coefficient11c:number;selector12c:number;targetKind:number;sourceInhibit308:number;sourceValid:boolean},neutralRemainingTerms:true){
  const {rate9,...rest}=input;
  return nativeOrdinaryLifestealPrepared({...rest,rateRaw:rate9},neutralRemainingTerms);
}
