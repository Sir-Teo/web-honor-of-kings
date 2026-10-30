import {NATIVE_MONSTER_OVERHEAD_PROFILE as inputs} from './native-monster-overhead-profile';
import {NATIVE_MONSTER_OVERHEAD_MESH_PROFILE as meshes} from './native-monster-overhead-mesh-profile';
import {nativeMonsterOverheadProfileKey} from './native-monster-overhead-selection';
import {planNativeMonsterOverhead,type NativeMonsterOverheadPlannerGuards,type NativeMonsterOverheadMeshProfileKey} from './native-monster-overhead-planner';

export interface NativeMonsterOverheadMode {isMengJingZhouHuiMap:boolean;isSoulGrow:boolean}
interface ActorHud {resolved:boolean;hudType?:number;hudHeightWorld?:number}
export function resolveNativeMonsterOverhead(key:string,mode?:NativeMonsterOverheadMode){
 const primary=inputs.actors.primary as Readonly<Record<string,ActorHud>>,alternate=inputs.actors.alternate as Readonly<Record<string,ActorHud>>;
 const row=primary[key]??alternate[key];if(!row?.resolved||row.hudType===undefined)return;
 if(row.hudType===4&&!mode)return;
 const profile=nativeMonsterOverheadProfileKey(row.hudType,{ordinaryPrefabRoute:true,
  isMengJingZhouHuiMap:mode?.isMengJingZhouHuiMap??false,isSoulGrow:mode?.isSoulGrow??false});
 return profile?{profile,hudHeightWorld:row.hudHeightWorld}:undefined;
}

type Plan=ReturnType<typeof planNativeMonsterOverhead>;
export interface NativeMonsterHudCanvasCell {
 role:string;url:string;alpha:number;clip:{x:number;y:number;width:number;height:number};
 normalizedImageTransform:[number,number,number,number,number,number];sourceTriangles:number[];
 sampledTexture?:{constantU?:number;constantV?:number};
}
function close(a:number,b:number){return Math.abs(a-b)<=1e-9*Math.max(1,Math.abs(a),Math.abs(b));}
/** Consolidate only two source triangles that cover one affine rectangular cell.
 * A single rectangular clip avoids adding an antialiased seam along their shared diagonal. */
export function nativeMonsterHudCanvasCells(plan:Plan):NativeMonsterHudCanvasCell[]{
 const cells:NativeMonsterHudCanvasCell[]=[];
 const ordered=[...plan].sort((a,b)=>a.sortingOrder-b.sortingOrder||b.rootLocalZ-a.rootLocalZ);
 for(const node of ordered){
  const indices=node.localMesh.triangles;
  if(indices.length%6)throw new RangeError('Unsupported unpaired monster HUD triangles');
  for(let offset=0;offset<indices.length;offset+=6){
   const pair=indices.slice(offset,offset+6),unique=[...new Set(pair)];
   if(unique.length!==4||pair.some(i=>!Number.isInteger(i)||!node.screenPositions[i]||!node.pngUV[i]||!node.localMesh.colors[i]))throw new RangeError('Unsupported monster HUD cell topology');
   const points=unique.map(i=>node.screenPositions[i]),xs=points.map(p=>p[0]),ys=points.map(p=>p[1]);
   const x=Math.min(...xs),y=Math.min(...ys),width=Math.max(...xs)-x,height=Math.max(...ys)-y;
   if(![x,y,width,height].every(Number.isFinite))throw new RangeError('Nonfinite monster HUD geometry');
   if(width===0||height===0)continue;
   if(points.some(([px,py])=>!(close(px,x)||close(px,x+width))||!(close(py,y)||close(py,y+height))))throw new RangeError('Monster HUD cell is not rectangular');
   const shared=pair.slice(0,3).filter(i=>pair.slice(3).includes(i));
   if(shared.length!==2){throw new RangeError('Monster HUD triangles do not share a diagonal');}
   const [diagonalA,diagonalB]=shared.map(i=>node.screenPositions[i]);
   if(close(diagonalA[0],diagonalB[0])||close(diagonalA[1],diagonalB[1]))throw new RangeError('Monster HUD pair shares an edge instead of a diagonal');
   const alpha=node.localMesh.colors[pair[0]][3];
   for(const i of unique){const color=node.localMesh.colors[i];if(color.slice(0,3).some(v=>v!==1)||color[3]!==alpha)throw new RangeError('Unsupported varying monster HUD color');}
   if(!Number.isFinite(alpha)||alpha<0||alpha>1)throw new RangeError('Unsupported monster HUD alpha');
   const [i0,i1,i2]=pair,[p0,p1,p2]=[i0,i1,i2].map(i=>node.screenPositions[i]);
   const mapped=new Map(unique.map(i=>[i,[...node.pngUV[i]]]));
   const us=unique.map(i=>mapped.get(i)![0]),vs=unique.map(i=>mapped.get(i)![1]);
   const sampledTexture:NativeMonsterHudCanvasCell['sampledTexture']={};
   if(us.every(u=>u===us[0])){
    sampledTexture.constantU=us[0];
    const vAlongY=unique.every(i=>close(mapped.get(i)![1],node.pngUV[unique.find(j=>close(node.screenPositions[j][1],node.screenPositions[i][1]))!][1]));
    // A collapsed texture column can still cover a wide destination cell.
    for(const i of unique)mapped.get(i)![0]=vAlongY?(node.screenPositions[i][0]-x)/width:(node.screenPositions[i][1]-y)/height;
   }
   if(vs.every(v=>v===vs[0])){
    sampledTexture.constantV=vs[0];
    const uAlongX=sampledTexture.constantU!==undefined||unique.every(i=>close(mapped.get(i)![0],node.pngUV[unique.find(j=>close(node.screenPositions[j][0],node.screenPositions[i][0]))!][0]));
    for(const i of unique)mapped.get(i)![1]=uAlongX?(node.screenPositions[i][1]-y)/height:(node.screenPositions[i][0]-x)/width;
   }
   const [s0,s1,s2]=[i0,i1,i2].map(i=>mapped.get(i)!);
   const sx1=s1[0]-s0[0],sy1=s1[1]-s0[1],sx2=s2[0]-s0[0],sy2=s2[1]-s0[1];
   const det=sx1*sy2-sx2*sy1;if(det===0)throw new RangeError('Degenerate monster HUD texture cell');
   const dx1=p1[0]-p0[0],dy1=p1[1]-p0[1],dx2=p2[0]-p0[0],dy2=p2[1]-p0[1];
   const a=(dx1*sy2-dx2*sy1)/det,b=(dy1*sy2-dy2*sy1)/det,
    c=(dx2*sx1-dx1*sx2)/det,d=(dy2*sx1-dy1*sx2)/det,
    e=p0[0]-a*s0[0]-c*s0[1],f=p0[1]-b*s0[0]-d*s0[1];
   if(![a,b,c,d,e,f].every(Number.isFinite))throw new RangeError('Nonfinite monster HUD image transform');
   for(const i of unique){const [u,v]=mapped.get(i)!,p=node.screenPositions[i];if(!close(a*u+c*v+e,p[0])||!close(b*u+d*v+f,p[1]))throw new RangeError('Non-affine monster HUD cell');}
   cells.push({role:node.role,url:node.url,alpha,clip:{x,y,width,height},normalizedImageTransform:[a,b,c,d,e,f],sourceTriangles:pair,
    ...(Object.keys(sampledTexture).length?{sampledTexture}:{})});
  }
 }
 return cells;
}

