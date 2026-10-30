import * as THREE from 'three';
import {prepareNativeAngelaS3FixtureGeometry} from './native-angela-s3-fixture-geometry';
import {NATIVE_ANGELA_S3_MATERIAL_PROFILES as profiles} from './native-angela-s3-material-profile';
import {assertNativeS3OpaquePresentation,createNativeAngelaS3Material,loadNativeAngelaS3MaterialAssets,updateNativeAngelaS3Material} from './native-angela-s3-material';

interface Beam {kind:string;source:number;delay:number;duration:number}
const globals={_Time:[0,0,0,0]as const,_UVTime:[0,0,0,0]as const};
/** Positions already contain source-native world coordinates; reflect only in VP. */
export function preparedAngelaBeamDrawMatrices(reflectedWorldViewProjection:THREE.Matrix4){
  return{objectToWorld:new THREE.Matrix4(),viewProjection:reflectedWorldViewProjection.clone().multiply(new THREE.Matrix4().makeScale(-1,1,1))};
}
/** Browser pose bridge over an explicitly prepared source instance. Inputs are
 * reflected browser world coordinates; returned vertices are source-native world.
 * Chosen current-caster following, yaw and event offset are not live attachments. */
export function placePreparedAngelaBeam(local:ArrayLike<number>,origin:{x:number;y:number;z:number},yaw:number){
  if(local.length!==24||![origin.x,origin.y,origin.z,yaw,...Array.from(local)].every(Number.isFinite))throw new Error('Finite prepared eight-vertex beam and browser pose required');
  const c=Math.cos(yaw),s=Math.sin(yaw),out=new Float32Array(local.length);
  for(let i=0;i<local.length;i+=3){const x=-local[i],z=local[i+2]+.5;
    out[i]=-(origin.x+c*x+s*z);out[i+1]=origin.y+local[i+1];out[i+2]=origin.z-s*x+c*z;
  }
  return out;
}
/** Fixed LOD4 main mesh only, at explicit prepared particle/cache state. Other
 * beam/glow/shield components, emission, native attachment and UV clocks remain
 * separate. CPU world positions permit source identity ObjectToWorld upload. */
export class NativeAngelaS3VisualLayer {
  readonly group=new THREE.Group();
  private meshes=new Map<Beam,THREE.Mesh<THREE.BufferGeometry,THREE.ShaderMaterial>>();
  private camera:THREE.Camera|null=null;
  private closed=false;
  private prepared=prepareNativeAngelaS3FixtureGeometry();
  private constructor(private material:THREE.ShaderMaterial,private texture:THREE.Texture){this.group.name='Source S3 main mesh · prepared fixed LOD4 instance';}
  static async create(renderer:THREE.WebGLRenderer){
    assertNativeS3OpaquePresentation(renderer);
    const assets=await loadNativeAngelaS3MaterialAssets('beam');
    try{
      const material=await createNativeAngelaS3Material({layer:'beam',passIndex:0,blobIndex:profiles.beam.variant.blobIndex,keywords:profiles.beam.variant.keywords,
        rgbWriteMaskContract:'opaque-default-no-alpha-bits',programCode:assets.programCode,localSpace:'unity-native',matrices:{objectToWorld:new THREE.Matrix4(),viewProjection:new THREE.Matrix4()},globals,mainTexture:assets.texture,
        sampler:{filterMode:1,wrapU:0,wrapV:0,anisotropy:1,mipBias:0,mipCount:1,flipY:true,colorDomain:'native-encoded-rgb'}});
      return new NativeAngelaS3VisualLayer(material,assets.texture);
    }catch(error){assets.texture.dispose();throw error;}
  }
  get activeCount(){return this.meshes.size;}
  sync<T extends Beam>(areas:readonly T[],camera:THREE.Camera,isAngela:(source:number)=>boolean,pose:(area:T)=>{origin:THREE.Vector3;yaw:number}){
    if(this.closed)return;this.camera=camera;
    const live=new Set<Beam>();
    for(const area of areas){
      if(area.kind!=='beam'||area.delay>1e-9||area.duration<=0||!isAngela(area.source))continue;
      live.add(area);let mesh=this.meshes.get(area);
      if(!mesh){
        const geometry=new THREE.BufferGeometry(),source=this.prepared,uv=new Float32Array(8*4);
        for(let i=0;i<8;i++){uv[i*4]=source.uv0[i*2];uv[i*4+1]=source.uv0[i*2+1];}
        geometry.setAttribute('position',new THREE.BufferAttribute(new Float32Array(24),3));geometry.setIndex(new THREE.BufferAttribute(source.indices,1));
        geometry.setAttribute('nativeParticleUV',new THREE.BufferAttribute(uv,4));geometry.setAttribute('nativeParticleColor',new THREE.Uint8BufferAttribute(source.colors,4,true));
        mesh=new THREE.Mesh(geometry,this.material);mesh.frustumCulled=false;
        mesh.onBeforeRender=()=>{if(!this.camera)return;const vp=new THREE.Matrix4().multiplyMatrices(this.camera.projectionMatrix,this.camera.matrixWorldInverse);
          updateNativeAngelaS3Material(this.material,preparedAngelaBeamDrawMatrices(vp),globals);};
        this.meshes.set(area,mesh);this.group.add(mesh);
      }
      const current=pose(area),position=mesh.geometry.getAttribute('position');
      (position.array as Float32Array).set(placePreparedAngelaBeam(this.prepared.positions,current.origin,current.yaw));position.needsUpdate=true;
    }
    for(const[area,mesh]of this.meshes)if(!live.has(area)){this.group.remove(mesh);mesh.geometry.dispose();this.meshes.delete(area);}
  }
  dispose(){if(this.closed)return;this.closed=true;this.group.removeFromParent();for(const mesh of this.meshes.values())mesh.geometry.dispose();this.group.clear();this.meshes.clear();this.camera=null;
    for(const texture of this.material.userData.nativeExtraTextures??[])texture.dispose();this.material.dispose();this.texture.dispose();}
}
