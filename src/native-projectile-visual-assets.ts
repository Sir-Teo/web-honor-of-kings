import {assetSha256} from './asset-sha256';
import * as THREE from 'three';
import {NATIVE_ANGELA_S1_PARTICLE_PROFILE as profile}from'./native-projectile-visual-profile';
/** Authenticate exact source bytes before constructing the caller-owned image texture. */
export async function loadNativeProjectileVisualAssets(){
  async function authenticated(url:string,expected:string){
    const response=await fetch(url);if(!response.ok)throw new Error(`Particle source HTTP${response.status}`);
    const bytes=await response.arrayBuffer(),hash=await assetSha256(bytes);
    if(hash!==expected)throw new Error('Particle source hash mismatch');return bytes;
  }
  const [program,png]=await Promise.all([authenticated(profile.variant.programUrl,profile.variant.programSha256),authenticated(profile.texture.url,profile.texture.sha256)]);
  const image=new Image(),url=URL.createObjectURL(new Blob([png],{type:'image/png'}));image.src=url;
  try{await image.decode();}finally{URL.revokeObjectURL(url);}
  const texture=new THREE.Texture(image);texture.needsUpdate=true;
  return{programCode:new TextDecoder().decode(program),texture};
}
