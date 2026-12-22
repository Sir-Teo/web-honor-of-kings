import * as T from './lib/three.module.min.js'
import {effectPool,sample} from './effect-pool.js'
import {particleFrame} from './particle-frame.js'
import {spinDuration,spinRadius} from './mech-timing.js'

// At native scale the bright rim spans four map units from the mech.
const battleScale=spinRadius/4

export function transform(node){
  const m=new T.Object3D()
  m.position.fromArray(node.position)
  m.quaternion.fromArray(node.rotation).normalize()
  m.scale.fromArray(node.scale)
  m.updateMatrix()
  return m.matrix
}

// Both shaders use the original mesh UVs for their second texture. Unity
// clips the band before its vertex fade and offsets both rim UVs by red.
function configure(mesh,layer){
  const mat=mesh.material
  mesh.userData.rotor=layer
  if(!layer.mask)return
  if(layer.scroll)mat.map=mat.map.clone()
  if(layer.scroll||layer.offsetSpeed)mat.alphaMap=mat.alphaMap.clone()
  if(layer.scroll)return colorMask(mesh,layer.distort)
  mat.customProgramCacheKey=()=>layer.mesh
  mat.onBeforeCompile=shader=>{
    const chunk=
      `float band = sampledDiffuseColor.a * clamp((texture2D(alphaMap,vAlphaMapUv).r - (${layer.threshold})) / ${layer.range}, 0.0, 1.0);
       if (band < ${layer.cutoff}) discard;
       diffuseColor.a *= band / max(sampledDiffuseColor.a, 0.001);`
    shader.fragmentShader=shader.fragmentShader.replace('#include <alphamap_fragment>',chunk)
  }
}

export async function loadRotor(scene,data,quality,loader){
  const names=quality==='eco'?data.low:Object.keys(data.layers)
  const images=new Map()
  function texture(slot){
    if(!slot)return null
    if(!images.has(slot.name))images.set(slot.name,loader.loadAsync('assets/'+slot.name+'.png').then(map=>{
      map.wrapS=map.wrapT=T.RepeatWrapping
      map.repeat.fromArray(slot.repeat)
      return map
    }))
    return images.get(slot.name)
  }
  const root=transform(data)
  const layers=await Promise.all(names.map(async name=>{
    const layer=data.layers[name]
    const [map,alphaMap]=await Promise.all([texture(layer.map),texture(layer.mask)])
    const pool=effectPool(scene,data.meshes[layer.mesh],map,{alphaMap,
      blending:layer.scroll?T.NormalBlending:T.AdditiveBlending})
    if(name==='keji')layer.offsetSpeed=data.offsetSpeed
    const local=root.clone()
    if(layer.parent)local.multiply(transform(layer.parent))
    local.multiply(transform({...layer,scale:[1,1,1]}))
    const position=new T.Vector3(),rotation=new T.Quaternion()
    local.decompose(position,rotation,new T.Vector3())
    return {pool,layer,position,rotation}
  }))
  const span=Math.max(...layers.map(({layer})=>layer.life))
  const base=new T.Object3D()
  function draw(age,point,yaw=0,reduced=false){
    if(age<0||age>=spinDuration)return
    const t=span*age/spinDuration
    const motion=reduced?0:t
    if(point){
      base.position.set(point.x,0,point.y)
      base.scale.set(-battleScale,battleScale,battleScale)
    }else{
      base.position.set(0,0,0)
      base.scale.setScalar(.64)
    }
    base.rotation.y=yaw
    base.updateMatrix()
    for(const {layer:l,pool,position,rotation} of layers){
      const f=particleFrame(l,t)
      if(!f)continue
      for(let i=0;i<l.count;i++){
        const [r,g,b,a]=l.tint
        const m=pool.take(Math.min(1,a*l.gain)*f.alpha*(reduced?.55:1))
        if(!m.userData.rotor)configure(m,l)
        const mat=m.material
        mat.color.setRGB(r*f.rgb[0],g*f.rgb[1],b*f.rgb[2]).multiplyScalar(l.gain/255)
        if(l.scroll){
          mat.map.offset.x=l.scroll[0]*motion%1
          mat.alphaMap.offset.x=l.scroll[1]*motion%1
        }else if(l.offsetSpeed)mat.alphaMap.offset.y=l.offsetSpeed*motion
        m.position.copy(position)
        m.quaternion.copy(rotation)
        // Distribute the randomized burst evenly so a seek repeats the same frame.
        m.rotateZ(l.angle+l.spin*motion+l.spread*i/l.count)
        m.scale.setScalar(f.width)
        m.applyMatrix4(base.matrix)
      }
    }
  }
  return {draw,finish(){for(const {pool} of layers)pool.finish()}}
}

export function colorMask(mesh,distort=0){
  mesh.userData.mechColorMask=true
  mesh.userData.maskDistortion=distort
  mesh.material.customProgramCacheKey=()=>'mech-mask-'+distort
  mesh.material.onBeforeCompile=shader=>{
    const shift=distort?` + vec2(sampledDiffuseColor.r * ${distort})`:''
    shader.fragmentShader=shader.fragmentShader.replace('#include <alphamap_fragment>',
      `diffuseColor *= texture2D(alphaMap, vAlphaMapUv${shift});`)
  }
}

export async function loadPulse(scene,data,quality,loader){
  const [map,alphaMap,light]=await Promise.all(['mech-pulse','mech-ripple',quality!=='eco'&&'level-glow_shan']
    .map(key=>key?loader.loadAsync('assets/'+key+'.png'):null))
  alphaMap.wrapS=alphaMap.wrapT=T.RepeatWrapping
  alphaMap.repeat.x=data.tile
  const wave=effectPool(scene,data.shape,map,{alphaMap,blending:T.AdditiveBlending})
  const plane=new T.PlaneGeometry()
  const quad={name:'mech-flash',position:plane.attributes.position.array,uv:plane.attributes.uv.array,index:plane.index}
  const glow=light&&effectPool(scene,quad,light,{blending:T.AdditiveBlending,depthTest:false})
  function draw(age,p,camera,reduced){
    if(reduced||age<0||age*data.rate>=data.frames.length-1)return
    const scale=p?battleScale:.64
    const [size,v,opacity,gain,offset]=sample(data,age)
    const m=wave.take(Math.min(1,opacity*gain))
    m.position.set(p?.x??0,data.height*scale,p?.y??0)
    m.quaternion.fromArray(data.rotation)
    m.scale.setScalar(size*scale)
    const mat=m.material
    if(!m.userData.mechColorMask){
      mat.map=map.clone()
      mat.alphaMap=alphaMap.clone()
      colorMask(m)
    }
    mat.map.offset.y=offset
    mat.alphaMap.offset.y=v
    mat.color.fromArray(data.tint).multiplyScalar(gain)
    const l=data.glow,f=glow&&particleFrame(l,age-l.delay)
    if(!f)return
    const [r,g,b,a]=l.tint
    const flash=glow.take(f.alpha*Math.min(1,l.gain*a))
    flash.material.color.setRGB(r*f.rgb[0],g*f.rgb[1],b*f.rgb[2]).multiplyScalar(l.gain/255)
    flash.position.copy(m.position)
    flash.scale.setScalar(scale*f.width)
    if(p)flash.quaternion.copy(camera.quaternion)
    else scene.getWorldQuaternion(flash.quaternion).invert().multiply(camera.quaternion)
  }
  return {draw,finish(){wave.finish();glow?.finish()}}
}
