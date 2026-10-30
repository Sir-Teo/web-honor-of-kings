import { NATIVE_PARTICLE_RSQRT_ESTIMATE_TABLE as table } from './native-particle-rsqrt-table';
/** Float32 arithmetic for guarded retained particle source paths, FPCR0 and finite normal values. */
const f=Math.fround,view=new DataView(new ArrayBuffer(4));
function bits(x:number){view.setFloat32(0,x,true);return view.getUint32(0,true);}
function fromBits(x:number){view.setUint32(0,x,true);return view.getFloat32(0,true);}
function parts(x:number){const b=bits(x),e=(b>>>23)&255;return {m:BigInt((b&0x7fffff)+(e?0x800000:0))*(b>>>31?-1n:1n),e:e?e-150:-149};}
function roundedShift(x:bigint,shift:number){if(shift<=0)return x<<BigInt(-shift);const s=BigInt(shift),q=x>>s,r=x-(q<<s),half=1n<<(s-1n);return q+(r>half||(r===half&&(q&1n)!==0n)?1n:0n);}
/** One round-to-nearest-even float32 FMA, avoiding JavaScript double-rounding of native fmla. */
export function nativeParticleFloat32Fma(a:number,b:number,c:number){
 const x=parts(a),y=parts(b),z=parts(c),e=Math.min(x.e+y.e,z.e),n=(x.m*y.m<<BigInt(x.e+y.e-e))+(z.m<<BigInt(z.e-e));
 if(n===0n)return Object.is(a*b,-0)&&Object.is(c,-0)?-0:0;
 const sign=n<0n?0x80000000:0,u=n<0n?-n:n,l=u.toString(2).length;let exp=e+l-1,m:bigint;
 if(exp < -126){m=roundedShift(u,-149-e);return fromBits((sign|Number(m))>>>0);}
 m=roundedShift(u,l-24);if(m===0x1000000n){m>>=1n;exp++;}
 if(exp>127)throw new Error('Finite source arithmetic required');
 return fromBits((sign|((exp+127)<<23)|Number(m-0x800000n))>>>0);
}

/** Host-validated source FRSQRTE, positive normal float32 input only. */
export function nativeParticleRsqrtEstimate(value:number) {
 const x=f(value),b=bits(x),exponent=(b>>>23)&255;
 if (!(x>0)||exponent===0||exponent===255) throw new Error('Positive normal float32 reciprocal-square-root input required');
 const parity=(exponent-127)&1,index=parity*256+((b&0x7fffff)>>>15);
 return fromBits(table[index]-((exponent-127-parity)/2)*0x800000);
}
