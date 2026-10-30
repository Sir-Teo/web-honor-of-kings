/** Conditional source arithmetic only; no particle birth, cache construction or renderer admission. */
export const NATIVE_ANGELA_S3_INSTANCE_PROOF={url:'/reference/native-projectiles/angela-s3-instance-arithmetic.json',sha256:'3e56bd5d3afd7d11d09a65b1012d1d952b0cd0cb5246e0592abb2e6594d53ade'} as const;
export interface NativeAngelaS3Alignment2Inputs {
 cachedMatrix3c:ArrayLike<number>; cachedWorldQuaternion7c:ArrayLike<number>; cachedParticleScale154:ArrayLike<number>;
 particlePosition:ArrayLike<number>; particleAxis:ArrayLike<number>; particleSize:number; rawParticleGuard3c8:number;
 sourceAlignmentRaw:2; alignmentBasisOverrideBit29:false; size3D:false; rotation3D:false;
 particleRotation:0; incomingRotation:0; flip:ArrayLike<number>; pivot:ArrayLike<number>;
}
const f=Math.fround,view=new DataView(new ArrayBuffer(4));
function bits(x:number){view.setFloat32(0,x,true);return view.getUint32(0,true);}
function fromBits(x:number){view.setUint32(0,x,true);return view.getFloat32(0,true);}
function parts(x:number){const b=bits(x),e=(b>>>23)&255;return {m:BigInt((b&0x7fffff)+(e?0x800000:0))*(b>>>31?-1n:1n),e:e?e-150:-149};}
function roundedShift(x:bigint,shift:number){if(shift<=0)return x<<BigInt(-shift);const s=BigInt(shift),q=x>>s,r=x-(q<<s),half=1n<<(s-1n);return q+(r>half||(r===half&&(q&1n)!==0n)?1n:0n);}
/** One round-to-nearest-even float32 FMA, avoiding JavaScript double-rounding of native fmla. */
function fma(a:number,b:number,c:number){
 const x=parts(a),y=parts(b),z=parts(c),e=Math.min(x.e+y.e,z.e),n=(x.m*y.m<<BigInt(x.e+y.e-e))+(z.m<<BigInt(z.e-e));
 if(n===0n)return Object.is(a*b,-0)&&Object.is(c,-0)?-0:0;
 const sign=n<0n?0x80000000:0,u=n<0n?-n:n,l=u.toString(2).length;let exp=e+l-1,m:bigint;
 if(exp < -126){m=roundedShift(u,-149-e);return fromBits((sign|Number(m))>>>0);}
 m=roundedShift(u,l-24);if(m===0x1000000n){m>>=1n;exp++;}
 if(exp>127)throw new Error('Finite source arithmetic required');
 return fromBits((sign|((exp+127)<<23)|Number(m-0x800000n))>>>0);
}
function vector(v:ArrayLike<number>,length:number,name:string){
 if(!v||v.length!==length)throw new Error(`Explicit ${name}[${length}] required`);
 const a=Array.from(v,f);if(a.some(x=>!Number.isFinite(x)||Math.abs(x)>1e12||(x!==0&&Math.abs(x)<2**-126)))throw new Error(`Ordinary finite float32 ${name} required`);return a;
}
const mul=(a:number[],b:number[])=>a.map((x,i)=>f(x*b[i]));
const add=(a:number[],b:number[])=>a.map((x,i)=>f(x+b[i]));
const fmav=(a:number[],b:number[],c:number[])=>a.map((x,i)=>fma(x,b[i],c[i]));
const scaled=(v:number[],s:number)=>v.map(x=>f(x*s));
function basis(q:number[]){
 const e=[q[2],q[3],q[0],q[1]],r=[q[1],q[0],q[3],q[2]],er=[e[1],e[0],e[3],e[2]];
 const c0=add(fmav(r,scaled([-2,2,-2,0],q[1]),mul(e,scaled([-2,2,2,0],q[2]))),[1,0,0,0]);
 const c1=add(fmav(er,scaled([-2,-2,2,0],q[2]),mul(r,scaled([2,-2,2,0],q[0]))),[0,1,0,0]);
 const c2=add(fmav(e,scaled([2,-2,-2,0],q[0]),mul(er,scaled([2,2,-2,0],q[1]))),[0,0,1,0]);
 return [c0,c1,c2];
}
function linear(b:number[][],v:number[]){return fmav(b[0],[v[0],v[0],v[0],v[0]],fmav(b[1],[v[1],v[1],v[1],v[1]],scaled(b[2],v[2])));}
/** All inputs are source-native. Reflected output is C*M*C for an already X-reflected source mesh. */
export function prepareNativeAngelaS3Alignment2Instance(input:NativeAngelaS3Alignment2Inputs,coordinates:'unity-native'|'reflected-x'){
 if(coordinates!=='unity-native'&&coordinates!=='reflected-x')throw new Error('Explicit coordinate output required');
 if(!input||input.sourceAlignmentRaw!==2||input.alignmentBasisOverrideBit29!==false||input.size3D!==false||input.rotation3D!==false||input.particleRotation!==0||input.incomingRotation!==0)throw new Error('Only explicit source alignment2 non3D zero-angle branch supported');
 const cache=vector(input.cachedMatrix3c,16,'cachedMatrix3c'),q=vector(input.cachedWorldQuaternion7c,4,'cachedWorldQuaternion7c'),scale=vector(input.cachedParticleScale154,3,'cachedParticleScale154'),position=vector(input.particlePosition,3,'particlePosition');
 vector(input.particleAxis,3,'particleAxis');const flip=vector(input.flip,3,'flip'),pivot=vector(input.pivot,3,'pivot');if([...flip,...pivot].some(x=>x!==0))throw new Error('Only explicit zero flip/pivot supported');
 if(q.some(x=>Math.abs(x)>2)||cache[3]!==0||cache[7]!==0||cache[11]!==0||cache[15]!==1)throw new Error('Prepared affine cache and ordinary quaternion required');
 const size=vector([input.particleSize],1,'particleSize')[0],guard=vector([input.rawParticleGuard3c8],1,'rawParticleGuard3c8')[0];
 const b=basis(q),s=guard>=100?0:size,rot=[[1,0,0,0],[0,1,0,0],[0,0,1,0]];
 const normal=rot.map(c=>linear(b,c));
 const columns=rot.map(c=>linear(b,c.map((x,i)=>f(f(x*(scale[i]??0))*s))));
 const cb=[cache.slice(0,4),cache.slice(4,8),cache.slice(8,12)],translation=add(linear(cb,position),cache.slice(12,16));
 // Native zero pivot still evaluates three fused zero products before adding translation.
 const finalTranslation=add(linear(columns,[0,0,0]),translation);
 function output(cols:number[][]){return new Float32Array(cols.flatMap((c,j)=>c.map((x,i)=>coordinates==='reflected-x'?(i===0?-1:1)*(j===0?-1:1)*x:x)));}
 const matrix=output([...columns,finalTranslation]),normalBasis=output(normal),alignmentBasis=output(b);
 if([...matrix,...normalBasis].some(x=>!Number.isFinite(x)))throw new Error('Finite source output required');
 return {matrix,normalBasis,alignmentBasis,coordinates,particleSimulation:false as const,nativeBirthObserved:false as const};
}

