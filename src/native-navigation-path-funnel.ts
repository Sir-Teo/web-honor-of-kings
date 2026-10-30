/** Exact same-mesh corridor/portal and funnel stage; path search remains caller-owned. */
import type {NativeFlatNavMesh} from './native-flat-navigation-resolver';
import type {NativeRawInt3} from './native-navigation-wall-kernels';
const i=(x:number)=>x|0;
const copy=(p:NativeRawInt3):[number,number,number]=>[...p];
const same=(a:NativeRawInt3,b:NativeRawInt3)=>a[0]===b[0]&&a[1]===b[1]&&a[2]===b[2];
/**434ff40 signed64 XZ area, after signed32 component differences. */
const area=(a:NativeRawInt3,b:NativeRawInt3,c:NativeRawInt3)=>BigInt.asIntN(64,BigInt(i(b[0]-a[0]))*BigInt(i(c[2]-a[2]))-BigInt(i(b[2]-a[2]))*BigInt(i(c[0]-a[0])));
export function nativePreparedPortalFunnel(leftInput:readonly NativeRawInt3[],rightInput:readonly NativeRawInt3[]){
 if(leftInput.length!==rightInput.length||leftInput.length>1026)return{status:'unsupported'as const,reason:'portal-count-domain'};
 let left=leftInput.map(copy),right=rightInput.map(copy);const output:[number,number,number][]=[];
 //3df3a50 prunes initial repeated/collinear/same-side portals before choosing handedness.
 for(;;){
  if(left.length<4)return{status:'rejected'as const,pointsRawInt3:output};
  let selected:NativeRawInt3;
  if(same(left[1],left[2])){if(same(right[1],right[2])){left.splice(1,1);right.splice(1,1);continue;}selected=right[2];}else selected=left[2];
  if(area(left[0],left[1],right[1])===0n||((area(left[1],right[1],selected)<=0n)===(area(left[1],right[1],left[0])<=0n))){left.splice(1,1);right.splice(1,1);continue;}
  if(area(left[0],left[1],right[1])>=0n)[left,right]=[right,left];
  break;
 }
 output.push(copy(left[0]));let apex=copy(left[0]),l=copy(left[1]),r=copy(right[1]),leftIndex=1,rightIndex=1;
 let iterations=0;
 for(let index=2;index<left.length;index++){
  if(output.length>2000)break;
  if(++iterations>100000)return{status:'unsupported'as const,reason:'funnel-iteration-domain'};
  const nextL=left[index],nextR=right[index];
  if(area(apex,r,nextR)>=0n){
   if(same(apex,r)||area(apex,l,nextR)<=0n){r=copy(nextR);rightIndex=index;}
   else{output.push(copy(l));apex=copy(l);r=copy(l);rightIndex=leftIndex;index=leftIndex;continue;}
  }
  if(area(apex,l,nextL)<=0n){
   if(same(apex,l)||area(apex,r,nextL)>=0n){l=copy(nextL);leftIndex=index;}
   else{output.push(copy(r));apex=copy(r);l=copy(r);leftIndex=rightIndex;index=rightIndex;}
  }
 }
 output.push(copy(left[left.length-1]));return{status:'resolved'as const,pointsRawInt3:output};
}
/**3df341c→3df30c8→3df3140. Supply source-selected ordered node IDs, never an arbitrary A* claim. */
export function nativePreparedCorridorFunnel(mesh:NativeFlatNavMesh,corridorNodeIds:readonly number[],start:NativeRawInt3,end:NativeRawInt3){
 if(mesh.frame!==0||mesh.localTransform!==false||corridorNodeIds.length===0||corridorNodeIds.length>512||corridorNodeIds.some(n=>!Number.isInteger(n)||n<0||n>=mesh.nodes.length)||[...start,...end].some(v=>!Number.isInteger(v)||v!==(v|0)))return{status:'unsupported'as const,reason:'corridor-frame-domain'};
 const center=(n:number):[number,number,number]=>{const t=mesh.nodes[n].indices.map(v=>mesh.vertices[v]);return[0,1,2].map(k=>i(Math.trunc((t[0][k]+t[1][k]+t[2][k])/3)))as[number,number,number];};
 if(corridorNodeIds.length===1)return{status:'resolved'as const,pointsRawInt3:[copy(start),copy(end)],corridorNodeIds:[...corridorNodeIds],usedFunnel:false};
 const left:[number,number,number][]=[copy(start)],right:[number,number,number][]=[copy(start)];
 for(let k=0;k<corridorNodeIds.length-1;k++){
  const a=mesh.nodes[corridorNodeIds[k]].indices,b=mesh.nodes[corridorNodeIds[k+1]].indices;let edge=-1;
  for(let e=0;e<3;e++){if([0,1,2].some(j=>b[j]===a[(e+1)%3]&&b[(j+1)%3]===a[e])){edge=e;break;}}
  if(edge>=0){left.push(copy(mesh.vertices[a[edge]]));right.push(copy(mesh.vertices[a[(edge+1)%3]]));}
  else{const ca=center(corridorNodeIds[k]),cb=center(corridorNodeIds[k+1]);left.push(ca,cb);right.push(copy(ca),copy(cb));}
 }
 left.push(copy(end));right.push(copy(end));const result=nativePreparedPortalFunnel(left,right);
 if(result.status==='unsupported')return result;
 return{status:'resolved'as const,pointsRawInt3:result.status==='resolved'?result.pointsRawInt3:[copy(start),copy(end)],corridorNodeIds:[...corridorNodeIds],usedFunnel:result.status==='resolved'};
}
