import * as T from './lib/three.module.min.js'

export async function loadDefeat(id,loader){
  const [part,noise]=await Promise.all([
    fetch('./assets/'+id+'-defeat.json').then(r=>r.json()),
    loader.loadAsync('./assets/golem-noise.png')
  ])
  noise.wrapS=noise.wrapT=T.RepeatWrapping
  return {...part,noise}
}

export function defeatMaterial({defeat,noise}){
  const alphaMap=noise.clone()
  alphaMap.repeat.fromArray(defeat.uv)
  const dissolve={value:new T.Vector2(defeat.threshold[0],defeat.width)}
  const material=new T.MeshBasicMaterial({
    alphaMap,side:T.DoubleSide,transparent:true,depthWrite:false,
    blending:T.AdditiveBlending,forceSinglePass:true,
    polygonOffset:true,polygonOffsetFactor:-1,polygonOffsetUnits:-1,
    color:new T.Color().fromArray(defeat.tint).multiplyScalar(defeat.gain),
    onBeforeCompile(shader){
      shader.uniforms.dissolve=dissolve
      shader.fragmentShader='uniform vec2 dissolve;\n'+shader.fragmentShader.replace(
        '#include <alphamap_fragment>',`
          float mask=texture2D(alphaMap,vAlphaMapUv).g;
          diffuseColor.a *= mask*smoothstep(dissolve.x,dissolve.x+dissolve.y,mask);
        `)
    }
  })
  material.dissolve=dissolve
  return material
}

export function updateDefeat(group,age,reduced){
  const {mesh,clip,body}=group.defeatEffect
  const dying=age!=null
  const frame=dying?Math.min(clip.fade.length-1,Math.max(0,age*clip.rate)):0
  const i=Math.floor(frame)
  const sample=values=>T.MathUtils.lerp(values[i],values[i+1]??values[i],frame-i)
  const fade=sample(clip.fade)
  const surface=body.material
  if(surface.transparent!==(fade<1)){
    surface.transparent=fade<1
    surface.depthWrite=!surface.transparent
    surface.needsUpdate=true
  }
  surface.opacity=fade
  body.visible=fade>0
  mesh.visible=dying&&fade>0
  if(!mesh.visible)return
  const time=reduced?0:age*.1
  const {material}=mesh
  material.alphaMap.offset.set(clip.uv[2]+time*clip.speed[0],clip.uv[3]+time*clip.speed[1])
  material.dissolve.value.x=sample(clip.threshold)
  material.opacity=clip.tint[3]*fade
}
