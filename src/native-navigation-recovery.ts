/** Source recovery leaves only; no nearest-point or teleport projection policy. */
import {nativeNavSegmentsCrossXZ,type NativeRawInt3} from './native-navigation-wall-kernels';
import {nativeNavLineIntersectionRaw,type NativeFlatNavMesh} from './native-flat-navigation-resolver';
const i=(n:number)=>n|0;
const cross=(a:NativeRawInt3,b:NativeRawInt3,p:NativeRawInt3)=>BigInt(i(b[0]-a[0]))*BigInt(i(p[2]-a[2]))-BigInt(i(b[2]-a[2]))*BigInt(i(p[0]-a[0]));
/**4347540 scans X outer/Z inner, retaining original Y. */
export function nativeNavRepairRectangle(triangle:readonly NativeRawInt3[],point:NativeRawInt3,minX:number,maxX:number,minZ:number,maxZ:number){
 for(let x=minX;x<=maxX;x++)for(let z=minZ;z<=maxZ;z++){const candidate:[number,number,number]=[i(point[0]+x),point[1],i(point[2]+z)];if([0,1,2].every(j=>cross(triangle[j],triangle[(j+1)%3],candidate)<=0n))return{success:true,pointRawInt3:candidate};}
 return{success:false,pointRawInt3:[...point]as[number,number,number]};
}
/**2385f04 ordered outer ring. Caller must establish preceding central repair failure. */
export function nativeNavRepairRing(triangle:readonly NativeRawInt3[],point:NativeRawInt3,inner=4,outer=8){
 const strips=[[-outer,~inner,-outer,inner],[-inner,outer,-outer,~inner],[inner+1,outer,-inner,outer],[-outer,inner,inner+1,outer]];
 for(const[x0,x1,z0,z1]of strips){const r=nativeNavRepairRectangle(triangle,point,x0,x1,z0,z1);if(r.success)return r;}
 return{success:false,pointRawInt3:[...point]as[number,number,number]};
}
const round32=(n:number,d:number)=>i(Math.trunc(i(n+Math.imul(((n^d)>>30)|1,Math.trunc(d/2)))/d));
const round64=(n:bigint,d:bigint)=>Number((n+(((n^d)>>62n)|1n)*(d/2n))/d);
/**3df4dd8/3df5448 segment-node fallback. It returns a node and edge hint, not a projected actor position. */
export function nativeFlatNavSegmentNode(mesh:NativeFlatNavMesh,start:NativeRawInt3,end:NativeRawInt3,includeMask=129,excludeMask=0):{nodeIndex:number|null;edgeHint:number}{
 const empty={nodeIndex:null,edgeHint:-1};if(mesh.frame!==0||mesh.localTransform!==false)return empty;
 const g=mesh.grid,c=g.cellSize,dx=i(end[0]-start[0]),dz=i(end[2]-start[2]);let x=i(start[0]-g.minimumX),z=i(start[2]-g.minimumZ);const totalX=Math.imul(g.columns,c),totalZ=Math.imul(g.rows,c);
 if(x<0||x>=totalX)return empty;
 let xStep=dx>0?i(c-i(x-Math.imul(Math.trunc(x/c),c))):i(~i(x-Math.imul(Math.trunc(x/c),c)));let xBudget=Math.abs(dx);let iterations=0;const seen=new Set<number>();
 const cell=(column:number,row:number)=>{let nodeIndex:number|null=null,edgeHint=-1,best=0x7fffffffffffffffn;const index=i(Math.imul(g.columns,row)+column);if(index<0||index>=g.cells.length)return empty;
  for(const id of g.cells[index]){const node=mesh.nodes[id];if((node.flags&includeMask)===0||((excludeMask|0)>=1&&(node.flags&excludeMask)!==0)||seen.has(id))continue;seen.add(id);const t=node.indices.map(j=>mesh.vertices[j]);
   for(let e=0;e<3;e++){if(!nativeNavSegmentsCrossXZ(t[e],t[(e+1)%3],start,end))continue;const hit=nativeNavLineIntersectionRaw(t[e],t[(e+1)%3],start,end);if(!hit)continue;const d=BigInt.asIntN(64,BigInt(i(start[0]-hit[0]))**2n+BigInt(i(start[2]-hit[2]))**2n);if(d<best){best=d;nodeIndex=id;edgeHint=e;}}
  }return{nodeIndex,edgeHint};
 };
 for(;;){if(++iterations>10000)throw new RangeError('Source DDA iteration domain exceeded');const zAcross=dx===0?dz:round32(Math.imul(xStep,dz),dx);let atZ=z,zStep=dz>=0?i(c-i(z-Math.imul(Math.trunc(z/c),c))):i(~i(z-Math.imul(Math.trunc(z/c),c)));let zBudget=Math.abs(zAcross);
  if(atZ>=0&&atZ<totalZ)for(;;){const r=cell(Math.trunc(x/c),Math.trunc(atZ/c));if(r.nodeIndex!==null)return r;zBudget=i(zBudget-Math.abs(zStep));atZ=i(atZ+zStep);if(zBudget<0||atZ<0||atZ>=totalZ)break;zStep=dz<0?-c:c;}
  const nextZ=dx===0?atZ:i(round64(BigInt(xStep)*BigInt(dz)+BigInt(z)*BigInt(dx),BigInt(dx)));xBudget=i(xBudget-Math.abs(xStep));if(xBudget<0)return empty;x=i(x+xStep);if(x<0||x>=totalX)return empty;xStep=dx<0?-c:c;z=nextZ;
 }
}

import {NATIVE_NAV_RECOVERY_SCENE as scene} from './native-navigation-recovery-profile';
import {nativeFlatNavPointNode} from './native-flat-navigation-resolver';
/**3df9d84 inclusive component bounds after the captured identity transform. */
export function nativeNavPointInBounds(bounds:{minimumX:number;minimumZ:number;width:number;height:number},point:NativeRawInt3){
 return point[0]>=bounds.minimumX&&point[0]<=i(bounds.minimumX+bounds.width)&&point[2]>=bounds.minimumZ&&point[2]<=i(bounds.minimumZ+bounds.height);
}
/**35b42bc current captured scene, frame0/region0. Other-mesh eligibility is tested before using key0. */
export function nativeCurrentArenaInitialNode(mesh:NativeFlatNavMesh,start:NativeRawInt3,end:NativeRawInt3,includeMask=129){
 if(includeMask!==scene.includeMask||mesh.frame!==0||mesh.localTransform!==false||[start[0],start[2],end[0],end[2]].some(v=>Math.abs(v)>scene.arenaAbsLimitRaw))return{kind:'unsupported'as const,reason:'outside-captured-initial-query-domain'};
 const eligible=scene.candidateOrder.filter(key=>{const row=scene.rows.find(r=>r.key===key)!;return nativeNavPointInBounds(row.bounds,start)||nativeNavPointInBounds(row.bounds,end);});
 if(eligible.some(key=>key!==0))return{kind:'unsupported'as const,reason:'other-native-mesh-eligible'};
 if(!eligible.includes(0))return{kind:'none'as const,nodeIndex:null,edgeHint:-1};
 const point=nativeFlatNavPointNode(mesh,start,includeMask,0);if(point!==null)return{kind:'point'as const,nodeIndex:point,edgeHint:-1};
 const segment=nativeFlatNavSegmentNode(mesh,start,end,includeMask,0);if(segment.nodeIndex===null)return{kind:'none'as const,nodeIndex:null,edgeHint:-1};
 return{kind:'segment'as const,...segment};
}
