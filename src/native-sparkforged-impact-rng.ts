import {nativeParticleFloat32Fma as fma} from './native-particle-float32';
const f=Math.fround,dv=new DataView(new ArrayBuffer(4));
function bits(x:number){dv.setFloat32(0,x,true);return dv.getUint32(0,true)}
function fromBits(x:number){dv.setUint32(0,x,true);return dv.getFloat32(0,true)}
/** Four parallel xorshift128 lanes, native16-word storage at Properties+1A0.
 * Retain SIMD grouping: X[4],Y[4],Z[4],W[4]. The first admitted particle is lane0.
 * 15B22C8..2314; repeated at2390,243C,2660,28CC on selected ordinary2D path. */
function advance(state:number[]){
 const next=state.slice(4);
 for(let i=0;i<4;i++){const t=(state[i]^(state[i]<<11))>>>0,w=state[i+12];next.push((w^(w>>>19)^t^(t>>>8))>>>0);}
 return next;
}
const unit=(u:number)=>f((u&0x7fffff)*fromBits(0x34000001));
/** Independent sign sample15B2610..26C0. It derives from the installed particle
 * seed and does not advance Properties RNGstate. threshold is explicit+180 input. */
function directionSample(seed:number){
 const x=(seed+0xff2bb1a4)>>>0,w=(Math.imul(x,0x6ab51b9d)+0x714acb3f)>>>0,t=(x^(x<<11))>>>0;
 return unit((w^(w>>>19)^t^(t>>>8))>>>0);
}
export function nativeSparkforgedImpactRotation(input:{state:number[];min:number;max:number;directionThreshold:number;rotationOffset:number}){
 if(input.state.length!==16||input.state.some(x=>!Number.isInteger(x)||x<0||x>0xffffffff))throw new Error('Explicit16-word uint32 source RNGstate required');
 if(![input.min,input.max,input.directionThreshold,input.rotationOffset].every(Number.isFinite))throw new Error('Explicit finite source rotation inputs required');
 let state=[...input.state];state=advance(state);const particleSeeds=state.slice(12);
 state=advance(state);const lifetimeSamples=state.slice(12).map(unit);
 state=advance(state);const sizeSamples=state.slice(12).map(unit);
 state=advance(state);const rotationSamples=state.slice(12).map(unit);
 const directionSamples=particleSeeds.map(directionSample),difference=f(f(input.max)-f(input.min));
 // Original mode3 evaluator159D844..858: one f32 subtraction and one FMA.
 const rotations=rotationSamples.map((t,i)=>f((directionSamples[i]>f(input.directionThreshold)?1:-1)*f(f(input.rotationOffset)+fma(t,difference,f(input.min)))));
 state=advance(state);const colorSamples=state.slice(12).map(unit);
 return {rotations,rotationWords:rotations.map(bits),stateAfter:state,particleSeeds,lifetimeSamples,sizeSamples,rotationSamples,directionSamples,colorSamples};
}
