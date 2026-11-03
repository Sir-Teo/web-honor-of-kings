import * as THREE from 'three';
import {NATIVE_SPARKFORGED_IMPACT_PROFILE as P} from './native-sparkforged-impact-profile';
import {NATIVE_SPARKFORGED_BEAM_PROFILE as B} from './native-sparkforged-beam-profile';
import {nativeSparkforgedImpactValuesPrepared,stepNativeSparkforgedImpactAge} from './native-sparkforged-impact-values';
import {nativeSparkforgedImpactRotation} from './native-sparkforged-impact-rng';
import {prepareNativeSparkforgedImpactGeometry} from './native-sparkforged-impact-geometry';
import {nativeParticlePerspectiveSizeClipCoefficients} from './native-particle-mode1-size-clip';
import {assertNativeS3OpaquePresentation,createNativeSourceAdditiveMaterial,loadNativeSourceAdditiveAssets,updateNativeAngelaS3Material} from './native-angela-s3-material';

type Beam={sequence:number;sourceId:number;targetId:number;ageMs:number};
type Mesh=THREE.Mesh<THREE.BufferGeometry,THREE.ShaderMaterial>;
type Entry={mesh:Mesh|null;age:number;rotation:number;inputs:number[]};
const globals={_Time:[0,0,0,0]as const,_UVTime:[0,0,0,0]as const};
/** Deterministic browser seed provider, separate from Game RNG. Native's five
 * parallel-lane draws consume it; native auto-seeding/pool history is unobserved. */
function visualSeed(beam:Beam){
  let value=(Math.imul(beam.sourceId,0x9e3779b9)^beam.sequence)>>>0;
  return Array.from({length:16},()=>{value=(Math.imul(value,1664525)+1013904223)>>>0;return value;});
}

/** One fresh source LOD4 particle per delivered chain child. Empty context
 * height overrides retain the authored target-local offset. Incoming parent
 * identity, unit effect-root scale, supplied actor matrices and browser clock
 * are explicit policies; effective native Tick scale/pooling remain unobserved. */
