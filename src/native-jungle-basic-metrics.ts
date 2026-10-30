import {NATIVE_JUNGLE_BASIC_METRICS} from './native-jungle-basic-metrics-profile';
export {NATIVE_JUNGLE_BASIC_METRICS_SOURCE} from './native-jungle-basic-metrics-profile';
export type NativeJungleBasicMetricsKey=keyof typeof NATIVE_JUNGLE_BASIC_METRICS;
/** Exact configured difficulty1 keys only. Authored duration is not native repeat cadence. */
export function nativeJungleConfiguredBasicMetrics(key:string){
 if(!Object.hasOwn(NATIVE_JUNGLE_BASIC_METRICS,key))throw new Error('Unsupported configured jungle Slot0 identity');
 return NATIVE_JUNGLE_BASIC_METRICS[key as NativeJungleBasicMetricsKey];
}
