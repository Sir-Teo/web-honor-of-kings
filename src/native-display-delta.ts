export {NATIVE_DISPLAY_DELTA_SOURCE} from './native-display-delta-profile';
export interface NativeDisplayDeltaInput{previousTimestampMs:number;timestampMs:number;scale:number;overrideWithFrameStep:boolean;frameStepMs:number;fallbackDeltaMs:number;initialThreshold:number}
/** Original3e9426c. The elapsed source and scale/override publication are
 * provider inputs. This computes display-world delta, not a render alpha or
 * an Actor/AGE logic delta. Original FP32 stores/operations remain explicit. */
export function nativeDisplayDeltaPrepared(input:NativeDisplayDeltaInput,actualInstalledProducerInputs:true){
 if(actualInstalledProducerInputs!==true)throw new RangeError('Actual installed display-delta inputs required');
 const {previousTimestampMs:previous,timestampMs:now,initialThreshold:threshold}=input;
 if([previous,now,threshold,input.scale].some(n=>!Number.isFinite(n))||now<0||typeof input.overrideWithFrameStep!=='boolean')throw new RangeError('Finite display timestamp/threshold/scale and actual override required');
 for(const n of[input.frameStepMs,input.fallbackDeltaMs])if(!Number.isInteger(n)||n<0||n>4294967295)throw new RangeError('Native uint32 delta required');
 const scale=Math.fround(input.scale);if(scale<0||!Number.isFinite(scale))throw new RangeError('Nonnegative finite native FP32 scale required');
 if(previous<=threshold)return{deltaMs:input.fallbackDeltaMs,previousTimestampMs:now,rawElapsedWritten:false as const,rawElapsedMs:null};
 const elapsed=now-previous;
 if(!Number.isFinite(elapsed)||elapsed<0||elapsed>2147483647)throw new RangeError('Nonnegative signed32 elapsed fixture subset required');
 const integerElapsed=Math.trunc(elapsed),selected=input.overrideWithFrameStep?input.frameStepMs:integerElapsed;
 if(selected>2147483647)throw new RangeError('Signed32 selected delta subset required');
 const nativeSelected=Math.fround(selected),product=Math.fround(scale*nativeSelected);
 if(!Number.isFinite(product)||product>4294967295)throw new RangeError('Unsaturated uint32 product fixture subset required');
 const deltaMs=Math.trunc(product);let remainder=elapsed-integerElapsed;
 if(scale>0&&scale<1){const quotient=Math.fround(Math.fround(deltaMs)/scale),carry=Math.fround(nativeSelected-quotient);remainder+=carry;}
 return{deltaMs,previousTimestampMs:now-remainder,rawElapsedWritten:true as const,rawElapsedMs:elapsed};
}
