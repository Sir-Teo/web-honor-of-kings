import * as T from './lib/three.module.min.js'

export function effectPool(scene,data,map,options){
  const geometry=new T.BufferGeometry()
  geometry.setAttribute('position',new T.Float32BufferAttribute(data.position,3))
  if(data.uv)geometry.setAttribute('uv',new T.Float32BufferAttribute(data.uv,2))
  if(data.rgba)geometry.setAttribute('color',new T.Float32BufferAttribute(data.rgba,4))
  else if(data.colors)geometry.setAttribute('color',new T.Float32BufferAttribute(data.colors,3))
  geometry.setIndex(data.index)
  if(map)map.colorSpace=T.SRGBColorSpace
  const material=new T.MeshBasicMaterial({
    map,side:T.DoubleSide,transparent:true,depthWrite:false,vertexColors:!!(data.rgba||data.colors),
    ...options
  })
  const meshes=[]
  let used=0
  return {
    take(opacity){
      if(used===meshes.length){
        const mesh=new T.Mesh(geometry,material)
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
