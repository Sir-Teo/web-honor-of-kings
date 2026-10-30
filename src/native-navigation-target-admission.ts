/** Positive ordinary35b5ac0 point-target subset, before native path request. */
import{nativeFlatNavPointNode,type NativeFlatNavMesh}from'./native-flat-navigation-resolver';
import type{NativeRawInt3}from'./native-navigation-wall-kernels';
export function nativePreparedPointPathTarget(mesh:NativeFlatNavMesh,current:NativeRawInt3,target:NativeRawInt3,entityE7:boolean){
 if(entityE7||mesh.frame!==0||mesh.localTransform!==false||mesh.nodes.length!==1323||[...current,...target].some(v=>!Number.isInteger(v)||Math.abs(v)>100000))return{status:'unsupported'as const,reason:'outside-ordinary-point-target-domain'};
 const currentNode=nativeFlatNavPointNode(mesh,current,129,0),targetNode=nativeFlatNavPointNode(mesh,target,129,0);if(currentNode===null||targetNode===null)return{status:'unsupported'as const,reason:'point-target-not-admitted'};
 return{status:'resolved'as const,targetRawInt3:[...target]as[number,number,number],controllerFlag67:true,currentNode,targetNode};
}
