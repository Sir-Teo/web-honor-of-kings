import {NATIVE_MONSTER_OVERHEAD_MESH_PROFILE as source} from './native-monster-overhead-mesh-profile';
import {nativeMonsterSpriteMesh,type NativeMonsterSpriteMeshGuards} from './native-monster-sprite-mesh';
export type NativeMonsterOverheadMeshProfileKey=keyof typeof source.profiles;
export interface NativeMonsterOverheadPlannerGuards extends NativeMonsterSpriteMeshGuards {
 selectedProfileAdmitted:true;visibilityAdmitted:true;ordinaryDefaultNodeTransforms:true;
 hpFillSetterApplied:true;ordinaryOrthographic50:true;authoredWhiteRgbAndNoRuntimeTintOverride:true;
}
/** A prepared drawing plan. Caller owns mode/profile choice, wounded visibility and final compositing. */
export function planNativeMonsterOverhead(profileKey:NativeMonsterOverheadMeshProfileKey,anchor:{x:number;y:number},viewportHeight:number,hpFill:number,guards:NativeMonsterOverheadPlannerGuards){
 for(const key of ['selectedProfileAdmitted','visibilityAdmitted','ordinaryDefaultNodeTransforms','hpFillSetterApplied','ordinaryOrthographic50','authoredWhiteRgbAndNoRuntimeTintOverride'] as const)
  if(guards?.[key]!==true)throw new RangeError('All conditional monster HUD planner guards required');
 if(!Object.hasOwn(source.profiles,profileKey))throw new RangeError('Unadmitted monster HUD profile');
 if(![anchor.x,anchor.y,viewportHeight,hpFill].every(Number.isFinite)||viewportHeight<=0)throw new RangeError('Finite anchor/fill and positive viewport required');
 const scale=viewportHeight/100;
 return source.profiles[profileKey].map(node=>{
  if(node.input.color.slice(0,3).some(c=>c!==1))throw new RangeError('Unadmitted Canvas RGB tint');
  const input={...node.input,uv:[...node.input.uv],color:[...node.input.color],fill:node.role==='hp'?hpFill:1};
  const localMesh=nativeMonsterSpriteMesh(input,guards),[lx,ly]=node.rootRelativePosition;
  const uv=node.input.uv,ax=uv[2]-uv[0],ay=uv[3]-uv[1],bx=uv[4]-uv[0],by=uv[5]-uv[1],det=ax*by-ay*bx;
  if(det===0)throw new RangeError('Degenerate exported atlas basis');
  // Exported PNGs orient source TL/TR/BL to (0,0)/(1,0)/(0,1), including rotated atlas crops.
  const pngUV=localMesh.uvs.map(([u,v])=>{const x=u-uv[0],y=v-uv[1];return[(x*by-y*bx)/det,(ax*y-ay*x)/det];});
  return{role:node.role,url:node.url,sortingOrder:node.sortingOrder,rootLocalZ:node.rootRelativePosition[2],localMesh,
   screenPositions:localMesh.positions.map(([x,y])=>[anchor.x+(x+lx)*scale,anchor.y-(y+ly)*scale]),pngUV};
 });
}
