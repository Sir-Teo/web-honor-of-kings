import * as THREE from 'three';
import {NATIVE_SPARKFORGED_VISUAL_PROFILE as P} from './native-sparkforged-visual-profile';
import {NATIVE_SPARKFORGED_BEAM_PROFILE as B} from './native-sparkforged-beam-profile';
import {prepareSparkforgedLiveRibbon} from './native-sparkforged-line';
import {SparkforgedAtlasClock} from './native-sparkforged-atlas-clock';
import {sparkforgedAtlasTile} from './native-sparkforged-visual';
import {NativeSparkforgedImpactLayer} from './native-sparkforged-impact-layer';
import {assertNativeS3OpaquePresentation,createNativeSourceAdditiveMaterial,loadNativeSourceAdditiveAssets,updateNativeAngelaS3Material} from './native-angela-s3-material';

type Beam={sequence:number;sourceId:number;targetId:number;ageMs:number};
type Entry={mesh:THREE.Mesh<THREE.BufferGeometry,THREE.ShaderMaterial>;clock:SparkforgedAtlasClock;frame:number;inputs:number[]};
const globals={_Time:[0,0,0,0]as const,_UVTime:[0,0,0,0]as const};
/** Fresh fixed LOD4 source beam under the browser Game/render clocks. Actor
 * roots and camera matrices are explicit browser providers; all-visible Game
 * policy applies. Source offsets use TransformPoint; the impact has its own
 * explicit providers/clock. Flashes and sound remain separate. */
