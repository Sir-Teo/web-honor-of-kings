import {nativeParticleFloat32Fma as fma} from './native-particle-float32';
/** Conditional original audio-engine curve arithmetic, not permission to play audio. */
export const NATIVE_ANGELA_S1_RTPC_CURVE_PROOF={url:'/reference/native-combat/angela-s1-rtpc-curves.json',sha256:'f4fece035ad22fb3a87e9e87d8e405edd8810c46547118f1fea85e459f117a37'} as const;
const f=Math.fround,view=new DataView(new ArrayBuffer(4));
function bits(v:number){view.setFloat32(0,v,true);return view.getUint32(0,true);}
function value(v:number){view.setUint32(0,v,true);return view.getFloat32(0,true);}
// Native original installed points and slope-pair first component; source sentinels
// outside[0,1] are intentionally excluded from this guarded subset.
const curves={39:{points:[[0,-1],[0.4869999885559082,-1],[0.5820000171661377,0],[1,0]],slopes:[0,10.526312828063965,0,0]},0:{points:[[0,0],[0.47099998593330383,0],[0.578000009059906,-0.8415106534957886],[1,-0.8415106534957886]],slopes:[0,-7.864583969116211,0,0]}} as const;
/** A caller supplies an already resolved effective scalar. This function does not
 * resolve global/game-object/playingID state, apply a fallback, clamp the bus mix,
 * process attenuation or omit auxiliary sends. Output is native raw aggregation. */
export function prepareNativeAngelaS1RtpcCurve(input:{parameterId:0|39;effectiveRtpcValue:number;contextPolicy:'explicit-prepared-value';fpcr:0}){
 if(input.contextPolicy!=='explicit-prepared-value'||input.fpcr!==0||![0,39].includes(input.parameterId))throw new Error('Explicit prepared source curve context required');
 const x=f(input.effectiveRtpcValue);if(!Number.isFinite(x)||x<0||x>1)throw new Error('Finite prepared RTPC value in [0,1] required');
 const c=curves[input.parameterId];let i=0;while(i<3&&x>=c.points[i+1][0])i++;
 const y=fma(f(x-c.points[i][0]),c.slopes[i],c.points[i][1]);
 const negative=y<0,t=fma(negative?1:-1,y,1),b=bits(t),mant=value((b&0x7fffff)+0x3f800000),e=f(((b>>>23)&255)-127);
 const m2=f(mant*mant),m1=f(mant+1),m12=f(m1*m1);
 let p=f(fma(m2,mant,-1)*1.1581186056137085);p=f(p/f(m12*m1));
 p=fma(e,0.3010300099849701,p);
 const rawAggregate=f(0+f(p*(negative?20:-20))); // Native additive accumulator starts +0.
 return {rawAggregate,playbackAdmitted:false,selectedLiveContextObserved:false,finalMixGain:false} as const;
}
