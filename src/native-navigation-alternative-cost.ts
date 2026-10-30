/** Source40fb558 full prepared-prefix funnel cost; it is not an additive edge cost. */
import {nativeFloorSquareRoot64} from './native-movement';
import {nativePreparedCorridorFunnel} from './native-navigation-path-funnel';
import type {NativeFlatNavMesh} from './native-flat-navigation-resolver';
import type {NativeRawInt3} from './native-navigation-wall-kernels';
const i=(x:number)=>x|0;
function distanceXZ(a:NativeRawInt3,b:NativeRawInt3){const dx=BigInt(i(a[0]-b[0])),dz=BigInt(i(a[2]-b[2]));return Number(nativeFloorSquareRoot64(BigInt.asIntN(64,dx*dx+dz*dz)))>>>0;}
/** Supply the actual parent8 chain in root→current order and candidate node identity. */
export function nativeAlternativePreparedPathCost(mesh:NativeFlatNavMesh,parentChainNodeIds:readonly number[],candidateNodeId:number,start:NativeRawInt3,target:NativeRawInt3){
 if(parentChainNodeIds.length===0||new Set(parentChainNodeIds).size!==parentChainNodeIds.length||parentChainNodeIds.some(n=>!Number.isInteger(n)||n<0||n>=mesh.nodes.length)||!Number.isInteger(candidateNodeId)||candidateNodeId<0||candidateNodeId>=mesh.nodes.length||[...start,...target].some(v=>!Number.isInteger(v)||v!==(v|0)))return{status:'unsupported'as const,reason:'invalid-prepared-prefix'};
 //Only the nearest1021 ancestors are compared before the source depth diagnostic.
 if(parentChainNodeIds.slice(Math.max(0,parentChainNodeIds.length-1022),-1).includes(candidateNodeId))return{status:'resolved'as const,costUnsigned32:0xffffffff,branch:'ancestor-rejected'as const};
 if(parentChainNodeIds.length>1022)return{status:'resolved'as const,costUnsigned32:0xffffffff,branch:'depth-limit'as const};
 if(parentChainNodeIds.length===1)return{status:'resolved'as const,costUnsigned32:distanceXZ(start,target),branch:'no-parent-direct'as const};
 if(parentChainNodeIds.length>511)return{status:'unsupported'as const,reason:'prepared-prefix-portal-domain'};
 const r=nativePreparedCorridorFunnel(mesh,[...parentChainNodeIds,candidateNodeId],start,target);
 if(r.status!=='resolved')return r;
 if(!r.usedFunnel)return{status:'resolved'as const,costUnsigned32:distanceXZ(start,target),branch:'funnel-false-direct'as const};
 let cost=0;for(let j=1;j<r.pointsRawInt3.length;j++)cost=(cost+distanceXZ(r.pointsRawInt3[j-1],r.pointsRawInt3[j]))>>>0;
 return{status:'resolved'as const,costUnsigned32:cost,branch:'funnel-sum'as const};
}
