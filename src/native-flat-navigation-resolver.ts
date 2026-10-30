/** Source frame0/key0/self-link ordinary step. Rare unported recovery paths fail closed. */
import {nativeNavSegmentsCrossXZ,nativeNavWallDirectionBlend,nativeNavWithinEdgeSlideRaw,type NativeRawInt3,type NativeMoveDirectionState} from './native-navigation-wall-kernels';
import {nativeDirectionDisplacementRaw,nativeFloorSquareRoot64} from './native-movement';
export interface NativeFlatNavNode {indices:readonly number[];flags:number;neighbors:readonly number[];}
export interface NativeFlatNavMesh {frame:0;localTransform:false;linkedKeys:readonly number[];grid:{columns:number;rows:number;cellSize:number;minimumX:number;minimumZ:number;cells:readonly (readonly number[])[]};vertices:readonly NativeRawInt3[];nodes:readonly NativeFlatNavNode[];}
const i=(n:number)=>n|0;
const cross=(a:NativeRawInt3,b:NativeRawInt3,c:NativeRawInt3)=>BigInt(i(b[0]-a[0]))*BigInt(i(c[2]-a[2]))-BigInt(i(b[2]-a[2]))*BigInt(i(c[0]-a[0]));
const same=(a:NativeRawInt3,b:NativeRawInt3)=>a[0]===b[0]&&a[2]===b[2];
const norm=(a:NativeRawInt3):[number,number,number]=>{const v=nativeDirectionDisplacementRaw({x:a[0],y:a[1],z:a[2]},1000);return[v.x,v.y,v.z];};
const sub=(a:NativeRawInt3,b:NativeRawInt3):[number,number,number]=>[i(a[0]-b[0]),i(a[1]-b[1]),i(a[2]-b[2])];
const add=(a:NativeRawInt3,b:NativeRawInt3):[number,number,number]=>[i(a[0]+b[0]),i(a[1]+b[1]),i(a[2]+b[2])];
const dot=(a:NativeRawInt3,b:NativeRawInt3)=>i(i(Math.imul(a[0],b[0])+Math.imul(a[1],b[1]))+Math.imul(a[2],b[2]));
const root=(n:bigint)=>Number(nativeFloorSquareRoot64(n));
const distance=(a:NativeRawInt3,b:NativeRawInt3,scale=1n)=>root((BigInt(i(a[0]-b[0]))**2n+BigInt(i(a[2]-b[2]))**2n)*scale);
function ratio(n:bigint,d:bigint):number {if(d===0n)throw Error('degenerate');const half=d/2n;return Number((n+(((n<0n)!==(d<0n))?-half:half))/d);}
export function nativeNavLineIntersectionRaw(a:NativeRawInt3,b:NativeRawInt3,c:NativeRawInt3,d:NativeRawInt3):[number,number,number]|null {
 const ab=sub(b,a),cd=sub(d,c);const denominator=BigInt(ab[0])*BigInt(cd[2])-BigInt(ab[2])*BigInt(cd[0]);if(denominator===0n)return null;
 const numerator=BigInt(c[0]-a[0])*BigInt(cd[2])-BigInt(c[2]-a[2])*BigInt(cd[0]);return a.map((v,j)=>i(v+ratio(BigInt(ab[j])*numerator,denominator)))as[number,number,number];
}
/**3df4a68→3df4c64: source grid order, X/Z inclusion then layer masks. */
export function nativeFlatNavPointNode(mesh:NativeFlatNavMesh,point:NativeRawInt3,includeMask=129,excludeMask=0):number|null {
 if(mesh.frame!==0||mesh.localTransform!==false)return null;
 const g=mesh.grid,x=Math.trunc(i(point[0]-g.minimumX)/g.cellSize),z=Math.trunc(i(point[2]-g.minimumZ)/g.cellSize);
 if(x<0||z<0||x>=g.columns||z>=g.rows)return null;
 for(const n of g.cells[z*g.columns+x]){const node=mesh.nodes[n],t=node.indices.map(j=>mesh.vertices[j]);if(![0,1,2].every(j=>cross(t[j],t[(j+1)%3],point)<=0n))continue;if((node.flags&includeMask)!==0&&((excludeMask|0)<1||(node.flags&excludeMask)===0))return n;}
 return null;
}
/** Source ordinary step with caller-selected node and prepared MoveDirectionState.
 * Command updates are separate; this does not turn candidate displacement into a new input request. */
