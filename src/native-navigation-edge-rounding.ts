/** Final source23877a0 repair leaf. Admission: earlier central/ring attempts failed. */
import {nativeFloorSquareRoot64} from './native-movement';
import {nativeNavRepairRectangle} from './native-navigation-recovery';
import type {NativeRawInt3} from './native-navigation-wall-kernels';
const i=(n:number)=>n|0;
/**2385ed4 uses signed64 multiply and truncating division; negative numerators expand downward. */
export function nativeNavRationalOffsetBounds(numerator:number,directionScaled:bigint,denominator:bigint):[number,number]{
 const product=BigInt.asIntN(64,BigInt(i(numerator))*directionScaled);
 const q=i(Number(denominator===0n?0n:product/denominator));
 return product<0n?[i(q-1),q]:[q,i(q+1)];
}
/** Original full signed travel is used, not remaining travel after reaching the edge. */
export function nativeNavFinalEdgeRounding(triangle:readonly NativeRawInt3[],current:NativeRawInt3,edgeStart:NativeRawInt3,edgeEnd:NativeRawInt3,signedOriginalTravel:number){
 const dx=BigInt(Math.imul(i(edgeEnd[0]-edgeStart[0]),10000)),dz=BigInt(Math.imul(i(edgeEnd[2]-edgeStart[2]),10000));
 const squared=BigInt.asUintN(64,dx*dx+dz*dz),root=i(Number(nativeFloorSquareRoot64(squared))),denominator=BigInt(root)*1000n;
 const[x0,x1]=nativeNavRationalOffsetBounds(signedOriginalTravel,dx,denominator),[z0,z1]=nativeNavRationalOffsetBounds(signedOriginalTravel,dz,denominator);
 const bounds=[x0,x1,z0,z1]as const;
 let r=nativeNavRepairRectangle(triangle,current,x0,x1,z0,z1);
 if(r.success)return{pointRawInt3:r.pointRawInt3,offsetBounds:bounds,stage:'rational'as const};
 r=nativeNavRepairRectangle(triangle,current,i(x0-4),i(x1+4),i(z0-4),i(z1+4));
 if(r.success)return{pointRawInt3:r.pointRawInt3,offsetBounds:bounds,stage:'expanded'as const};
 return{pointRawInt3:[...current]as[number,number,number],offsetBounds:bounds,stage:'current'as const};
}