export class NativeSparkforgedImpactLayer {
  readonly group=new THREE.Group();
  private entries=new Map<number,Entry>();
  private readonly reflection=new THREE.Matrix4().makeScale(-1,1,1);
  private readonly identity=new THREE.Matrix4();
  private readonly vp=new THREE.Matrix4();
  private closed=false;
  private constructor(private material:THREE.ShaderMaterial,private texture:THREE.Texture){this.group.name='Sparkforged source impact · fresh unit-root browser policy';}
  static async create(renderer:THREE.WebGLRenderer,sharedProgramCode:string){
    assertNativeS3OpaquePresentation(renderer);
    const assets=await loadNativeSourceAdditiveAssets(P.material,sharedProgramCode);
    try{
      const material=await createNativeSourceAdditiveMaterial({layer:'glow',passIndex:0,blobIndex:P.material.variant.blobIndex,
        keywords:P.material.variant.keywords,rgbWriteMaskContract:'opaque-default-no-alpha-bits',programCode:assets.programCode,
        localSpace:'unity-native',matrices:{objectToWorld:new THREE.Matrix4(),viewProjection:new THREE.Matrix4()},globals,mainTexture:assets.texture,
        sampler:{filterMode:1,wrapU:0,wrapV:0,anisotropy:1,mipBias:0,mipCount:1,flipY:true,colorDomain:'native-encoded-rgb'}},P.material);
      return new NativeSparkforgedImpactLayer(material,assets.texture);
    }catch(error){assets.texture.dispose();throw error;}
  }
  get activeCount(){let count=0;for(const entry of this.entries.values())if(entry.mesh?.visible)count++;return count;}
  inspect(){return [...this.entries].map(([sequence,entry])=>({sequence,agePercent:entry.age,rotation:entry.rotation,alive:entry.mesh!==null}));}
  private retire(entry:Entry){if(!entry.mesh)return;this.group.remove(entry.mesh);entry.mesh.geometry.dispose();entry.mesh=null;}
  sync(beams:readonly Beam[],camera:THREE.Camera,actor:(id:number)=>THREE.Object3D|undefined,dt:number,fixedUnrolledPitchDegrees:number){
    if(this.closed)return;
    if(!Number.isFinite(dt)||dt<0||dt>.1)throw new Error('Impact browser render delta in [0,.1] required');
    const live=new Set<number>();
    if((camera as THREE.PerspectiveCamera).isPerspectiveCamera&&fixedUnrolledPitchDegrees===P.browserAdmission.fixedUnrolledPitchDegrees){
      const view=camera as THREE.PerspectiveCamera,worldToCamera=view.matrixWorldInverse.clone().multiply(this.reflection);
      this.vp.multiplyMatrices(view.projectionMatrix,view.matrixWorldInverse).multiply(this.reflection);
      const coefficients=nativeParticlePerspectiveSizeClipCoefficients({minimumParticleSize:P.minimumParticleSize,maximumParticleSize:P.maximumParticleSize,
        worldWidthAtFar:2*view.far/view.projectionMatrix.elements[0],farClip:view.far,orthographic:false});
      for(const beam of beams){
        if(beam.ageMs<0||beam.ageMs>=B.durationMs)continue;
        live.add(beam.sequence);let entry=this.entries.get(beam.sequence);
        if(!entry){
          if(dt===0)continue;
          const rotation=nativeSparkforgedImpactRotation({state:visualSeed(beam),min:P.rotationMin,max:P.rotationMax,
            directionThreshold:P.preparedFlipRotation,rotationOffset:P.preparedRotationOffset}).rotations[0];
          const geometry=new THREE.BufferGeometry();
          geometry.setAttribute('position',new THREE.BufferAttribute(new Float32Array(36),3));
          geometry.setAttribute('nativeParticleUV',new THREE.BufferAttribute(new Float32Array(48),4));
          geometry.setAttribute('nativeParticleColor',new THREE.Uint8BufferAttribute(new Uint8Array(48),4,true));
          geometry.setIndex(new THREE.BufferAttribute(new Uint16Array(P.indices),1));
          const mesh=new THREE.Mesh(geometry,this.material);mesh.frustumCulled=false;mesh.visible=false;
          mesh.onBeforeRender=()=>updateNativeAngelaS3Material(this.material,{objectToWorld:this.identity,viewProjection:this.vp},globals);
          entry={mesh,age:0,rotation,inputs:[]};this.entries.set(beam.sequence,entry);this.group.add(mesh);
        }
        // Keep an ended entry until its carrier record leaves: the500ms beam
        // must not rebirth a second200ms particle for the same delivered child.
        if(!entry.mesh)continue;
        const target=actor(beam.targetId);
        if(!target){this.retire(entry);continue;}
        if(dt>0)entry.age=stepNativeSparkforgedImpactAge(entry.age,dt);
        if(entry.age>=100){this.retire(entry);continue;}
        target.updateWorldMatrix(true,false);
        const local=this.reflection.clone().multiply(target.matrixWorld).multiply(this.reflection);
        const inputs=[entry.age,...worldToCamera.elements,...local.elements,...coefficients].map(Math.fround);
        if(inputs.some((value,i)=>!Object.is(value,entry!.inputs[i]))){
          const value=nativeSparkforgedImpactValuesPrepared(P,Math.fround(entry.age*Math.fround(.01)));
          const source=prepareNativeSparkforgedImpactGeometry({worldToCamera:worldToCamera.elements,simulationToWorld:local.elements,
            position:P.bindOffsetLiteral,size:value.size,rotation:entry.rotation,packedColor:value.packedRgba,guardPercent:entry.age,
            sizeClipCoefficients:coefficients,preparedRollCorrection:P.browserAdmission.preparedRollCorrection,uv:P.uv});
          for(const[name,array]of[['position',source.positions],['nativeParticleUV',source.uv],['nativeParticleColor',source.colors]]as const){
            const attribute=entry.mesh.geometry.getAttribute(name);(attribute.array as Float32Array|Uint8Array).set(array);attribute.needsUpdate=true;
          }
          entry.inputs=inputs;
        }
        entry.mesh.visible=true;
      }
    }
    for(const[key,entry]of this.entries)if(!live.has(key)){this.retire(entry);this.entries.delete(key);}
  }
  dispose(){
    if(this.closed)return;this.closed=true;this.group.removeFromParent();
    for(const entry of this.entries.values())this.retire(entry);this.entries.clear();this.group.clear();
    for(const texture of this.material.userData.nativeExtraTextures??[])texture.dispose();this.material.dispose();this.texture.dispose();
  }
}
