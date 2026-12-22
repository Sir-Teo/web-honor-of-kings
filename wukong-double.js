import {FrontSide,Vector3} from './lib/three.module.min.js'
import {doubleSkin} from './assets/wukong-double.js'
import {doubleDuration} from './double-motion.js'

// The APK renders the textured pass with SrcAlpha, OneMinusSrcAlpha and
// the orange rim with One, One. Combine both in one premultiplied draw
// so the same skinned fragment supplies the lit edge and the staff pose.
function doubleShader(shader){
  shader.uniforms.doubleRim={value:this.doubleRim}
  const vary='varying vec3 vDoubleNormal, vDoubleView;\n'
  shader.vertexShader=vary+shader.vertexShader.replace('#include <project_vertex>',`
    #include <project_vertex>
    vDoubleNormal=normalize(transformedNormal);
    vDoubleView=-mvPosition.xyz;
  `)
  shader.fragmentShader=vary+'uniform vec3 doubleRim;\n'+shader.fragmentShader
    .replace('#include <map_fragment>',`
      vec3 texel=sRGBTransferOETF(texture2D(map,vMapUv)).rgb;
      vec3 tint=clamp(texel*diffuse,0.0,1.0);
      diffuseColor.rgb=tint*(tint*(0.305306017*tint+0.682171106)+0.0125228781);
    `)
    .replace('#include <premultiplied_alpha_fragment>',`
      #include <premultiplied_alpha_fragment>
      float cosine=max(0.0,dot(normalize(vDoubleNormal),normalize(vDoubleView)));
      gl_FragColor.rgb+=doubleRim*pow(max(0.001,1.0-cosine),${doubleSkin.power.toFixed(1)});
    `)
}

export function prepareDouble(body){
  const part=body.children.find(mesh=>mesh.isSkinnedMesh)
  const material=body.doubleMaterial=part.material
  material.side=FrontSide
  material.transparent=true
  material.premultipliedAlpha=true
  material.depthWrite=true
  material.doubleRim=new Vector3()
  material.onBeforeCompile=doubleShader
  material.needsUpdate=true
  part.castShadow=false
  return body
}

// Fit the active part of the controller to the browser's strike window.
// Sample from the absolute age, including when a replay seeks backwards.
export function shadeDouble(body,age,execute=false){
  // The Canvas battle cache also needs to distinguish strikes of equal
  // opacity when the viewer seeks directly between the two animations.
  body.last=execute?'DoubleExecute':'DoubleStrike'
  const frames=execute?doubleSkin.execute:doubleSkin.atk
  const f=Math.min(1,Math.max(0,age/doubleDuration))*(frames.length-1)
  const i=Math.floor(f),a=frames[i],b=frames[i+1]||a,t=f-i
  const sample=n=>a[n]+(b[n]-a[n])*t
  const material=body.doubleMaterial
  material.color.setScalar(sample(0)*doubleSkin.multiplier)
  material.opacity=Math.min(1,sample(1)*doubleSkin.multiplier)
  material.doubleRim.set(sample(2),sample(3),sample(4)).multiplyScalar(sample(5)*doubleSkin.gain)
}