export class NativeSparkforgedVisualLayer {
  readonly group=new THREE.Group();
  private entries=new Map<number,Entry>();
  private engineTime=0;
  private closed=false;
  private readonly reflection=new THREE.Matrix4().makeScale(-1,1,1);
  private vp=new THREE.Matrix4();
  private identity=new THREE.Matrix4();
  private constructor(private material:THREE.ShaderMaterial,private texture:THREE.Texture,private impact:NativeSparkforgedImpactLayer|null=null){
    this.group.name='Sparkforged source ribbon and impact · browser scene providers';if(impact)this.group.add(impact.group);
  }
  static async create(renderer:THREE.WebGLRenderer){
    assertNativeS3OpaquePresentation(renderer);
    const assets=await loadNativeSourceAdditiveAssets(P.material);
    try{
      const material=await createNativeSourceAdditiveMaterial({layer:'beam',passIndex:0,blobIndex:P.material.variant.blobIndex,
        keywords:P.material.variant.keywords,rgbWriteMaskContract:'opaque-default-no-alpha-bits',programCode:assets.programCode,
        localSpace:'unity-native',matrices:{objectToWorld:new THREE.Matrix4(),viewProjection:new THREE.Matrix4()},globals,mainTexture:assets.texture,
        sampler:{filterMode:1,wrapU:0,wrapV:0,anisotropy:1,mipBias:0,mipCount:1,flipY:true,colorDomain:'native-encoded-rgb'}},P.material);
      let impact:NativeSparkforgedImpactLayer|null=null;
      try{impact=await NativeSparkforgedImpactLayer.create(renderer,assets.programCode);}
      catch(error){console.error('Sparkforged source impact assets',error);}
      return new NativeSparkforgedVisualLayer(material,assets.texture,impact);
    }catch(error){assets.texture.dispose();throw error;}
  }
  get activeCount(){return [...this.entries.values()].filter(entry=>entry.mesh.visible).length;}
  get impactCount(){return this.impact?.activeCount??0;}
  get impactReady(){return this.impact!==null;}
  sync(beams:readonly Beam[],camera:THREE.Camera,actor:(id:number)=>THREE.Object3D|undefined,dt:number,fixedUnrolledPitchDegrees=NaN){
    if(this.closed)return;
    if(!Number.isFinite(dt)||dt<0||dt>.1)throw new Error('Sparkforged browser render delta in [0,.1] required');
    this.engineTime+=dt;
    const first=camera.matrixWorldInverse.clone().multiply(this.reflection),second=this.reflection.clone().multiply(camera.matrixWorld);
    this.vp.multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse).multiply(this.reflection);
    const live=new Set<number>();
    for(const beam of beams){
      if(beam.ageMs<0||beam.ageMs>=B.durationMs)continue;
      const source=actor(beam.sourceId),target=actor(beam.targetId);
      if(!source||!target)continue;
      live.add(beam.sequence);let entry=this.entries.get(beam.sequence);
      if(!entry){
        if(dt===0)continue;
        const geometry=new THREE.BufferGeometry();
        geometry.setAttribute('position',new THREE.BufferAttribute(new Float32Array(12),3));
        geometry.setAttribute('nativeParticleUV',new THREE.BufferAttribute(new Float32Array(16),4));
        geometry.setAttribute('nativeParticleColor',new THREE.Uint8BufferAttribute(new Uint8Array(16),4,true));
        geometry.setIndex(new THREE.BufferAttribute(new Uint16Array([0,1,2,1,3,2]),1));
        const mesh=new THREE.Mesh(geometry,this.material);mesh.frustumCulled=false;mesh.visible=false;
        entry={mesh,clock:new SparkforgedAtlasClock(this.engineTime),frame:0,inputs:[]};
        const current=entry;
        mesh.onBeforeRender=()=>{
          const tile=sparkforgedAtlasTile(current.frame);
          (this.material.uniforms._MainTex_ST.value as THREE.Vector4).set(tile.scale[0],tile.scale[1],tile.offset[0],tile.offset[1]);
          updateNativeAngelaS3Material(this.material,{objectToWorld:this.identity,viewProjection:this.vp},globals);
          this.material.uniformsNeedUpdate=true;
        };
        this.entries.set(beam.sequence,entry);this.group.add(mesh);
      }
      const clock=dt>0?entry.clock.update(this.engineTime):entry.clock.inspect();entry.frame=clock.frame;
      source.updateWorldMatrix(true,false);target.updateWorldMatrix(true,false);
      const offset=B.bindOffsetRaw.map(value=>Math.fround(value*Math.fround(.001)));
      const a=new THREE.Vector3(...offset).applyMatrix4(source.matrixWorld),b=new THREE.Vector3(...offset).applyMatrix4(target.matrixWorld);
      const points=[[-a.x,a.y,a.z],[-b.x,b.y,b.z]],inputs=[...points.flat(),...first.elements,...second.elements].map(Math.fround);
      if(inputs.some((value,i)=>!Object.is(value,entry!.inputs[i]))){
        const ribbon=prepareSparkforgedLiveRibbon(points,first.elements,second.elements);
        entry.inputs=inputs;
        entry.mesh.userData.renderable=!!ribbon;
        if(ribbon)for(const[name,array]of[['position',ribbon.positions],['nativeParticleUV',ribbon.uv],['nativeParticleColor',ribbon.colors]]as const){
          const attribute=entry.mesh.geometry.getAttribute(name);(attribute.array as Float32Array|Uint8Array).set(array);attribute.needsUpdate=true;
        }
      }
      entry.mesh.visible=clock.visible&&entry.mesh.userData.renderable===true;
    }
    for(const[key,entry]of this.entries)if(!live.has(key)){this.group.remove(entry.mesh);entry.mesh.geometry.dispose();this.entries.delete(key);}
    this.impact?.sync(beams,camera,actor,dt,fixedUnrolledPitchDegrees);
  }
  dispose(){
    if(this.closed)return;this.closed=true;this.group.removeFromParent();
    for(const entry of this.entries.values())entry.mesh.geometry.dispose();this.entries.clear();this.impact?.dispose();this.impact=null;this.group.clear();
    for(const texture of this.material.userData.nativeExtraTextures??[])texture.dispose();this.material.dispose();this.texture.dispose();
  }
}
