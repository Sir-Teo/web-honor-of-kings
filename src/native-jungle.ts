import {configureNativeJungleEffect,attachNativeJungleEffectColors,advanceNativeJungleEffects} from './native-jungle-effects';
import * as THREE from 'three';
import {OBJLoader} from 'three/addons/loaders/OBJLoader.js';
import {clone as cloneSkeleton} from 'three/addons/utils/SkeletonUtils.js';
import {createNativeHeroRig,type RigData} from './native-hero';
import {compileNativeAnimation} from './native-animation';
import {NATIVE_JUNGLE_BY_CFG_DIFFICULTY} from './native-jungle-asset-profile';
import {NATIVE_JUNGLE_ALTERNATE_BY_CFG_DIFFICULTY} from './native-jungle-alternate-asset-profile';
export {NATIVE_JUNGLE_BY_CFG_DIFFICULTY} from './native-jungle-asset-profile';
export {NATIVE_JUNGLE_ALTERNATE_BY_CFG_DIFFICULTY} from './native-jungle-alternate-asset-profile';
interface Point{x:number;y:number;z:number}
interface TextureBinding{slot:string;file:string;sha256:string;scale:{x:number;y:number};offset:{x:number;y:number}}
interface MaterialSource{name:string;textures:TextureBinding[];floats:Record<string,number>;colors:Record<string,{r:number;g:number;b:number;a:number}>;source:unknown;shader:unknown;renderQueue:number;shaderSource:{source:{fileKey:string;pathId:string;sha256:string};name:string;passes:{state:Record<string,unknown>}[]}}
interface PieceSource{id:string;name:string;rendererType:'SkinnedMeshRenderer'|'MeshRenderer';file:string;sha256:string;rig:string|null;submesh_triangle_counts:number[];materials:string[];enabled:boolean;activeInSerializedHierarchy:boolean;source:unknown;transform_chain:{name:string;position:Point;rotation:Point&{w:number};scale:Point;activeSelf:boolean;source:{fileKey:string;pathId:string}}[]}
interface Scene{schema:number;modelId:string;rootName:string;objects:PieceSource[];materials:Record<string,MaterialSource>;animations:string}
interface SampleTrack{path:string;attribute:'position'|'rotation'|'scale';width:number;values:number[]}
interface SampleClip{name:string;duration:number;times:number[];tracks:SampleTrack[];property_tracks?:{path:string;attribute:string|number;width:number;target_class:number;values:number[]}[];unresolved_tracks?:unknown[]}
interface ClipRef{id:string;name:string;file:string;sha256:string;sourceCurveFile:string;sourceCurveSha256:string;raw_file:string;componentIds:string[];duration:number}
interface Component{id:string;type:string;rootTransform:{fileKey:string;pathId:string};clipIds:string[];data:unknown}
interface AnimationManifest{modelId:string;components:Component[];controllers:unknown[];avatars:unknown;clips:ClipRef[];errors:unknown[]}
export interface NativeJungleAnimations{manifest:AnimationManifest;clips:ReadonlyMap<string,SampleClip>}
export interface NativeJunglePiece{id:string;group:THREE.Group;source:PieceSource}
export interface NativeJungleEntity{group:THREE.Group;modelId:string;pieces:NativeJunglePiece[];animations:NativeJungleAnimations;materialPolicy:'unlit-source-main-texture';disposed:boolean}
const jsonCache=new Map<string,Promise<unknown>>();
async function json<T>(url:string):Promise<T>{if(!jsonCache.has(url))jsonCache.set(url,fetch(url).then(r=>{if(!r.ok)throw new Error(`Native jungle ${url}: ${r.status}`);return r.json();}).catch(e=>{jsonCache.delete(url);throw e;}));return await jsonCache.get(url)as T;}
function relative(base:string,file:string){return new URL(file,new URL(base,'https://native.invalid')).pathname;}
async function text(url:string){const r=await fetch(url);if(!r.ok)throw new Error(`Native jungle geometry ${url}: ${r.status}`);return r.text();}
export function nativeJungleModelForCfg(cfgId:number,difficulty:number){const key=`${cfgId}:${difficulty}`;return NATIVE_JUNGLE_BY_CFG_DIFFICULTY[key as keyof typeof NATIVE_JUNGLE_BY_CFG_DIFFICULTY]??NATIVE_JUNGLE_ALTERNATE_BY_CFG_DIFFICULTY[key as keyof typeof NATIVE_JUNGLE_ALTERNATE_BY_CFG_DIFFICULTY];}
async function materials(scene:Scene,base:string){
 const out=new Map<string,THREE.MeshBasicMaterial>(),allocatedTextures:THREE.Texture[]=[];
 try{for(const[key,m]of Object.entries(scene.materials)){
  const textures=await Promise.all(m.textures.map(async binding=>{const t=await new THREE.TextureLoader().loadAsync(relative(base,binding.file));allocatedTextures.push(t);t.colorSpace=THREE.SRGBColorSpace;t.wrapS=t.wrapT=THREE.RepeatWrapping;t.repeat.set(binding.scale.x,binding.scale.y);t.offset.set(binding.offset.x,binding.offset.y);t.userData.nativeBinding=binding;return t;}));
  const main=m.textures.findIndex(x=>['_MainTex','_AlbedoMap','_BaseMap'].includes(x.slot));const color=m.colors._Color;const mat=new THREE.MeshBasicMaterial({map:main<0?null:textures[main],color:color?new THREE.Color(color.r,color.g,color.b):0xffffff,opacity:color?.a??1,transparent:(color?.a??1)<1,side:THREE.DoubleSide});
  // Exact retained shader identity plus serialized state; never select this policy by material name.
  const pipeline=m.shaderSource,st=pipeline.passes[0]?.state as Record<string,any>|undefined;
  if(pipeline.source.fileKey==='90c06b5002568f3e'&&pipeline.source.pathId==='6525344282585980407'){
   if(pipeline.passes.length!==1||st?.rtBlend0?.srcBlend.val!==0||st.rtBlend0.destBlend.val!==3||st.rtBlend0.colMask.val!==14||st.zWrite.val!==0||st.zTest.val!==4||st.culling.val!==2)throw new Error('Changed native jungle multiplicative shader contract');
   mat.transparent=true;mat.blending=THREE.CustomBlending;mat.blendEquation=THREE.AddEquation;mat.blendSrc=THREE.ZeroFactor;mat.blendDst=THREE.SrcColorFactor;
   // Source mask14 writes RGB only: preserving destination alpha gives the equivalent framebuffer-alpha result.
   mat.blendEquationAlpha=THREE.AddEquation;mat.blendSrcAlpha=THREE.ZeroFactor;mat.blendDstAlpha=THREE.OneFactor;
   mat.depthWrite=false;mat.depthTest=true;mat.depthFunc=THREE.LessEqualDepth;mat.side=THREE.FrontSide;mat.toneMapped=false;
   if(mat.map)mat.map.colorSpace=THREE.NoColorSpace;
   mat.userData.nativeMultiplicativePipeline=true;
  }
  configureNativeJungleEffect(mat,m as Parameters<typeof configureNativeJungleEffect>[1],textures);
  mat.name=m.name;mat.userData.nativeSource=m;mat.userData.nativeExtraTextures=textures;mat.userData.nativeRenderQueue=m.renderQueue;mat.userData.nativeMaterialPolicy??=mat.userData.nativeMultiplicativePipeline?'source Zero/SrcColor RGB-only blend, cull/depth/queue; shader ground projection and vertex-color height modulation unbound':'unlit-source-main-texture; native shader/property/lighting application unbound';out.set(key,mat);
 }}catch(e){for(const t of new Set(allocatedTextures))t.dispose();for(const m of out.values())m.dispose();throw e;}return out;
}
async function animations(url:string):Promise<NativeJungleAnimations>{const manifest=await json<AnimationManifest>(url);if(manifest.errors.length)throw new Error(`Native jungle clip export errors: ${manifest.modelId}`);const entries=await Promise.all(manifest.clips.map(async c=>[c.id,await json<SampleClip>(relative(url,c.file))]as const));return{manifest,clips:new Map(entries)};}
function disposeResources(group:THREE.Object3D,extra:Iterable<THREE.Material>=[]){
 const geometries=new Set<THREE.BufferGeometry>(),materials=new Set(extra),textures=new Set<THREE.Texture>(),skeletons=new Set<THREE.Skeleton>();
 group.traverse(n=>{if(n instanceof THREE.Mesh){geometries.add(n.geometry);for(const m of Array.isArray(n.material)?n.material:[n.material])materials.add(m);if(n instanceof THREE.SkinnedMesh)skeletons.add(n.skeleton);}});
 for(const m of materials){if('map'in m&&m.map instanceof THREE.Texture)textures.add(m.map);for(const t of m.userData.nativeExtraTextures??[])if(t instanceof THREE.Texture)textures.add(t);}
 for(const s of skeletons)s.dispose();for(const t of textures)t.dispose();for(const m of materials)m.dispose();for(const g of geometries)g.dispose();
}
/** Every exported mesh renderer/material is loaded. Particle systems and the
 * explicit unlit inspection policy still require separate native consumers. */
