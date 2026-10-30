/**40fb94c waypoint consumption and40fc5c8 projected steering; no actor pose commit/replan policy. */
import{nativeFloorSquareRoot64,nativeDirectionDisplacementRaw}from'./native-movement';
import type{NativeRawInt3}from'./native-navigation-wall-kernels';
const i=(n:number)=>n|0,si=(n:bigint)=>BigInt.asIntN(64,n);
const norm=(p:NativeRawInt3):[number,number,number]=>{const n=nativeDirectionDisplacementRaw({x:p[0],y:p[1],z:p[2]},1000);return[n.x,n.y,n.z];};
const sub=(a:NativeRawInt3,b:NativeRawInt3):[number,number,number]=>[i(a[0]-b[0]),i(a[1]-b[1]),i(a[2]-b[2])];
const squaredXZ=(a:NativeRawInt3,b:NativeRawInt3)=>BigInt(i(a[0]-b[0]))**2n+BigInt(i(a[2]-b[2]))**2n;
const roundRatio=(n:bigint,d:bigint)=>{if(d===0n)return 0n;return si(n+((((n^d)>>62n)|1n)*(d/2n)))/d;};
/** Native look-ahead is reduced by perpendicular distance; it is not simply closest-point projection. */
export function nativePathSegmentSteeringTarget(current:NativeRawInt3,a:NativeRawInt3,b:NativeRawInt3):[number,number,number]{
 if(a[0]===b[0]&&a[2]===b[2])return[...a];
 const dx=BigInt(i(b[0]-a[0])),dz=BigInt(i(b[2]-a[2])),denominator=si(dx*dx+dz*dz),numerator=si(BigInt(i(current[0]-a[0]))*dx+BigInt(i(current[2]-a[2]))*dz);
 const projected=a.map((v,j)=>i(v+Number(roundRatio(si(numerator*BigInt(i(b[j]-v))),denominator))))as[number,number,number];
 const perpendicular=Number(nativeFloorSquareRoot64(squaredXZ(projected,current))),length=Number(nativeFloorSquareRoot64(squaredXZ(a,b)));
 if(length===0)return[...b];
 const lookAhead=Math.max(0,Math.min(1000,i(1000-perpendicular)));let n=si(numerator*BigInt(length)+denominator*BigInt(lookAhead)),d=si(denominator*BigInt(length));if(n>d){n=1n;d=1n;}else if(n<0n){n=0n;d=1n;}while(n>=0x1000000n&&d>=0x1000000n){n>>=1n;d>>=1n;}
 return a.map((v,j)=>i(v+Number(roundRatio(si(n*BigInt(i(b[j]-v))),d))))as[number,number,number];
}
export function nativePreparedWaypointConsumption(points:readonly NativeRawInt3[],current:NativeRawInt3,stepBudgetRaw:number,waypointIndex:number,directWaypointSteering:boolean){
 if(points.length<2||points.length>512||[...points.flat(),...current].some(v=>!Number.isInteger(v)||Math.abs(v)>100000)||!Number.isInteger(stepBudgetRaw)||stepBudgetRaw<0||stepBudgetRaw>10000||!Number.isInteger(waypointIndex)||waypointIndex!==(waypointIndex|0))return{status:'unsupported'as const,reason:'outside-prepared-follower-domain'};
 let index=Math.max(1,Math.min(waypointIndex,points.length-1)),budget=stepBudgetRaw,position:[number,number,number]=[...current];
 while(index<points.length-1){
  const next=points[index],distanceSquared=squaredXZ(next,position);if(distanceSquared>3999999n)break;
  if(distanceSquared<=BigInt(i(Math.imul(budget,budget)))){budget=Math.max(0,i(budget-Number(nativeFloorSquareRoot64(distanceSquared))));position=[...next];index++;continue;}
  const previous=points[index-1],segment=sub(next,previous),normalized=norm(segment),offset=sub(position,previous),dot=BigInt(offset[0])*BigInt(normalized[0])+BigInt(offset[2])*BigInt(normalized[2]);
  const length=nativeFloorSquareRoot64(segment.reduce((n,v)=>n+BigInt(v)**2n,0n));if(dot>=length*1000n){index++;continue;}break;
 }
 const target=directWaypointSteering?points[index]:nativePathSegmentSteeringTarget(position,points[index-1],points[index]),delta=sub(target,position);delta[1]=0;
 return{status:'resolved'as const,advancedCurrentRawInt3:position,directionRawInt3:norm(delta),remainingBudgetRaw:budget,waypointIndex:index};
}
