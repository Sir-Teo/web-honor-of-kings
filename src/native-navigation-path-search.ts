/** Source3df28b0/3df2d6c/4346254, explicit fresh/reset mode2 and mode34false. */
import{nativeFloorSquareRoot64}from'./native-movement';
import{nativeFlatNavPointNode,type NativeFlatNavMesh}from'./native-flat-navigation-resolver';
import type{NativeRawInt3}from'./native-navigation-wall-kernels';
import{nativePathEndpointEdgeCost}from'./native-path-endpoint-cost';
import{nativeNavPathQueuePush,nativeNavPathQueuePop,type NativeNavPathQueueEntry}from'./native-navigation-path-queue';
import{nativePreparedCorridorFunnel}from'./native-navigation-path-funnel';
const u=(n:number)=>n>>>0,i=(n:number)=>n|0;
interface RecordState{id:number;parentId:number|null;cost:number;heuristic:number;edgeCost:number;seen:boolean;special:boolean}
/** The caller supplies the finite original adjacency words independently of collision neighbors. */
export interface NativePreparedPathMesh extends NativeFlatNavMesh {nodes:(NativeFlatNavMesh['nodes'][number]&{neighborRawCostBits:readonly number[]})[]}
export function nativePreparedSameMeshSearch(mesh:NativePreparedPathMesh,start:NativeRawInt3,target:NativeRawInt3,includeMask=129,campPenaltyTag=0){
 const unsupported=(reason:string)=>({status:'unsupported'as const,reason});
 if(mesh.frame!==0||mesh.localTransform!==false||mesh.nodes.length!==1323||[...start,...target].some(n=>!Number.isInteger(n)||Math.abs(n)>100000)||![0,1,2].includes(campPenaltyTag))return unsupported('outside-captured-path-domain');
 if(includeMask!==129||mesh.nodes.some(n=>n.neighbors.length!==n.neighborRawCostBits.length))return unsupported('outside-captured-layer-adjacency');
 const startNode=nativeFlatNavPointNode(mesh,start,includeMask),goalNode=nativeFlatNavPointNode(mesh,target,includeMask);
 if(startNode===null||goalNode===null)return unsupported('endpoint-point-query-not-admitted');
 const records:RecordState[]=mesh.nodes.map((_,id)=>({id,parentId:null,cost:0,heuristic:0,edgeCost:0,seen:false,special:false}));records[startNode].special=true;records[goalNode].special=true;
 const queue:NativeNavPathQueueEntry[]=[];let operations=0,expandedCount=0;
 const count=()=>{if(++operations>100000)throw Error('path-operation-domain');};
 const center=(id:number):NativeRawInt3=>{const t=mesh.nodes[id].indices.map(v=>mesh.vertices[v]);return[0,1,2].map(d=>i(Math.trunc(t.reduce((n,p)=>n+p[d],0)/3)))as[number,number,number];};
 const heuristic=(id:number)=>{const c=center(id);return u(Number(nativeFloorSquareRoot64(BigInt.asIntN(64,c.reduce((n,v,j)=>n+BigInt(i(target[j]-v))**2n,0n)))));};
 // Node24 is packed in raw data, not included in the historical collision mesh. Scope tag0 avoids that missing field.
 if(campPenaltyTag!==0)return unsupported('nonzero-camp-tag-needs-node24-profile');
 const push=(id:number)=>{count();nativeNavPathQueuePush(queue,records,id);};
 const propagate=(id:number,chain=new Set<number>())=>{count();if(chain.has(id))throw Error('cyclic-relaxation-parent');const r=records[id];if(r.parentId===null)throw Error('missing-relaxation-parent');r.cost=u(records[r.parentId].cost+r.edgeCost);push(id);const nextChain=new Set(chain);nextChain.add(id);for(const child of mesh.nodes[id].neighbors){if((mesh.nodes[child].flags&includeMask)!==0&&records[child].seen&&records[child].parentId===id)propagate(child,nextChain);}};
 const expand=(id:number)=>{count();const r=records[id],node=mesh.nodes[id];for(let k=node.neighbors.length-1;k>=0;k--){const neighborId=node.neighbors[k],neighbor=records[neighborId];if((mesh.nodes[neighborId].flags&includeMask)===0||neighborId===id)continue;
  const raw=node.neighborRawCostBits[k];let cost=raw&0x3fffffff;if(r.special||neighbor.special){const selected=nativePathEndpointEdgeCost(mesh,id,neighborId,raw,startNode,goalNode,start,target);if(selected.status!=='resolved')throw Error(selected.reason);cost=selected.cost;}
  if(!neighbor.seen){neighbor.parentId=id;neighbor.seen=true;neighbor.edgeCost=cost;neighbor.cost=u(r.cost+cost);neighbor.heuristic=heuristic(neighborId);push(neighborId);}
  else if(u(r.cost+cost)<neighbor.cost){neighbor.parentId=id;neighbor.edgeCost=cost;propagate(neighborId);}
  else{const reverseIndex=mesh.nodes[neighborId].neighbors.indexOf(id);if(reverseIndex>=0){const reverseCost=mesh.nodes[neighborId].neighborRawCostBits[reverseIndex]&0x3fffffff;if(u(neighbor.cost+reverseCost)<r.cost){r.parentId=neighborId;r.edgeCost=reverseCost;propagate(id);}}}
 }};
 const corridor=(last:number)=>{const ids:number[]=[],seen=new Set<number>();let p:number|null=last;while(p!==null){if(seen.has(p)||ids.length>512)throw Error('corridor-parent-domain');seen.add(p);ids.push(p);p=records[p].parentId;}return ids.reverse();};
 const outputRecords=()=>records.filter(r=>r.seen||r.special).map(r=>({id:r.id,parentId:r.parentId,g:r.cost,h:r.heuristic,edgeCost:r.edgeCost,flags:(r.seen?'01':'00')+(r.special?'01':'00')}));
 try{
  if(startNode===goalNode)return{status:'resolved'as const,corridorNodeIds:[startNode],expandedCount:0,pathLayerFlags:0,records:outputRecords()};
  const initial=records[startNode];initial.seen=true;initial.heuristic=heuristic(startNode);expand(startNode);expandedCount++;let current=nativeNavPathQueuePop(queue);if(current===null)return{status:'no-path'as const,corridorNodeIds:[],expandedCount,records:outputRecords()};
  for(;;){count();expandedCount++;if(current===null)return{status:'no-path'as const,corridorNodeIds:[],expandedCount,records:outputRecords()};if(current===goalNode){const ids=corridor(current);return{status:'resolved'as const,corridorNodeIds:ids,expandedCount,pathLayerFlags:ids.slice(0,-1).reduce((flags,id)=>u(flags|mesh.nodes[id].flags),0),records:outputRecords()};}expand(current);if(queue.length===0)return{status:'no-path'as const,corridorNodeIds:[],expandedCount,records:outputRecords()};current=nativeNavPathQueuePop(queue);}
 }catch(error){return unsupported((error as Error).message);}
}
/** Search→source portal/funnel. Mode2/mode34false/tag0 are explicit prepared inputs, not a live bot claim. */
export function nativePreparedSameMeshPath(mesh:NativePreparedPathMesh,start:NativeRawInt3,target:NativeRawInt3){
 const search=nativePreparedSameMeshSearch(mesh,start,target);if(search.status!=='resolved')return search;
 const funnel=nativePreparedCorridorFunnel(mesh,search.corridorNodeIds,start,target);if(funnel.status!=='resolved')return funnel;
 return{status:'resolved'as const,pointsRawInt3:funnel.pointsRawInt3,corridorNodeIds:search.corridorNodeIds,expandedCount:search.expandedCount,pathLayerFlags:search.pathLayerFlags,usedFunnel:funnel.usedFunnel};
}
