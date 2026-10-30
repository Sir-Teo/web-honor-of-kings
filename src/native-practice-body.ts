import * as THREE from 'three';
import { createNativeHeroBodyMaterial, NATIVE_HERO_BODY_REFERENCE, type NativeHeroBodyInputs } from './native-hero-body-material';
import { NATIVE_BODY_OUTPUT_PROFILE } from './native-body-output-profile';
import type { HeroId } from './heroes';
import { createNativeHeroOutlineMaterial, NATIVE_HERO_OUTLINE_REFERENCE } from './native-hero-outline-material';
import { bindNativeHeroMaterialMatrices } from './native-hero-outline';

interface Color {r:number;g:number;b:number;a:number}
interface Policy {
  heroes: {hero:string;savedProperties:{m_Floats:[string,number][];m_Colors:[string,Color][]};textures:{slot:string;scale:{x:number;y:number};offset:{x:number;y:number}}[]}[];
  lightingSource:{authoredHighHeroGlobals:{_HeroEnvColor:number[];_HeroEvnIntensity:number;_HeroMainLightColor:number[]}};
}

/** Explicit browser profile: source authored HIGH hero lights, reset/Gamma
 * output, plain IBL-only body program and reflected-X coordinates. Source
 * keyword writers permit this branch when no VLM/effect texture is active.
 * Actual client quality/volumes/property blocks remain unobserved. */
export const NATIVE_PRACTICE_BODY_PROFILE = {
  passIndex:1,blobIndex:6,volumetricLightmap:false,effectTexture:false,
  outlinePassIndex:0,outlineBlobIndex:1,
  lightSelection:'authored HIGH',outputSelection:'source reset/Gamma',
  scope:'Fixed reconstruction profile, not observed active native battle settings',
} as const;

let sourcePromise:Promise<{policy:Policy;programCode:string;outlineCode:string}>|null=null;
async function source() {
  sourcePromise??=(async()=>{
    const [text,programCode,outlineCode]=await Promise.all([NATIVE_HERO_BODY_REFERENCE.policyUrl,NATIVE_HERO_BODY_REFERENCE.programUrl,NATIVE_HERO_OUTLINE_REFERENCE.programUrl].map(async url=>{
      const response=await fetch(url);if(!response.ok)throw new Error(`Native body source ${response.status}`);return response.text();
    }));
    const digest=await crypto.subtle.digest('SHA-256',new TextEncoder().encode(text));
    if(Array.from(new Uint8Array(digest),b=>b.toString(16).padStart(2,'0')).join('')!==NATIVE_HERO_BODY_REFERENCE.policySha256)throw new Error('Native body policy hash mismatch');
    return{policy:JSON.parse(text) as Policy,programCode,outlineCode};
  })().catch(error=>{sourcePromise=null;throw error;});
  return sourcePromise;
}

/** SkeletonUtils clones share prototype materials. Rebind each clone's matrix
 * callback so every actor draw supplies its own matrices to that shared shader. */
export function bindNativeBodyDrawMatrices(root:THREE.Object3D) {
  root.traverse(object=>{
    if(!(object instanceof THREE.Mesh))return;
    const material=object.material;
    if(!(material instanceof THREE.ShaderMaterial)||!material.userData.nativeHeroBodyReference)return;
    bindNativeHeroMaterialMatrices(object,material);
  });
}

export async function applyNativePracticeBody(root:THREE.Group,hero:HeroId,authoredLightDirection:readonly[number,number,number]) {
  const {policy,programCode,outlineCode}=await source(), row=policy.heroes.find(item=>item.hero===hero);
  if(!row)throw new Error(`Source body material missing for ${hero}`);
  const floats=new Map(row.savedProperties.m_Floats),colors=new Map(row.savedProperties.m_Colors),main=row.textures.find(item=>item.slot==='_MainTex');
  if(!main)throw new Error('Source body MainTex binding missing');
  const number=(name:string)=>{const value=floats.get(name);if(value===undefined)throw new Error(`Source body float missing ${name}`);return value;};
  const color=(name:string):[number,number,number,number]=>{const value=colors.get(name);if(!value)throw new Error(`Source body color missing ${name}`);return[value.r,value.g,value.b,value.a];};
  const v3=(value:readonly number[]):[number,number,number]=>[value[0],value[1],value[2]];
  const lights=policy.lightingSource.authoredHighHeroGlobals,meshes:THREE.Mesh[]=[];
  root.traverse(object=>{if(object instanceof THREE.Mesh)meshes.push(object);});
  for(const mesh of meshes){
    if(!(mesh.material instanceof THREE.MeshBasicMaterial)||!mesh.material.map)throw new Error('Source body texture unavailable');
    const previous=mesh.material;
    const input:NativeHeroBodyInputs={passIndex:1,blobIndex:6,programCode,localSpace:'reflected-x',
      matrices:{objectToWorld:new THREE.Matrix4(),view:new THREE.Matrix4(),viewProjection:new THREE.Matrix4()},
      globals:{_MainLightDir:authoredLightDirection,_HeroEnvColor:v3(lights._HeroEnvColor),_HeroEvnIntensity:lights._HeroEvnIntensity,_HeroMainLightColor:v3(lights._HeroMainLightColor),g_ExposureScale:NATIVE_BODY_OUTPUT_PROFILE.reset.exposureScale,g_ColorMatrix:new THREE.Matrix4().fromArray(NATIVE_BODY_OUTPUT_PROFILE.reset.colorMatrixColumnMajor)},
      material:{_MainTex_ST:[main.scale.x,main.scale.y,main.offset.x,main.offset.y],_HightOffset:color('_HightOffset'),_FresnelPow:number('_FresnelPow'),_FresnelIntension:number('_FresnelIntension'),_RimColor:color('_RimColor'),_HurtColor:color('_HurtColor'),_TriggerLevelOffset:number('_TriggerLevelOffset'),_ConstCloudShadowColor:v3(color('_ConstCloudShadowColor')),_MulColor:number('_MulColor'),_PlayerId:number('_PlayerId')},
      mainTexture:previous.map!,sampler:{filterMode:1,wrapU:0,wrapV:0,anisotropy:1,mipBias:0,mipCount:1,flipY:true,colorDomain:'native-encoded-rgb'}};
    mesh.material=await createNativeHeroBodyMaterial(input);previous.map?.dispose();previous.dispose();
  }
  bindNativeBodyDrawMatrices(root);
  root.userData.nativePracticeBodyProfile=NATIVE_PRACTICE_BODY_PROFILE;
  const outlineMaterial=await createNativeHeroOutlineMaterial({passIndex:0,blobIndex:1,programCode:outlineCode,localSpace:'reflected-x',
    matrices:{objectToWorld:new THREE.Matrix4(),viewProjection:new THREE.Matrix4()},
    globals:{g_ColorMatrix:new THREE.Matrix4().fromArray(NATIVE_BODY_OUTPUT_PROFILE.reset.colorMatrixColumnMajor)},
    material:{_OutlineColor:color('_OutlineColor'),_OutlineSize:number('_OutlineSize')}});
  return {outlineMaterial};
}