export const NATIVE_ANGELA_S3_VERTEX_PROOF={url:'/reference/native-projectiles/angela-s3-vertex-positions.json',sha256:'35ec1115e187b96c1322a84ca74a5cfa024d55aea328552bac1adc34f13ef0f6'} as const;
/** Final native CPU writer positions for the explicit eight-vertex prepared mesh. Input matrix and points are source-native; output reflection is applied after native arithmetic. UV/color packing is separate. */
export function bakeNativeAngelaS3MeshPositions(input:{sourceRenderModeRaw:4;sourceNativeMatrix:ArrayLike<number>;sourceNativePositions:ArrayLike<number>},coordinates:'unity-native'|'reflected-x'){
 if(coordinates!=='unity-native'&&coordinates!=='reflected-x')throw new Error('Explicit coordinate output required');
 if(!input||input.sourceRenderModeRaw!==4)throw new Error('Only explicit source mode4 position writer supported');
 const m=vector(input.sourceNativeMatrix,16,'sourceNativeMatrix'),points=vector(input.sourceNativePositions,24,'sourceNativePositions');
 if(m[3]!==0||m[7]!==0||m[11]!==0||m[15]!==1)throw new Error('Prepared affine source writer matrix required');
 const positions=new Float32Array(24);
 for(let i=0;i<8;i++)for(let row=0;row<3;row++){
  const t=fma(m[row],points[i*3],fma(m[row+4],points[i*3+1],f(m[row+8]*points[i*3+2])));
  const v=f(m[row+12]+t);if(!Number.isFinite(v))throw new Error('Finite packed position required');positions[i*3+row]=coordinates==='reflected-x'&&row===0?-v:v;
 }
 return {positions,coordinates,instanceMatrixBaked:true as const,particleSimulation:false as const,nativeCompressedMeshDecodeMatched:false as const};
}
