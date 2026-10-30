/**3df34f8 source endpoint cost. Source geometry/frame admission remains the caller's responsibility. */
import{nativeFloorSquareRoot64}from'./native-movement';
import type{NativeRawInt3}from'./native-navigation-wall-kernels';
import type{NativeFlatNavMesh}from'./native-flat-navigation-resolver';
const i=(n:number)=>n|0,si=(n:bigint)=>BigInt.asIntN(64,n);
function distance(a:NativeRawInt3,b:NativeRawInt3){const v=a.map((n,j)=>BigInt(i(n-b[j])));return Number(nativeFloorSquareRoot64(si(v.reduce((n,x)=>si(n+x*x),0n))))>>>0;}
/**43510ec X/Z ratio is intentionally unclamped; source interpolates Y using the same ratio. */
export function nativePathProjectEndpointToEdge(a:NativeRawInt3,b:NativeRawInt3,p:NativeRawInt3):[number,number,number]{
 const dx=BigInt(i(b[0]-a[0])),dz=BigInt(i(b[2]-a[2]));let denominator=si(dx*dx+dz*dz);if(denominator===0n)denominator=1n;
 const numerator=si(BigInt(i(p[0]-a[0]))*dx+BigInt(i(p[2]-a[2]))*dz),half=denominator/2n;
 return a.map((n,j)=>{const product=si(numerator*BigInt(i(b[j]-n))),sign=((product^denominator)>>62n)|1n,adjusted=si(product+sign*half);return i(n+Number(adjusted/denominator));})as[number,number,number];
}
export function nativePathEndpointEdgeCost(mesh:NativeFlatNavMesh,sourceNode:number,targetNode:number,encodedWord:number,startNode:number,goalNode:number,start:NativeRawInt3,target:NativeRawInt3){
 if(mesh.frame!==0||mesh.localTransform!==false||!mesh.nodes[sourceNode]||!mesh.nodes[targetNode]||!mesh.nodes[startNode]||(goalNode!==-1&&!mesh.nodes[goalNode]))return{status:'unsupported'as const,reason:'outside-source-node-frame'};
 const word=encodedWord>>>0,edge=word>>>30;if(edge>2)return{status:'unsupported'as const,reason:'invalid-source-edge'};
 if([...start,...target].some(n=>!Number.isInteger(n)||Math.abs(n)>100000))return{status:'unsupported'as const,reason:'outside-admitted-raw-point-domain'};
 if((sourceNode===startNode&&targetNode===goalNode)||(sourceNode===goalNode&&targetNode===startNode))return{status:'resolved'as const,cost:distance(start,target)};
 const node=mesh.nodes[sourceNode],a=mesh.vertices[node.indices[edge]],b=mesh.vertices[node.indices[(edge+1)%3]];
 if(sourceNode===startNode||targetNode===startNode)return{status:'resolved'as const,cost:distance(start,nativePathProjectEndpointToEdge(a,b,start))};
 if(sourceNode===goalNode||targetNode===goalNode)return{status:'resolved'as const,cost:distance(target,nativePathProjectEndpointToEdge(a,b,target))};
 return{status:'resolved'as const,cost:word&0x3fffffff};
}