export async function loadNativeJungleEntity(cfgId:number,difficulty:number):Promise<NativeJungleEntity>{
 const entry=nativeJungleModelForCfg(cfgId,difficulty);if(!entry)throw new RangeError(`Unresolved exact native jungle cfg:difficulty ${cfgId}:${difficulty}`);
 const scene=await json<Scene>(entry.manifestUrl);if(scene.schema!==2||scene.modelId!==entry.modelId||!scene.objects.length)throw new Error('Invalid native jungle multi-piece manifest');
 const group=new THREE.Group();group.name=scene.rootName;group.userData.nativeJungleModelId=scene.modelId;const pieces:NativeJunglePiece[]=[];const mats=await materials(scene,entry.manifestUrl);
 try{
  for(const source of scene.objects){const bound=source.materials.map(k=>{const m=mats.get(k);if(!m)throw new Error(`Missing exact jungle material ${k}`);return m;});let piece:THREE.Group;
   if(source.rig){const data=await json<Omit<RigData,'nodes'>&{nodes:(RigData['nodes'][number]&{activeSelf:boolean})[]}>(relative(entry.manifestUrl,source.rig));piece=createNativeHeroRig(data,bound[0]);piece.traverse(n=>{if(n.userData.nativePathId){const node=data.nodes.find(x=>x.id===n.userData.nativePathId&&x.fileKey===n.userData.nativeFileKey);if(node)n.visible=node.activeSelf;}});const meshes:THREE.SkinnedMesh[]=[];piece.traverse(n=>{if(n instanceof THREE.SkinnedMesh)meshes.push(n);});if(meshes.length!==1)throw new Error('One exact renderer per jungle rig expected');const mesh=meshes[0];mesh.material=bound.length===1?bound[0]:bound;mesh.geometry.clearGroups();let start=0;source.submesh_triangle_counts.forEach((triangles,index)=>{if(!bound[index])throw new Error('Unbound jungle submesh material');mesh.geometry.addGroup(start,triangles*3,index);start+=triangles*3;});if(start!==data.indices.length)throw new Error('Jungle submesh extent differs');}
   else{piece=new THREE.Group();let parent:THREE.Object3D=piece;for(const t of [...source.transform_chain].reverse()){const n=new THREE.Group();n.name=t.name;n.userData.nativePathId=t.source.pathId;n.userData.nativeFileKey=t.source.fileKey;n.position.set(-t.position.x,t.position.y,t.position.z);n.quaternion.set(t.rotation.x,-t.rotation.y,-t.rotation.z,t.rotation.w);n.scale.set(t.scale.x,t.scale.y,t.scale.z);n.visible=t.activeSelf;parent.add(n);parent=n;}const top=source.transform_chain.at(-1)!;piece.userData.nativeAnimationRootPathId=top.source.pathId;piece.userData.nativeAnimationRootFileKey=top.source.fileKey;const meshGroup=new OBJLoader().parse(await text(relative(entry.manifestUrl,source.file)));let slot=0;meshGroup.traverse(n=>{if(n instanceof THREE.Mesh){const material=bound[slot++];if(!material)throw new Error('Missing static jungle material');const initial=n.material;for(const m of Array.isArray(initial)?initial:[initial])m.dispose();n.material=material;}});if(slot!==source.submesh_triangle_counts.length)throw new Error('Static jungle submesh count differs');parent.add(meshGroup);}
   piece.traverse(n=>{if(n instanceof THREE.Mesh){attachNativeJungleEffectColors(source.id,n);const ms=Array.isArray(n.material)?n.material:[n.material];if(ms.some(m=>m.userData.nativeMultiplicativePipeline)){const queues=new Set(ms.map(m=>m.userData.nativeRenderQueue));if(queues.size!==1)throw new Error('Ambiguous native per-renderer render queue');n.renderOrder=ms[0].userData.nativeRenderQueue;}}});
   piece.name=source.id;piece.visible=source.enabled&&source.activeInSerializedHierarchy;piece.userData.nativeJungleRendererSource=source;group.add(piece);pieces.push({id:source.id,group:piece,source});
  }
  const clips=await animations(relative(entry.manifestUrl,scene.animations));return{group,modelId:scene.modelId,pieces,animations:clips,materialPolicy:'unlit-source-main-texture',disposed:false};
 }catch(e){disposeResources(group,mats.values());throw e;}
}
/** Clone owns independent GPU geometry/material/texture and skeleton resources; source clip data stays immutable/shared. */
export function cloneNativeJungleEntity(source:NativeJungleEntity):NativeJungleEntity{
 if(source.disposed)throw new Error('Cannot clone disposed native jungle entity');const group=cloneSkeleton(source.group)as THREE.Group;const textureCopies=new Map<THREE.Texture,THREE.Texture>(),materialCopies=new Map<THREE.Material,THREE.Material>();
 const texture=(t:THREE.Texture)=>{if(!textureCopies.has(t))textureCopies.set(t,t.clone());return textureCopies.get(t)!;};
 const material=(m:THREE.Material)=>{if(!materialCopies.has(m)){const copy=m.clone();copy.userData={...m.userData,nativeExtraTextures:(m.userData.nativeExtraTextures??[]).map((t:THREE.Texture)=>texture(t))};if('map'in m&&m.map instanceof THREE.Texture)(copy as THREE.MeshBasicMaterial).map=texture(m.map);if(copy instanceof THREE.MeshBasicMaterial&&m.userData.nativeEffectProgram)configureNativeJungleEffect(copy,m.userData.nativeSource,copy.userData.nativeExtraTextures);materialCopies.set(m,copy);}return materialCopies.get(m)!;};
 group.traverse(n=>{if(n instanceof THREE.Mesh){n.geometry=n.geometry.clone();n.material=Array.isArray(n.material)?n.material.map(material):material(n.material);}});
 const pieces=source.pieces.map(p=>{const candidates=group.children.filter(n=>n.name===p.id);if(candidates.length!==1)throw new Error('Cloned jungle piece identity differs');return{id:p.id,group:candidates[0]as THREE.Group,source:p.source};});return{...source,group,pieces,disposed:false};
}
export function disposeNativeJungleEntity(entity:NativeJungleEntity){if(entity.disposed)return;disposeResources(entity.group);entity.group.clear();entity.disposed=true;}
/** Explicit browser action-selection policy. Exact component paths/names are preserved; native controller arbitration is not implied. */
export class NativeJungleAnimator{
 readonly clips=new Map<string,{duration:number}>();readonly missingBindings=new Map<string,string[]>();readonly unsupportedPropertyTracks:{clipId:string;tracks:unknown[];unresolved:unknown[]}[]=[];
 private readonly channels:{mixer:THREE.AnimationMixer;actions:Map<string,THREE.AnimationAction>;active?:THREE.AnimationAction}[]=[];private sequence=-1;private once=false;private disposed=false;
 constructor(readonly entity:NativeJungleEntity,readonly policy:{idleClip:string;movingClip:string}){
  for(const ref of entity.animations.manifest.clips){const clip=entity.animations.clips.get(ref.id)!;const old=this.clips.get(ref.name);if(old&&old.duration!==clip.duration)throw new Error(`Ambiguous component clip duration ${ref.name}`);this.clips.set(ref.name,{duration:clip.duration});if(clip.property_tracks?.length||clip.unresolved_tracks?.length)this.unsupportedPropertyTracks.push({clipId:ref.id,tracks:clip.property_tracks??[],unresolved:clip.unresolved_tracks??[]});}
  for(const piece of entity.pieces)for(const component of entity.animations.manifest.components){if(!component.clipIds.length)continue;const mixer=new THREE.AnimationMixer(piece.group),actions=new Map<string,THREE.AnimationAction>();const originalId=piece.group.userData.nativeAnimationRootPathId,originalFile=piece.group.userData.nativeAnimationRootFileKey;piece.group.userData.nativeAnimationRootPathId=component.rootTransform.pathId;piece.group.userData.nativeAnimationRootFileKey=component.rootTransform.fileKey;
   try{for(const id of component.clipIds){const clip=entity.animations.clips.get(id);if(!clip)throw new Error('Missing exact native jungle clip');const compiled=compileNativeAnimation(piece.group,clip);this.missingBindings.set(`${piece.id}:${component.id}:${id}`,compiled.missing);actions.set(id,mixer.clipAction(compiled.clip));}}finally{piece.group.userData.nativeAnimationRootPathId=originalId;piece.group.userData.nativeAnimationRootFileKey=originalFile;}this.channels.push({mixer,actions});
  }
 }
 play(name:string,once=false){if(this.disposed)throw new Error('Disposed jungle animator');const refs=this.entity.animations.manifest.clips.filter(c=>c.name===name);if(!refs.length)return false;for(const channel of this.channels){const found=refs.map(c=>channel.actions.get(c.id)).filter((a):a is THREE.AnimationAction=>!!a);if(found.length>1)throw new Error(`Ambiguous exact jungle clip ${name}`);if(!found.length)continue;const next=found[0];channel.active?.stop();next.reset().setLoop(once?THREE.LoopOnce:THREE.LoopRepeat,once?1:Infinity);next.clampWhenFinished=once;next.play();channel.active=next;}this.once=once;return true;}
 update(dt:number,state:{animationSequence:number;animationName:string},moving:boolean){if(this.disposed)return;if(!Number.isFinite(dt)||dt<0)throw new RangeError('Nonnegative browser animation delta required');if(state.animationSequence!==this.sequence){this.sequence=state.animationSequence;if(state.animationName)this.play(state.animationName,true);else{for(const c of this.channels){c.active?.stop();c.active=undefined;}this.once=false;}}if(!this.once||this.channels.every(c=>!c.active||!c.active.isRunning())){const name=moving?this.policy.movingClip:this.policy.idleClip;if(this.clips.has(name)&&!this.channels.some(c=>c.active?.getClip().name===name&&c.active.isRunning()))this.play(name);}for(const c of this.channels)c.mixer.update(dt);advanceNativeJungleEffects(this.entity.group,dt);}
 dispose(){if(this.disposed)return;for(const c of this.channels){c.mixer.stopAllAction();c.mixer.uncacheRoot(c.mixer.getRoot());}this.disposed=true;}
}
