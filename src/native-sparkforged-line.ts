import {NATIVE_SPARKFORGED_BEAM_PROFILE as P} from './native-sparkforged-beam-profile';
import {nativeParticleFloat32Fma,nativeParticleRsqrtEstimate} from './native-particle-float32';

const f=Math.fround,view=new DataView(new ArrayBuffer(4));
function fma(a:number,b:number,c:number){
  if(!Number.isFinite(a)||!Number.isFinite(b)||!Number.isFinite(c))throw new Error('Finite source arithmetic required');
  return nativeParticleFloat32Fma(a,b,c);
}
function bits(x:number){view.setFloat32(0,x,true);return view.getUint32(0,true);}
function fromBits(x:number){view.setUint32(0,x,true);return view.getFloat32(0,true);}
function reciprocal(x:number){
  const b=bits(x),exponent=(b>>>23)&255;
  if(exponent===0||exponent===255)throw new Error('Positive normal reciprocal input required');
  let r=fromBits(P.reciprocalEstimate[(b&0x7fffff)>>>15]-(exponent-127)*0x800000);
  for(let i=0;i<2;i++)r=f(r*fma(-x,r,2));
  return r;
}
function transform(m:readonly number[],p:readonly number[]){
  return [0,1,2,3].map(i=>f(fma(m[i],p[0],f(m[i+4]*p[1]))+fma(m[i+8],p[2],m[i+12])));
}
function width(t:number){
  const w0=P.widthKeys[0].value,w1=P.widthKeys[1].value;
  if(t<=0)return w0;if(t>=1)return w1;
  const a=f(2*f(w0-w1)),b=f(3*f(w1-w0));
  return fma(f(fma(a,t,b)*t),t,w0);
}
function color(t:number){
  const g=P.gradient,scaled=f(f(t)*65535);
  const ratio=f((Math.min(g.ctime1,Math.max(g.ctime0,scaled))-g.ctime0)/f(g.ctime1-g.ctime0));
  const channels=[fma(ratio,f(g.key1.r-g.key0.r),g.key0.r),fma(ratio,f(g.key1.g-g.key0.g),g.key0.g),fma(ratio,f(g.key1.b-g.key0.b),g.key0.b),1];
  return channels.map(x=>Math.trunc(f(f(Math.max(0,Math.min(1,x))*255)+.5)));
}
function normal(d:readonly number[],p:readonly number[]){
  const safe=p.map(x=>f((x<0||Object.is(x,-0)?-1:1)*Math.max(Math.abs(x),f(.01))));
  const n=[fma(d[2],safe[1],f(d[1]*-safe[2])),fma(d[0],safe[2],f(d[2]*-safe[0]))];
  const sq=f(f(n[0]*n[0])+f(n[1]*n[1])),exponent=(bits(sq)>>>23)&255;
  // The native collinear path emits NaN. Suppression, including the unverified
  // subnormal/overflow subset, is an explicit browser admission policy.
  if(!(sq>0)||exponent===0||exponent===255)return null;
  let r=nativeParticleRsqrtEstimate(sq);
  for(let i=0;i<2;i++)r=f(r*fma(f(-.5*f(sq*r)),r,1.5));
  return n.map(x=>f(x*r));
}

/** Original finite two-point/alignment0/world-space ribbon arithmetic. Matrices
 * are supplied affine camera pairs; their live browser construction is separate
 * from native camera selection. Caps/corners=0, stretch UV, source gradient and
 * applyActiveColorSpace=false only. null suppresses an unrenderable subset. */
export function prepareSparkforgedLiveRibbon(points:readonly (readonly number[])[],firstMatrix:readonly number[],secondMatrix:readonly number[]){
  if(points.length!==2||points.some(p=>p.length!==3)||firstMatrix.length!==16||secondMatrix.length!==16||
    ![...points.flat(),...firstMatrix,...secondMatrix].every(x=>Number.isFinite(x)&&Number.isFinite(f(x))))throw new Error('Finite two-point ribbon and affine camera matrices required');
  const first=firstMatrix.map(f),second=secondMatrix.map(f);
  for(const m of[first,second])if(m[3]!==0||m[7]!==0||m[11]!==0||m[15]!==1)throw new Error('Affine camera matrices required');
  try{
    const p=points.map(point=>transform(first,point.map(f)));
    let d=p[0].map((x,i)=>f(x-p[1][i]));
    const dsq=f(f(f(d[0]*d[0])+f(d[1]*d[1]))+f(f(d[2]*d[2])+f(d[3]*d[3])));
    if(!Number.isFinite(dsq))return null;
    const distance=f(Math.sqrt(dsq)),total=Math.max(distance,fromBits(0x358637bd)),fraction=f(distance*reciprocal(total));
    if(dsq<fromBits(0x0da24260))d=[1,0,0,0];
    const positions=new Float32Array(12),uv=new Float32Array(16),colors=new Uint8Array(16);
    for(let endpoint=0;endpoint<2;endpoint++){
      const q=p[endpoint],n=normal(d,q);if(!n)return null;
      const t=endpoint?fraction:0,halfWidth=f(f(f(width(t)*P.widthMultiplier)*1)*.5),rgba=color(t);
      const offset=n.map(x=>f(x*halfWidth));
      for(let side=0;side<2;side++){
        const sign=side?1:-1,index=endpoint*2+side;
        positions.set(transform(second,[f(q[0]+sign*offset[0]),f(q[1]+sign*offset[1]),q[2]]).slice(0,3),index*3);
        uv[index*4]=t;uv[index*4+1]=side?0:1;colors.set(rgba,index*4);
      }
    }
    if(!positions.every(Number.isFinite))return null;
    return{positions,uv,colors,indices:new Uint16Array([0,1,2,1,3,2])};
  }catch(error){
    if(error instanceof Error&&error.message==='Finite source arithmetic required')return null;
    throw error;
  }
}
