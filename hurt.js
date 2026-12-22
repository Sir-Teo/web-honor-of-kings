import {hurtCurves} from './assets/hurt.js'
import {curveValue} from './particle-frame.js'

// Use the same spacing as lane and jungle recoil. Secondary hits shouldn't
// restart the white frame or turn a long combo into continuous flashing.
const impacts=new WeakMap()
export const lastImpact=u=>impacts.get(u)
export function recordHurt(u,t){
  const last=impacts.get(u)
  if(last&&last.life===u.life&&t>=last.at&&t-last.at<.38)return
  impacts.set(u,{at:t,life:u.life})
}

export function hurtFrame(u,t,reduced){
  if(reduced||!u.hp||u.moonUntil>t)return
  const hit=u.replayHit??impacts.get(u)
  if(!hit||u.life!==hit.life)return
  const age=t-hit.at
  const tracks=u.hero?hurtCurves.hero:
    u.kind==='tower'||u.kind==='base'?hurtCurves.structure:hurtCurves.unit
  // Structure red has a long zero tail. The green and blue channels have
  // already ended by the first zero red key.
  if(age<0||age>=tracks[0].at(-1)[0]-1e-8)return
  const red=curveValue(tracks[0],age)
  if(red>0)return [red,curveValue(tracks[1],age),curveValue(tracks[2],age),curveValue(tracks[3],age)]
}

// Add to the existing shader after lighting, armor and material sampling.
// The fourth component controls edge sharpness, not opacity.
function install(material,uniform){
  const original=material.onBeforeCompile
  const program=material.customProgramCacheKey()+'-hurt'
  material.customProgramCacheKey=()=>program
  material.onBeforeCompile=(shader,renderer)=>{
    original.call(material,shader,renderer)
    shader.uniforms.hurtColor=uniform
    shader.vertexShader='uniform vec4 hurtColor;\nvarying vec3 vHurt;\n'+shader.vertexShader.replace(
      '#include <project_vertex>',`
      #include <project_vertex>
      vHurt=vec3(0.0);
      if(hurtColor.x>0.0){
        #ifdef USE_SKINNING
          vec3 posed=transformedNormal;
        #else
          vec3 posed=normalMatrix*normal;
        #endif
        float facing=posed.z*inversesqrt(max(dot(posed,posed),0.000001));
        float edge=1.0-clamp(facing,0.0,1.0);
        vec3 tint=pow(edge,hurtColor.w+0.001)*hurtColor.rgb;
        vHurt=tint*tint;
      }
    `)
    shader.fragmentShader='varying vec3 vHurt;\n'+shader.fragmentShader.replace(
      '#include <opaque_fragment>',`
      outgoingLight+=clamp(vHurt,0.0,1.0);
      #include <opaque_fragment>
    `)
  }
}

export function bindHurt(body,structure=false){
  const uniform=body.hurtColor={value:new Float32Array(4)}
  if(structure){
    // Structure clones share geometry and textures but each needs its own
    // material. Never light the collapsed model or floating armor panels.
    const part=body.isMesh?body:body.children[0]
    part.material=part.material.clone()
    install(part.material,uniform)
    return
  }
  body.traverse(part=>{
    if(!part.isSkinnedMesh||part.stormEffect||part.defeatLayer||part.isOutline)return
    if(!part.geometry.attributes.normal)part.geometry.computeVertexNormals()
    install(part.material,uniform)
  })
}

export function updateHurt(body,u,t,reduced){
  const frame=body.hurt=hurtFrame(u,t,reduced)
  if(body.hurtColor){
    if(frame)body.hurtColor.value.set(frame)
    else body.hurtColor.value.fill(0)
  }
}
