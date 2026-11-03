import {nativeParticleFloat32Fma as fma} from './native-particle-float32';
const f=Math.fround;
/** Original linear Gradient channel at an explicit float32 time scaled65535.
 * Active key storage, mode0 and color-space admission remain caller-owned. */
export function nativeParticleLinearGradientChannel(keys:readonly (readonly [number,number])[],scaledTime:number){
  if(keys.length<2||keys.length>8||!Number.isFinite(scaledTime)||keys.some((key,i)=>
    key.length!==2||!key.every(Number.isFinite)||key[0]<0||key[0]>65535||(i>0&&key[0]<keys[i-1][0])))throw new Error('Prepared finite sorted native gradient keys required');
  const t=Math.min(keys.at(-1)![0],Math.max(keys[0][0],f(scaledTime)));
  let i=0;while(i<keys.length-2&&t>keys[i+1][0])i++;
  const[a,av]=keys[i],[b,bv]=keys[i+1];
  const ratio=Math.min(f(f(t-a)/f(Math.max(b-a,9.999999974752427e-7))),1);
  return fma(f(bv-av),ratio,av);
}
