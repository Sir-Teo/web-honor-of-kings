import * as THREE from 'three';
import{NATIVE_ANGELA_S1_PARTICLE_PROFILE as materialProfile}from'./native-projectile-visual-profile';
import{NATIVE_ANGELA_S1_LOD4_AUTHORED_INPUT as authored}from'./native-projectile-particle-input-profile';
import{NATIVE_ANGELA_S1_LOD4_PACKED_COLOR_PROFILE as packedColor}from'./native-projectile-packed-color-profile';
import{loadNativeProjectileVisualAssets}from'./native-projectile-visual-assets';
import{createNativeProjectileVisualMaterial,assertNativeProjectileVisualGeometry,updateNativeProjectileVisualMaterial,type NativeProjectileGlobals}from'./native-projectile-visual-material';
import{prepareBrowserAngelaS1Cutout}from'./browser-angela-s1-cutout';
import{prepareNativeAngelaS1FirstLocalParticle,stepNativeAngelaS1LocalParticle,type NativeAngelaS1LocalParticle,type NativeAngelaS1LocalConditions}from'./native-angela-s1-local-particle';
import type{NativeAngelaProjectileState}from'./native-angela-projectile';

interface FlightVisual {readonly nativeMotion?:NativeAngelaProjectileState}
const PRACTICE_GLOBALS:NativeProjectileGlobals={_Time:[0,0,0,0],_UVTime:[0,0,0,0]};
const LOCAL_CONDITIONS:NativeAngelaS1LocalConditions={explicitLOD:4,sourceScalarStageUnchanged:true,sourceDefaultEmissionMultipliers:true,sourceShape5ZeroScale:true,sourceSimulationSpaceRaw:0,sourceScalingModeRaw:2,sourceRingBufferModeRaw:0,externalVelocityZero:true,motionOverridesDisabled:true,sourceParticleFlag7e0:false};
/** Source local integration and mode1 cutout geometry under a browser scheduler:
 * a fresh ordinary system at the first eligible positive render delta, no pool
 * reuse, current child/camera inputs, fixed LOD4 and unchanged scalar modules.
 * Native attachment, scheduler, active camera/LOD/globals remain unobserved. */