/** Explicit browser selection of original ordinary Sprite3D behavior. Native
 * hotfix/tint/visibility variants and multibar fill resolution remain external. */
export const NATIVE_BROWSER_MONSTER_HUD_GUARDS:NativeMonsterOverheadPlannerGuards={
 ordinaryOriginalMethodsNoHotfix:true,preparedMeshDimensionsAndPixelScale:true,spriteInfoPresentAndUvCacheAbsent:true,
 managedBuffersAvailable:true,defaultTriangleTemplateAdmitted:true,selectedProfileAdmitted:true,visibilityAdmitted:true,
 ordinaryDefaultNodeTransforms:true,hpFillSetterApplied:true,ordinaryOrthographic50:true,authoredWhiteRgbAndNoRuntimeTintOverride:true,
};

export class NativeMonsterOverheadRenderer {
 private images=new Map<string,HTMLImageElement>();
 private sampledImages=new Map<string,HTMLCanvasElement>();
 async load(){
  const urls=new Set(Object.values(meshes.profiles).flatMap(nodes=>nodes.map(node=>node.url)));
  await Promise.all([...urls].map(async url=>{const image=new Image();image.src=url;await image.decode();this.images.set(url,image);}));
 }
 draw(ctx:CanvasRenderingContext2D,profile:NativeMonsterOverheadMeshProfileKey,anchor:{x:number;y:number},viewportHeight:number,fill:number){
  const plan=planNativeMonsterOverhead(profile,anchor,viewportHeight,fill,NATIVE_BROWSER_MONSTER_HUD_GUARDS),cells=nativeMonsterHudCanvasCells(plan);
  let draws=0;
  for(const cell of cells){
   let image:CanvasImageSource|undefined=this.images.get(cell.url);if(!image)continue;
   if(cell.sampledTexture){
    const key=JSON.stringify([cell.url,cell.sampledTexture]),original=this.images.get(cell.url)!;
    let sampled=this.sampledImages.get(key);
    if(!sampled){
     sampled=document.createElement('canvas');const {constantU,constantV}=cell.sampledTexture;
     sampled.width=constantU===undefined?original.naturalWidth:1;sampled.height=constantV===undefined?original.naturalHeight:1;
     const sample=sampled.getContext('2d');if(!sample)throw new Error('Monster HUD sampling canvas unavailable');
     const sx=constantU===undefined?0:Math.max(.5,Math.min(original.naturalWidth-.5,constantU*original.naturalWidth))-.5;
     const sy=constantV===undefined?0:Math.max(.5,Math.min(original.naturalHeight-.5,constantV*original.naturalHeight))-.5;
     sample.drawImage(original,sx,sy,constantU===undefined?original.naturalWidth:1,constantV===undefined?original.naturalHeight:1,0,0,sampled.width,sampled.height);
     this.sampledImages.set(key,sampled);
    }
    image=sampled;
   }
   const {x,y,width,height}=cell.clip;
   ctx.save();ctx.globalAlpha*=cell.alpha;ctx.beginPath();ctx.rect(x,y,width,height);ctx.clip();
   ctx.transform(...cell.normalizedImageTransform);ctx.drawImage(image,0,0,1,1);ctx.restore();draws++;
  }
  return{profile,cells:cells.length,draws,triangles:plan.reduce((n,node)=>n+node.localMesh.triangles.length/3,0),
   compositingPolicy:'source-order-then-local-z-affine-cells' as const,fillAdapter:'ordinary-single-bar-current-over-maximum' as const};
 }
 dispose(){this.images.clear();this.sampledImages.clear();}
}
