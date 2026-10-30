/** Source MapStartUp request ordering; vectors are prepared, never inferred from the current snapshot. */
export {NATIVE_JUNGLE_MAP_STARTUP_SOURCE} from './native-jungle-map-startup-profile';
export const NATIVE_JUNGLE_MAP_STARTUP_VECTOR_ORDER = ['0x120','0x240','0x300','0x140','0x160','0x2a0','0x1c0'] as const;
export type NativeJungleStartupVector = typeof NATIVE_JUNGLE_MAP_STARTUP_VECTOR_ORDER[number];
export interface NativeJungleStartupEntry {
 id:string; null?:boolean; generation?:number; handleGeneration?:number; probability?:number;
}
function signed(v:number){if(!Number.isInteger(v)||v< -2147483648||v>2147483647)throw new RangeError('Source int32 required');return v;}
function unsigned(v:number){if(!Number.isInteger(v)||v<0||v>4294967295)throw new RangeError('Source uint32 generation required');return v;}
export function nativeJungleMapStartupPrepared(
 vectors:Partial<Record<NativeJungleStartupVector,readonly NativeJungleStartupEntry[]>>,
 battleStarted:boolean, rolls:readonly number[],
 guards:{actualSourceMapStartUpInvoked:true;actualVectorConstructionAndOrder:true;otherMapSetupProvidersAdmittedNonreentrant:true;
         setupProvidersHaveOnlyDeclaredFixtureEffects:true;freshMapDelegate4d0FalseAndLogging2cZero:true;
         empty320And260And1a0Lists:true;zero3d0Through3d8AndModePredicateFalse:true;startupCallbacksRecordOnly:true}){
 for(const g of Object.values(guards))if(g!==true)throw new RangeError('Prepared Map startup contracts required');
 for(const k of ['actualSourceMapStartUpInvoked','actualVectorConstructionAndOrder','otherMapSetupProvidersAdmittedNonreentrant',
                 'setupProvidersHaveOnlyDeclaredFixtureEffects','freshMapDelegate4d0FalseAndLogging2cZero',
                 'empty320And260And1a0Lists','zero3d0Through3d8AndModePredicateFalse','startupCallbacksRecordOnly'] as const)
  if(guards[k]!==true)throw new RangeError('All Map startup guards are required');
 if(typeof battleStarted!=='boolean')throw new RangeError('Actual BattleLogic38A flag required');
 for(const offset of Object.keys(vectors))if(!(NATIVE_JUNGLE_MAP_STARTUP_VECTOR_ORDER as readonly string[]).includes(offset))throw new RangeError('Unadmitted Map vector phase');
 const identities=new Set<string>();
 for(const rows of Object.values(vectors))for(const row of rows){
  if(identities.has(row.id))throw new RangeError('Prepared object identities must be unique across vectors');
  identities.add(row.id);
 }
 const requests:{kind:'startup-request'|'deferred-remove-request';vectorOffset:NativeJungleStartupVector;identity:string}[]=[];
 const deferred:NativeJungleStartupEntry[]=[],rng:{rangeArgument:10000;suppliedInt32:number;comparedUnsigned16:number}[]=[];
 let ri=0;
 for(const offset of NATIVE_JUNGLE_MAP_STARTUP_VECTOR_ORDER){
  for(const row of vectors[offset]??[]){
   const unchecked=offset==='0x240'||offset==='0x300'||offset==='0x2a0';
   if(typeof row.id!=='string'||!row.id.length)throw new RangeError('Stable prepared entry identity required');
   if(row.null!==undefined&&typeof row.null!=='boolean')throw new RangeError('Explicit null-handle flag required');
   if(unchecked&&row.null)throw new RangeError('Source unchecked vectors require nonnull objects');
   if(!unchecked&&(row.null||unsigned(row.generation??7)!==unsigned(row.handleGeneration??7)))continue;
   if(offset==='0x140'){
    const probability=signed(row.probability??0);
    if(battleStarted&&probability>=1){
     if(ri>=rolls.length)throw new RangeError('Missing explicit native RNG result');
     const supplied=signed(rolls[ri++]),compared=supplied&65535;
     rng.push({rangeArgument:10000,suppliedInt32:supplied,comparedUnsigned16:compared});
     if(probability<compared){deferred.push(row);continue;}
    }
   }
   requests.push({kind:'startup-request',vectorOffset:offset,identity:row.id});
  }
  if(offset==='0x160')for(const row of deferred)requests.push({kind:'deferred-remove-request',vectorOffset:'0x140',identity:row.id});
 }
 if(ri!==rolls.length)throw new RangeError('Unused RNG results would invent native draws');
 return{requests,rng,mapStarted380:true,resetFields:[0,0] as const};
}
