/** Prepared source consumers only: queue requests and action stop are separate. */
export {NATIVE_HOU_YI_16930_CLEANUP_SOURCE,NATIVE_HOU_YI_16930_CLEANUP_PROFILE} from './native-hou-yi-16930-cleanup-profile';
function ms(n:number){if(!Number.isInteger(n)||n<0||n>2147483647)throw new RangeError('Nonnegative signed32 clock required');return n;}
export function nativeHouYi16930ActionEndPrepared(previous:number,requested:number,ordinaryNoDependentContextOrStopFlags:true){
 if(ordinaryNoDependentContextOrStopFlags!==true||ms(requested)<ms(previous)||previous>12500)throw new RangeError('Actual ordinary independent child clock required');
 const childMs=Math.min(requested,12500);return{childMs,effectiveDeltaMs:childMs-previous,stopAfterForward:requested>12500};
}
export function nativeHouYi16930RemovalDrainPrepared(counter:number,actualDeltaMs:number,actualLevelGate:boolean){
 if(!Number.isInteger(counter)||counter< -2147483648||counter>2147483647||typeof actualLevelGate!=='boolean')throw new RangeError('Actual signed32 removal counter and gate required');ms(actualDeltaMs);
 const counterAfter=actualLevelGate?(counter-actualDeltaMs)|0:counter;return{counterAfter,invokeRemoveById:actualLevelGate&&counterAfter<=0};
}
export function nativeHouYi16930StopTargetsPrepared(ordinaryOmittedDefaultsAndNoOverrides:true){
 if(ordinaryOmittedDefaultsAndNoOverrides!==true)throw new Error('Unmodified constructor/default path required');
 return[{stopTrack:12,targetTrack:1},{stopTrack:13,targetTrack:3},{stopTrack:14,targetTrack:4},{stopTrack:15,targetTrack:5},{stopTrack:16,targetTrack:6},{stopTrack:17,targetTrack:-1},{stopTrack:19,targetTrack:18}] as const;
}
