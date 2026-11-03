import {nativeParticleFloat32Fma as fma} from './native-particle-float32';
import {nativeParticleLinearGradientChannel} from './native-particle-gradient';

type Keys=readonly (readonly [number,number])[];
export interface SparkforgedImpactValueProfile {
  startSize:number;
  sizeCoefficients:readonly number[];
  rgbKeys:readonly Keys[];
  alphaKeys:Keys;
}
const f=Math.fround,view=new DataView(new ArrayBuffer(4));
function literal(word:number){view.setUint32(0,word,true);return view.getFloat32(0,true);}

/** Original optimized SizeModule and mode1/linear ColorModule value arithmetic.
 * Normalized age is an explicit provider input; full native renderer-age
 * publication and active module overrides are separate from these stages. */
export function nativeSparkforgedImpactValuesPrepared(profile:SparkforgedImpactValueProfile,normalizedAge:number,inputPackedRgba=0xffffffff){
  const age=f(normalizedAge),c=profile.sizeCoefficients;
  if(!Number.isFinite(age)||age<0||age>1||c.length!==9||!c.every(Number.isFinite)||profile.rgbKeys.length!==3||!Number.isFinite(profile.startSize)||profile.startSize<0)throw new Error('Admitted native impact profile and normalized age0..1 required');
  if(!Number.isInteger(inputPackedRgba)||inputPackedRgba<0||inputPackedRgba>0xffffffff)throw new Error('Native uint32 impact start color required');
  const second=Math.min(age,literal(0x3f7fff58))>=c[8],offset=second?4:0,t=second?f(age-c[8]):age;
  const curve=fma(t,fma(t,fma(t,c[offset],c[offset+1]),c[offset+2]),c[offset+3]);
  const size=f(f(profile.startSize)*Math.max(0,curve)),time=f(age*65535);
  const channels=[...profile.rgbKeys.map(keys=>nativeParticleLinearGradientChannel(keys,time)),nativeParticleLinearGradientChannel(profile.alphaKeys,time)];
  const bytes=channels.map((value,i)=>{
    const packed=Math.trunc(f(f(Math.max(0,Math.min(1,value))*255)+.5));
    return (((inputPackedRgba>>>(8*i))&255)*(packed+1))>>>8;
  });
  const packedRgba=bytes.reduce((word,value,i)=>(word|(value<<(8*i)))>>>0,0);
  return{size,packedRgba,rgbaBytes:bytes,normalizedAge:age};
}

/** Original ordinary percent-age kernel, zero velocity and reciprocal lifetime5.
 * Fresh birth consumes the entire first positive delta. The browser supplies
 * its render clock and owns retirement; this function models no pool reset. */
export function stepNativeSparkforgedImpactAge(agePercent:number,deltaSeconds:number){
  const age=f(agePercent),dt=f(deltaSeconds);
  if(!Number.isFinite(age)||age<0||age>100.00000762939453||!Number.isFinite(dt)||dt<=0||dt>f(.1))throw new Error('Admitted impact age and positive render delta<=.1 required');
  return Math.min(fma(f(dt*100),5,age),100.00000762939453);
}
