import {curveValue} from './particle-frame.js'
import * as T from './lib/three.module.min.js'

// Projectiles can occupy different cells at once. Texture clones share
// the image and keep just the per-instance UV transform.
export function spriteTile(mesh,map,layer,age,reduced,masked){
  const material=mesh.material
  if(material.map===map){
    material.map=map.clone()
    material.map.repeat.set(1/layer.columns,1/layer.rows)
    material.map.needsUpdate=true
    if(masked)material.alphaMap=material.map
  }
  const total=layer.columns*layer.rows
  const i=reduced?0:Math.min(total-1,Math.floor(total*curveValue(layer.frames,age/layer.life)))
  material.map.offset.set(i%layer.columns/layer.columns,1-(1+Math.floor(i/layer.columns))/layer.rows)
}

export function effectPool(scene,data,map,options,capacity=0){
  const geometry=new T.BufferGeometry()
  geometry.setAttribute('position',new T.Float32BufferAttribute(data.position,3))
  if(data.uv)geometry.setAttribute('uv',new T.Float32BufferAttribute(data.uv,2))
  if(data.rgba)geometry.setAttribute('color',new T.Float32BufferAttribute(data.rgba,4))
  else if(data.colors)geometry.setAttribute('color',new T.Float32BufferAttribute(data.colors,3))
  geometry.setIndex(data.index)
  if(map)map.colorSpace=T.SRGBColorSpace
  const material=new T.MeshBasicMaterial({
    map,side:T.DoubleSide,transparent:true,depthWrite:false,vertexColors:!!(data.rgba||data.colors),
    // Additive light sums both faces without changing the depth buffer.
    // Drawing the two sides separately only repeats setup and vertex work.
    forceSinglePass:options?.blending===T.AdditiveBlending&&!options.depthWrite,
    ...options
  })
  const meshes=[]
  let used=0
  return {
    take(opacity){
      if(used===meshes.length){
        const mesh=capacity?new T.InstancedMesh(geometry,material,capacity):new T.Mesh(geometry,material)
        if(capacity){
          mesh.instanceMatrix.setUsage(T.DynamicDrawUsage)
          mesh.frustumCulled=false
        }
        mesh.name=data.name
        scene.add(mesh)
        meshes.push(mesh)
      }
      const mesh=meshes[used++]
      // Simultaneous impacts can be at different points in their fade.
      if(opacity!=null&&mesh.material===material)mesh.material=material.clone()
      if(mesh.material!==material)mesh.material.opacity=opacity??material.opacity
      mesh.visible=true
      return mesh
    },
    finish(){
      for(let i=used;i<meshes.length;i++)meshes[i].visible=false
      used=0
    }
  }
}

// Game coordinates use X/Y on the ground. The scene uses X/Z.
export function groundEffects(pools){
  return function place(name,p,y,yaw,size,opacity){
    const mesh=pools[name].take(opacity)
    mesh.position.set(p.x,y,p.y)
    mesh.rotation.set(-Math.PI/2,yaw,0,'YXZ')
    mesh.scale.setScalar(size)
    return mesh
  }
}

// The second texture multiplies both color and alpha. Its UV can be
// displaced along both axes by the first texture's red channel.
export function colorMask(mesh,distort=0,gain=null){
  mesh.userData.colorMask=true
  mesh.userData.maskDistortion=distort
  mesh.userData.maskGain=gain
  mesh.material.customProgramCacheKey=()=>'color-mask-'+distort+'-'+gain
  mesh.material.onBeforeCompile=shader=>{
    const shift=distort?` + vec2(sampledDiffuseColor.r * ${distort.toFixed(6)})`:''
    shader.fragmentShader=shader.fragmentShader.replace('#include <alphamap_fragment>',
      `diffuseColor *= texture2D(alphaMap, vAlphaMapUv${shift});`)
    if(gain)shader.fragmentShader=shader.fragmentShader.replace('#include <colorspace_fragment>',
      `#include <colorspace_fragment>
       gl_FragColor=clamp(gl_FragColor*vec4(vec3(${gain[0].toFixed(6)}),${gain[2].toFixed(6)}),0.0,1.0);`)
  }
}

// Cut out transparent texels before vertex and animation fades. The
// material's alphaTest would discard the entire mesh as it faded.
export function sampleCutoff(mesh,cutoff){
  const mat=mesh.material
  mesh.userData.sampleCutoff=cutoff
  mat.customProgramCacheKey=()=>'sample-cutoff-'+cutoff
  mat.onBeforeCompile=shader=>{
    shader.fragmentShader=shader.fragmentShader.replace('#include <map_fragment>',
      `#include <map_fragment>
       if(sampledDiffuseColor.a < ${cutoff.toFixed(6)}) discard;`)
  }
}

export function sample(clip,age){
  const frame=Math.min(clip.frames.length-1,Math.max(0,age*clip.rate))
  const i=Math.floor(frame),a=clip.frames[i],b=clip.frames[i+1]||a
  return a.map((value,j)=>T.MathUtils.lerp(value,b[j],frame-i))
}

export function impactSprites(scene,name,map,additive){
  const items=[]
  let used=0
  map.colorSpace=T.SRGBColorSpace
  return {
    take(){
      if(used===items.length){
        const blending=additive?T.AdditiveBlending:T.NormalBlending
        // Sparks start inside the struck mesh. Let the contact flash show
        // through it, while the flying debris still passes behind actors.
        const sprite=new T.Sprite(new T.SpriteMaterial({
          map,blending,depthWrite:false,depthTest:blending!==T.AdditiveBlending
        }))
        sprite.name=name
        scene.add(sprite)
        items.push(sprite)
      }
      const sprite=items[used++]
      sprite.visible=true
      return sprite
    },
    finish(){
      for(let i=used;i<items.length;i++)items[i].visible=false
      used=0
    }
  }
}

// Each impact owns its threshold. Concurrent effects may be at different
// frames even though the textures are shared.
export function dissolve(mesh,layer,threshold){
  if(!mesh.userData.dissolve){
    const params=new T.Vector2(0,layer.range)
    mesh.userData.dissolve=params
    mesh.material.onBeforeCompile=shader=>{
      shader.uniforms.effectFade={value:params}
      shader.fragmentShader='uniform vec2 effectFade;\n'+shader.fragmentShader.replace(
        '#include <alphamap_fragment>',
        'diffuseColor.a *= clamp((texture2D(alphaMap,vAlphaMapUv).r - effectFade.x) / effectFade.y, 0.0, 1.0);')
    }
  }
  mesh.userData.dissolve.x=threshold
}
