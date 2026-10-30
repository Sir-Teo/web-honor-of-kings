export {NATIVE_LERP_POSITION_SOURCE} from './native-lerp-position-profile';
export type NativeLerpPoint=readonly[number,number,number];
export interface NativeLerpPositionInput{current:NativeLerpPoint;target:NativeLerpPoint;delta:number;speed:number;scale:number;inverseScale:number;snapRate:number;snapInterval:number;worldRatioGreaterThanOne:boolean|null;contextAllows:boolean|null;ownerF3:boolean;ownerE7:boolean;heightY:number|null}
const f=Math.fround,view=new DataView(new ArrayBuffer(4));
function bits(x:number){view.setFloat32(0,x,true);return view.getUint32(0,true);}
function fromBits(x:number){view.setUint32(0,x,true);return view.getFloat32(0,true);}
function parts(x:number){const b=bits(x),e=(b>>>23)&255;return{m:BigInt((b&0x7fffff)+(e?0x800000:0))*(b>>>31?-1n:1n),e:e?e-150:-149};}
function roundedShift(x:bigint,shift:number){if(shift<=0)return x<<BigInt(-shift);const s=BigInt(shift),q=x>>s,r=x-(q<<s),half=1n<<(s-1n);return q+(r>half||(r===half&&(q&1n)!==0n)?1n:0n);}
/** Exact one-round FP32 FMA, same bounded finite technique as the earlier
 * particle arithmetic helper; native389d89c uses scalar FMADD and vector FMLA. */
function fma(a:number,b:number,c:number){
 if([a,b,c].some(x=>!Number.isFinite(x)))throw new RangeError('Finite native FMA operands required');
 const x=parts(a),y=parts(b),z=parts(c),e=Math.min(x.e+y.e,z.e),n=(x.m*y.m<<BigInt(x.e+y.e-e))+(z.m<<BigInt(z.e-e));
 if(n===0n)return Object.is(a*b,-0)&&Object.is(c,-0)?-0:0;
 const sign=n<0n?0x80000000:0,u=n<0n?-n:n,l=u.toString(2).length;let exp=e+l-1,m:bigint;
 if(exp < -126){m=roundedShift(u,-149-e);return fromBits((sign|Number(m))>>>0);}
 m=roundedShift(u,l-24);if(m===0x1000000n){m>>=1n;exp++;}if(exp>127)throw new RangeError('Finite native FMA required');return fromBits((sign|((exp+127)<<23)|Number(m-0x800000n))>>>0);
}
function int(n:number){if(!Number.isInteger(n)||n< -2147483648||n>2147483647)throw new RangeError('Native signed32 required');return n;}
function rounded(n:number){return int(n<0?Math.ceil(f(n-.5)):Math.floor(f(n+.5)));}
/** Whole original389d89c arithmetic for explicitly resolved normalized vectors
 * in one coordinate space. Context/suppression/height and actual target
 * installation remain providers; this is not a generic interpolation alpha. */
export function nativeLerpPositionPrepared(i:NativeLerpPositionInput,actualNormalizedSameSpaceAndLeafInputs:true){
 if(actualNormalizedSameSpaceAndLeafInputs!==true||i.current.length!==3||i.target.length!==3)throw new RangeError('Actual normalized same-space vector inputs required');
 for(const n of[...i.current,...i.target,i.speed,i.snapInterval])int(n);
 if(!Number.isInteger(i.delta)||i.delta<0||i.delta>4294967295||[i.scale,i.inverseScale,i.snapRate].some(x=>!Number.isFinite(f(x)))||i.scale<=0||i.inverseScale<=0||typeof i.ownerF3!=='boolean'||typeof i.ownerE7!=='boolean')throw new RangeError('Finite native leaf configuration required');
 const events:({kind:'contextC8';distance:number}|{kind:'height-provider'}|{kind:'snap'|'position-store';position:number[];rawFlag:0})[]=[];
 if(i.current.every((x,j)=>x===i.target[j]))return{branch:'equal' as const,position:null,events,distance:null};
 const scale=f(i.scale),inverse=f(i.inverseScale),current=i.current.map(x=>f(f(x)*scale)),target=i.target.map(x=>f(f(x)*scale)),dx=f(target[0]!-current[0]!),dz=f(target[2]!-current[2]!),distance=f(Math.sqrt(fma(dx,dx,f(dz*dz)))),threshold=f(f(i.snapRate)*f(i.snapInterval));
 if(distance>threshold||i.worldRatioGreaterThanOne===true){const position=[...i.target];events.push({kind:'snap',position,rawFlag:0});return{branch:'snap' as const,position,events,distance};}
 if(i.worldRatioGreaterThanOne!==false)throw new RangeError('Actual world ratio comparison required');
 if(typeof i.contextAllows!=='boolean')throw new RangeError('Actual context virtualC8 result required');events.push({kind:'contextC8',distance});
 if(!i.contextAllows)return{branch:'held' as const,position:null,events,distance};
 const stepInteger=Math.trunc(Math.imul(i.speed,i.delta)/1000),step=f(scale*f(stepInteger));let position:number[],branch:'target'|'interpolate';
 if(step>=distance){position=[...i.target];branch='target';}
 else{const ratio=f(step/distance);if(!Number.isFinite(ratio))throw new RangeError('Finite interpolation ratio required');position=current.map((v,j)=>rounded(f(fma(f(target[j]!-v),ratio,v)*inverse)));branch='interpolate';}
 if(!i.ownerF3){if(i.ownerE7){if(i.heightY===null)throw new RangeError('Actual owner height resolver result required');position[1]=int(i.heightY);events.push({kind:'height-provider'});}else position[1]=i.target[1];}
 events.push({kind:'position-store',position,rawFlag:0});return{branch,position,events,distance};
}
/** Original389df28 normalized same-space getter subtracts the offset, with
 * signed32 wrap. Non-normalized/cross-space resolution is not approximated. */
export function nativeLerpDisplayedPositionPrepared(base:NativeLerpPoint,offset:NativeLerpPoint,actualNormalizedSameSpaceOffset:true){if(actualNormalizedSameSpaceOffset!==true||base.length!==3||offset.length!==3)throw new RangeError('Actual normalized same-space displayed offset required');for(const n of[...base,...offset])int(n);return base.map((x,j)=>(x-offset[j]!)|0)as[number,number,number];}
