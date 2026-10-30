/** Source kernels only. Full native mesh traversal and wall resolution remain unported. */
export type NativeRawInt3 = readonly [number, number, number];
const i32=(n:number)=>n|0;
function check(v:NativeRawInt3):void {if(v.length!==3||v.some(n=>!Number.isInteger(n)||n< -2147483648||n>2147483647))throw new RangeError('Expected raw signed32 coordinate');}
/** Exact434ffec classifications, including source endpoint/collinearity asymmetry. */
export function nativeNavSegmentsCrossXZ(a:NativeRawInt3,b:NativeRawInt3,c:NativeRawInt3,d:NativeRawInt3):boolean {
 for(const p of [a,b,c,d])check(p);
 const side=(p:NativeRawInt3,q:NativeRawInt3,r:NativeRawInt3)=>BigInt(i32(r[2]-p[2]))*BigInt(i32(q[0]-p[0]))<=BigInt(i32(q[2]-p[2]))*BigInt(i32(r[0]-p[0]));
 return side(a,b,c)!==side(a,b,d)&&side(c,d,a)!==side(c,d,b);
}
/**434712c authored edge order; caller must retain the resolver's prior vertex-equality branch. */
export function nativeNavFirstCrossedEdgeXZ(triangle:readonly [NativeRawInt3,NativeRawInt3,NativeRawInt3],from:NativeRawInt3,to:NativeRawInt3):number {
 for(let i=0;i<3;i++)if(nativeNavSegmentsCrossXZ(triangle[i],triangle[(i+1)%3],from,to))return i;
 return -1;
}
/**2386cec matching-frame branch only; caller supplies normalized source vectors and wall-state admission. */
export function nativeNavWallDirectionBlend(previous:NativeRawInt3,candidate:NativeRawInt3):[number,number,number] {
 check(previous);check(candidate);
 return previous.map((v,i)=>{const delta=i32(candidate[i]-v);const adjusted=i32(delta+((delta>>30)|1));return i32(v+Math.trunc(adjusted/3));}) as [number,number,number];
}
/**23871ec..7264 only, after native within-edge bounds admission and distance preparation. */
export function nativeNavWithinEdgeSlideRaw(anchor:NativeRawInt3,tangent1000:NativeRawInt3,signedMilliRawDistance:number):[number,number,number] {
 check(anchor);check(tangent1000);if(!Number.isInteger(signedMilliRawDistance)||signedMilliRawDistance< -2147483648||signedMilliRawDistance>2147483647)throw new RangeError('Expected signed32 distance');
 return anchor.map((v,i)=>{const p=BigInt(tangent1000[i])*BigInt(signedMilliRawDistance);const adjusted=p+(p<0n?-500000n:500000n);return Number(BigInt.asIntN(32,BigInt(v)+adjusted/1000000n));}) as [number,number,number];
}
export interface NativeMoveDirectionState { active:boolean; vectors:readonly [NativeRawInt3,NativeRawInt3,NativeRawInt3,NativeRawInt3]; }
/**2287e78 matching-frame update only; vector slots correspond to10/20/30/40. */
export function nativeMoveDirectionStateUpdate(state:NativeMoveDirectionState,command:NativeRawInt3):NativeMoveDirectionState {
 check(command);for(const v of state.vectors)check(v);
 const old=state.vectors[2];const dot=i32(i32(Math.imul(old[0],command[0])+Math.imul(old[1],command[1]))+Math.imul(old[2],command[2]));
 if(state.active&&dot>990267)return {active:true,vectors:[state.vectors[0],state.vectors[1],state.vectors[2],[...command]]};
 return {active:false,vectors:[[...command],[0,0,0],[0,0,0],[...command]]};
}
