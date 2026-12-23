import * as T from './lib/three.module.min.js'

// The exported Xiao Qiao mesh shares one material. Prop1 has rigid weights
// and no triangles cross the seam, so isolate those faces without reskinning.
export function splitFan(body){
  const mesh=body.children.find(part=>part.isSkinnedMesh)
  const bone=mesh.skeleton.bones.findIndex(b=>b.name==='Bip001 Prop1')
  const g=mesh.geometry,held=[],other=[]
  for(const j of g.index.array)(g.attributes.skinIndex.getX(j)===bone?held:other).push(j)
  g.setIndex(other.concat(held))
  body.weaponRange=g.drawRange
  return released=>g.setDrawRange(0,released?other.length:g.index.count)
}

// Kaizer's Prop1 stays in his right hand through Spell1. Use a smaller
// copy for the blade thrown from his left, matching the current outfit.
export function vortexBlade(mesh){
  const size=1.1
  const bone=mesh.skeleton.bones.findIndex(b=>b.name==='Bip001 Prop1')
  const g=mesh.geometry,{position,uv,skinIndex}=g.attributes
  const points=[],coords=[],index=[],vertices=new Map()
  for(const j of g.index.array){
    if(skinIndex.getX(j)!==bone)continue
    if(!vertices.has(j)){
      vertices.set(j,vertices.size)
      points.push(position.getX(j),position.getY(j),position.getZ(j))
      coords.push(uv.getX(j),uv.getY(j))
    }
    index.push(vertices.get(j))
  }
  const flying=new T.BufferGeometry()
  flying.setIndex(index)
  flying.setAttribute('position',new T.Float32BufferAttribute(points,3))
  flying.setAttribute('uv',new T.Float32BufferAttribute(coords,2))
  flying.center()
  const fan=new T.Mesh(flying,new T.MeshBasicMaterial({map:mesh.material.map,side:T.DoubleSide}))
  fan.visible=false
  fan.scale.set(-size,size,size)
  fan.castShadow=true
  fan.updateFlight=(f,t,visible)=>{
    const released=f?.x!=null
    fan.visible=released&&visible
    if(!fan.visible)return
    const angle=(t-f.release)*22
    fan.position.set(f.x,1.45+.14*Math.sin(angle),f.y)
    fan.rotation.set(.18*Math.cos(angle),angle,.22,'YXZ')
  }
  return fan
}