export function nativeFlatNavResolve(mesh:NativeFlatNavMesh,initialNode:number,start:NativeRawInt3,end:NativeRawInt3,inputState:NativeMoveDirectionState,includeMask=129){
 if(mesh.frame!==0||mesh.localTransform!==false||(mesh.linkedKeys.length!==1||mesh.linkedKeys[0]!==0)||end[1]!==start[1]||Math.abs(end[0]-start[0])>3000||Math.abs(end[2]-start[2])>3000)return {status:'unsupported'as const,reason:'outside-admitted-frame-step',state:inputState,contacted:false,steps:0};
 let state:NativeMoveDirectionState={active:inputState.active,vectors:[[...inputState.vectors[0]],[...inputState.vectors[1]],[...inputState.vectors[2]],[...inputState.vectors[3]]]};let contacted=false;let steps=0;const visited=new Set<number>();
 const tri=(n:number)=>mesh.nodes[n].indices.map(j=>mesh.vertices[j])as[NativeRawInt3,NativeRawInt3,NativeRawInt3];
 const inside=(n:number,p:NativeRawInt3)=>{const t=tri(n);return[0,1,2].every(j=>cross(t[j],t[(j+1)%3],p)<=0n);};
 const height=(n:number,p:NativeRawInt3)=>{const[a,b,c]=tri(n);const den=cross(a,b,c);if(den===0n)throw Error('degenerate-height');const wa=cross(p,b,c),wb=cross(a,p,c),wc=den-wa-wb;return i(ratio(wa*BigInt(a[1])+wb*BigInt(b[1])+wc*BigInt(c[1]),den));};
 const atHeight=(n:number,p:NativeRawInt3):[number,number,number]=>[p[0],height(n,p),p[2]];
 const neighbor=(n:number,edge:number)=>{const ids=mesh.nodes[n].indices,a=ids[edge],b=ids[(edge+1)%3];for(const j of mesh.nodes[n].neighbors){const x=mesh.nodes[j];if((x.flags&includeMask)===0)continue;for(let k=0;k<3;k++)if(x.indices[k]===b&&x.indices[(k+1)%3]===a)return{node:j,edge:k};}return null;};
 const fan=(n:number,vertexId:number)=>{const out:{node:number;index:number}[]=[],seen=new Set<number>();const visit=(j:number)=>{if(seen.has(j))return;seen.add(j);const index=mesh.nodes[j].indices.indexOf(vertexId);if(index<0)return;out.push({node:j,index});for(const k of mesh.nodes[j].neighbors)if((mesh.nodes[k].flags&includeMask)!==0)visit(k);};visit(n);return out;};
 const block=(n:number,edge:number,from:NativeRawInt3,to:NativeRawInt3,recurse=true,baseline:NativeRawInt3=from):[number,number,number]=>{
  if(++steps>256)throw Error('step-budget');const t=tri(n),a=t[edge],b=t[(edge+1)%3];const tangent=norm([i(b[0]-a[0]),0,i(b[2]-a[2])]);const delta=sub(to,from);delta[1]=0;
  const basis=state.active?state.vectors[1]:delta;let signed=distance(to,from)*1000;if(dot(tangent,basis)<0)signed=-signed;
  const chosen:NativeRawInt3=signed<0?tangent.map(v=>i(-v))as[number,number,number]:tangent;
  if(state.active){if(dot(chosen,state.vectors[0])<0)signed=0;else state={active:true,vectors:[chosen,state.vectors[1],state.vectors[2],state.vectors[3]]};}
  else state={active:true,vectors:[chosen,nativeNavWallDirectionBlend(norm(delta),chosen),state.vectors[3],state.vectors[3]]};
  contacted=true;let anchor=nativeNavLineIntersectionRaw(a,b,from,to);let subtractTravel=true;
  if(anchor===null){
   if(cross(a,b,from)!==0n||cross(a,b,to)!==0n)return [...from];
   const near=signed>=0?a:b,far=signed>=0?b:a;
   if(Math.abs(dot(sub(far,near),tangent))>Math.abs(dot(sub(to,near),tangent))){anchor=[...to];signed=0;subtractTravel=false;}else anchor=[...far];
  }
  if(subtractTravel){const consumed=distance(from,anchor,1000000n);signed=signed>=0?Math.max(0,signed-consumed):Math.min(0,signed+consumed);}
  const lo=-distance(a,anchor,1000000n),hi=distance(b,anchor,1000000n);
  if(signed>=lo&&signed<=hi){const result=nativeNavWithinEdgeSlideRaw(anchor,tangent,signed);if(!inside(n,result)){for(const radius of [1,4])for(let dx=-radius;dx<=radius;dx++)for(let dz=-radius;dz<=radius;dz++){const fixed:[number,number,number]=[i(result[0]+dx),result[1],i(result[2]+dz)];if(inside(n,fixed))return fixed;}throw Error('extended-wall-recovery');}return atHeight(n,result);}
  let corner:NativeRawInt3,limit:number,nextEdge:number;
  if(signed<lo){corner=a;limit=lo;nextEdge=(edge+2)%3;}else{corner=b;limit=hi;nextEdge=(edge+1)%3;}
  const remainder=nativeNavWithinEdgeSlideRaw([0,0,0],tangent,i(signed-limit));const next=neighbor(n,nextEdge);
  if(next){if(visited.has(next.node))return [...baseline];visited.add(n);return resolve(next.node,corner,add(corner,remainder),next.edge);}
  if(recurse&&dot(norm(sub(t[(edge+2)%3],corner)),remainder)>0){visited.add(n);return block(n,nextEdge,corner,add(corner,remainder),false,baseline);}
  return atHeight(n,corner);
 };
 const resolve=(node:number,from:NativeRawInt3,to:NativeRawInt3,hint=-1):[number,number,number]=>{
  let n=node;let search=hint<0?0:hint;let count=hint<0?3:2;
  for(;;){if(++steps>256)throw Error('step-budget');const t=tri(n),vi=t.findIndex(p=>same(p,from));
   if(vi>=0){const fs=fan(n,mesh.nodes[n].indices[vi]);let found=false;
    for(const f of fs){if(visited.has(f.node))continue;const z=tri(f.node),c=z[f.index],next=z[(f.index+1)%3],prev=z[(f.index+2)%3];if(cross(c,prev,to)>=0n&&cross(c,next,to)<=0n){n=f.node;search=(f.index+1)%3;count=1;found=true;break;}}
    if(!found){let best:{node:number;edge:number}|null=null;let bestValue=-2000001;
     for(const f of fs){if(visited.has(f.node))continue;const z=tri(f.node),v=norm(sub(to,z[f.index])),a=norm(sub(z[(f.index+1)%3],z[f.index])),b=norm(sub(z[(f.index+2)%3],z[f.index]));const da=dot(v,a),db=dot(v,b),value=Math.max(da,db);if(value>bestValue){bestValue=value;best={node:f.node,edge:da>db?f.index:(f.index+2)%3};}}
     if(best)return block(best.node,best.edge,from,to);return [...from];
    }
   }
   const z=tri(n);let edge=-1;for(let k=0;k<count;k++){const e=(search+k)%3;if(nativeNavSegmentsCrossXZ(z[e],z[(e+1)%3],from,to)){edge=e;break;}}
   if(edge<0){if(inside(n,to))return atHeight(n,to);for(let e=0;e<3;e++)if(cross(z[e],z[(e+1)%3],from)===0n&&cross(z[e],z[(e+1)%3],to)===0n)return block(n,e,from,to);return [...from];}
   const next=neighbor(n,edge);if(!next)return block(n,edge,from,to);n=next.node;search=(next.edge+1)%3;count=2;
  }
 };
 try{if((mesh.nodes[initialNode].flags&includeMask)===0)throw Error('initial-layer');if(!inside(initialNode,start))throw Error('initial-point-not-in-node');const position=resolve(initialNode,start,end);if(!contacted)state={...state,active:false};return{status:'resolved'as const,position,state,contacted,steps};}
 catch(error){return{status:'unsupported'as const,reason:(error as Error).message,state:inputState,contacted:false,steps};}
}