export class NativeProjectileVisualLayer {
  readonly group=new THREE.Group();
  private cards=new Map<FlightVisual,THREE.Mesh<THREE.BufferGeometry,THREE.ShaderMaterial>>();
  private particles=new Map<FlightVisual,NativeAngelaS1LocalParticle>();
  private camera:THREE.PerspectiveCamera|null=null;
  private closed=false;
  private constructor(private material:THREE.ShaderMaterial,private sourceTexture:THREE.Texture){this.group.name='Source S1 cutout · browser fresh LOD4 particles';}
  static async create(){
    if(!authored.allFiveBaseFlyAdmitted||authored.size3D||authored.colorOverLifetimeRgba.some(n=>n!==1))throw new Error('Unchanged ordinary LOD4 authored inputs required');
    const assets=await loadNativeProjectileVisualAssets();
    if(!packedColor.nativeSourceColorPathAdmitted||packedColor.attributeItemSize!==4||!packedColor.attributeNormalized||packedColor.glType!==5121)throw new Error('Source normalized unsigned-byte RGBA path required');
    try{
      const material=await createNativeProjectileVisualMaterial({passIndex:0,blobIndex:12,keywords:materialProfile.variant.keywords,programCode:assets.programCode,localSpace:'unity-native',
        matrices:{objectToWorld:new THREE.Matrix4(),viewProjection:new THREE.Matrix4()},globals:PRACTICE_GLOBALS,mainTexture:assets.texture,
        sampler:{filterMode:1,wrapU:0,wrapV:0,anisotropy:1,mipBias:0,mipCount:1,flipY:true,colorDomain:'native-encoded-rgb'}});
      return new NativeProjectileVisualLayer(material,assets.texture);
    }catch(error){assets.texture.dispose();throw error;}
  }
  get activeCount(){return this.cards.size;}
  sync<T extends FlightVisual>(flights:readonly T[],camera:THREE.Camera,position:(flight:T)=>THREE.Vector3,renderDeltaSeconds:number){
    if(this.closed)return;
    if(!Number.isFinite(renderDeltaSeconds)||renderDeltaSeconds<0||renderDeltaSeconds>.1)throw new Error('Explicit browser render delta in [0,.1] required');
    if(!(camera as THREE.PerspectiveCamera).isPerspectiveCamera)throw new Error('Prepared source S1 currently requires a perspective browser camera');
    const view=camera as THREE.PerspectiveCamera;this.camera=view;
    const reflection=new THREE.Matrix4().makeScale(-1,1,1),worldToCameraNative=view.matrixWorldInverse.clone().multiply(reflection);
    const widthAtFar=2*view.far/view.projectionMatrix.elements[0],live=new Set<FlightVisual>();
    for(const flight of flights){
      const motion=flight.nativeMotion;if(!motion)continue;
      const track=authored.flyTracks[motion.childIndex];if(!track)throw new Error('Source fly track missing');
      if(motion.requestedTimeMs<track.startMs||motion.requestedTimeMs>track.startMs+track.durationMs||motion.objectEnded)continue;
      let particle=this.particles.get(flight);
      // A paused frame neither births a new system nor advances an existing one.
      // Source first-update arithmetic includes the complete selected frame delta.
      if(renderDeltaSeconds>0){
        particle=particle?stepNativeAngelaS1LocalParticle({...LOCAL_CONDITIONS,particle,nativeDeltaSeconds:renderDeltaSeconds}):prepareNativeAngelaS1FirstLocalParticle({...LOCAL_CONDITIONS,previousSystemTimeSeconds:0,existingParticleCount:0,freshOrdinarySystem:true,nativeDeltaSeconds:renderDeltaSeconds});
        this.particles.set(flight,particle);
      }
      if(!particle)continue;
      const origin=position(flight),source=prepareBrowserAngelaS1Cutout({worldToCameraNative:worldToCameraNative.elements,
        emitterPositionNative:{x:-origin.x,y:origin.y,z:origin.z},emitterForwardNative:{x:motion.forwardRaw.x,z:motion.forwardRaw.z},worldWidthAtFar:widthAtFar,farClip:view.far,particle});
      live.add(flight);let mesh=this.cards.get(flight);
      if(!mesh){
        const geometry=new THREE.BufferGeometry(),nativeUv=new Float32Array(12*4),rgba=new Uint8Array(12*4);
        for(let i=0;i<12;i++){nativeUv[i*4]=source.uvs[i*2];nativeUv[i*4+1]=source.uvs[i*2+1];rgba.set(packedColor.rgbaBytes,i*4);}
        geometry.setAttribute('position',new THREE.BufferAttribute(new Float32Array(source.positions),3));geometry.setIndex(new THREE.BufferAttribute(source.indices,1));
        geometry.setAttribute('nativeParticleUV',new THREE.BufferAttribute(nativeUv,4));geometry.setAttribute('nativeParticleColor',new THREE.Uint8BufferAttribute(rgba,4,true));
        assertNativeProjectileVisualGeometry(geometry);
        mesh=new THREE.Mesh(geometry,this.material);mesh.name=`Source S1 cutout${motion.childIndex+1}`;mesh.frustumCulled=false;
        mesh.onBeforeRender=()=>{
          if(!this.camera)return;
          // Vertices already contain source-native world positions. Reflect
          // once in VP; a second reflection in ObjectToWorld would misplace them.
          const vp=new THREE.Matrix4().multiplyMatrices(this.camera.projectionMatrix,this.camera.matrixWorldInverse).multiply(reflection);
          updateNativeProjectileVisualMaterial(this.material,{objectToWorld:new THREE.Matrix4(),viewProjection:vp},PRACTICE_GLOBALS);
        };
        this.cards.set(flight,mesh);this.group.add(mesh);
      }else{
        const attribute=mesh.geometry.getAttribute('position');(attribute.array as Float32Array).set(source.positions);attribute.needsUpdate=true;
      }
    }
    for(const[key,mesh]of this.cards)if(!live.has(key)){this.group.remove(mesh);mesh.geometry.dispose();this.cards.delete(key);}
    for(const key of this.particles.keys())if(!live.has(key))this.particles.delete(key);
  }
  dispose(){
    if(this.closed)return;this.closed=true;this.group.removeFromParent();for(const mesh of this.cards.values())mesh.geometry.dispose();this.group.clear();this.cards.clear();this.particles.clear();this.camera=null;
    for(const texture of this.material.userData.nativeExtraTextures??[])texture.dispose();this.material.dispose();this.sourceTexture.dispose();
  }
}
