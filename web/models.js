import * as T from './lib/three.module.min.js'

const cache = new Map()
// Share successful and pending loads across previews and matches. A network
// failure must leave the key available for the next attempt.
function cached(key,load){
  if(!cache.has(key))cache.set(key,load().catch(error=>{
    cache.delete(key)
    throw error
  }))
  return cache.get(key)
}
export async function loadBody(id,detail=false) {
  if(id===537){
    const [base,transformed]=await Promise.all([loadBody('537',detail),loadBody('legacy')])
    const group=new T.Group()
    group.add(base,transformed)
    group.base=base;group.transformed=transformed
    transformed.traverse(part=>{if(part.isMesh)part.material.color.multiplyScalar(1.8)})
    transformed.visible=false
    return group
  }
  return (await bodyFactory(id,detail))()
}

export async function bodyFactory(id,detail=false) {
  const model=detail&&[538,'537','azure','crimson','lizard'].includes(id)?id+'-detail':id
  const [{nodes,parts},map,suit,wings]=await cached(model,()=>Promise.all([
    fetch('./assets/'+(id==='tempest'?'vanguard':model)+'.json').then(r=>{
      if(!r.ok)throw Error('Missing model '+model)
      return r.json()
    }),
    new T.TextureLoader().loadAsync('./assets/'+id+'-body.png'),
    id===193?new T.TextureLoader().loadAsync('./assets/193-suit.png'):null,
    id===110?new T.TextureLoader().loadAsync('./assets/110-wings.png'):null
  ]))
  map.colorSpace=T.SRGBColorSpace
  if(wings)wings.colorSpace=T.SRGBColorSpace
  if(suit)suit.colorSpace=T.SRGBColorSpace
  return ()=>instantiate(nodes,parts,map,suit,wings)
}

function instantiate(nodes,parts,map,suit,wings){
  const group = new T.Group()
  const bones={}
  for(const [key,tr] of Object.entries(nodes)) {
    const b=bones[key]=new T.Bone()
    b.name=tr.name
    b.position.fromArray(tr.position)
    b.quaternion.fromArray(tr.rotation)
    b.scale.fromArray(tr.scale)
  }
  for(const [key,tr] of Object.entries(nodes)) (bones[tr.parent]||group).add(bones[key])
  for(const part of parts) {
    const g = new T.BufferGeometry()
    g.setAttribute('position',new T.Float32BufferAttribute(part.position,3))
    g.setAttribute('uv',new T.Float32BufferAttribute(part.uv,2))
    g.setAttribute('skinWeight',new T.Float32BufferAttribute(part.weights,4))
    g.setAttribute('skinIndex',new T.Uint16BufferAttribute(part.joints,4))
    g.setIndex(part.index)
    const armored=suit&&part.name.includes('_Suit_')
    const wing=wings&&part.name.includes("_Wing")
    const mesh=new T.SkinnedMesh(g,new T.MeshBasicMaterial({map:wing?wings:armored?suit:map,side:T.DoubleSide}))
    if(wing){group[part.name.includes("Wing01")?"openWing":"foldedWing"]=mesh;mesh.visible=mesh===group.foldedWing}
    if(suit){group[armored?"suit":"normal"]=mesh;mesh.visible=!armored}
    mesh.bind(new T.Skeleton(part.bones.map(k=>bones[k]),part.bind.map(v=>new T.Matrix4().set(...v))),new T.Matrix4())
    mesh.frustumCulled=false
    group.add(mesh)
  }
  group.bones=bones
  group.scale.x=-1
  return group
}

export function setArmor(model,on){
  model.normal.visible=!on
  model.suit.visible=on
}

// Optional clips may key extra wing and accessory transforms. Capture them
// on entry, so even a mid-frame interruption hands the base rig back intact.
export function registerVariation(model,base,clip){
  const extra=clip.tracks.filter(([key,prop])=>!base.tracks.some(([k,p])=>k===key&&p===prop))
  if(!extra.length)return
  model.variations??=new Map()
  model.variations.set(clip,extra.map(([key,prop])=>model.bones[key][prop]))
}

export function animate(model,clip,elapsed,alternate=false,once=false,weight=1) {
  if(model.variations&&model.currentClip!==clip){
    if(model.restoreTracks)for(const [value,saved] of model.restoreTracks)value.copy(saved)
    model.restoreTracks=model.variations.get(clip)?.map(value=>[value,value.clone()])
    model.currentClip=clip
  }
  if(model.transformed){
    model.base.visible=!alternate
    model.transformed.visible=alternate
    model=alternate?model.transformed:model.base
  }
  if(model.openWing){
    model.openWing.visible=alternate
    model.foldedWing.visible=!alternate
  }
  const {rows,rate,tracks}=clip
  const f=once?Math.min(elapsed*rate,rows.length-1):elapsed*rate%(rows.length-1)
  const row=rows[Math.floor(f)]
  const next=rows[Math.floor(f)+1]||row
  const t=f%1
  let i=0
  for(const [key,prop] of tracks) {
    const target=model.bones[key][prop]
    if(prop==='quaternion') {
      const rotation=weight===1?target:blendQ
      rotation.fromArray(row,i).normalize().slerp(q.fromArray(next,i).normalize(),t)
      if(weight!==1)target.slerp(rotation,weight)
      i+=4
    } else {
      const vector=weight===1?target:blendV
      vector.fromArray(row,i).lerp(v.fromArray(next,i),t)
      if(weight!==1)target.lerp(vector,weight)
      i+=3
    }
  }
}
const q=new T.Quaternion(),v=new T.Vector3(),blendQ=new T.Quaternion(),blendV=new T.Vector3()

// Ying’s partial tracks leave some hair and cloth bones unkeyed. Sample
// Idle underneath them and blend the two long flourishes at both ends.
export function layeredPose(model,base,clip,pose){
  animate(model,base,0)
  animate(model,clip,pose.elapsed,false,true,pose.weight)
}

export function motion(id,action) {
  const url='./assets/'+id+'-'+action.toLowerCase()+'.json'
  return cached(url,()=>fetch(url).then(r=>{
    if (!r.ok) throw Error('Missing animation '+url)
    return r.json()
  }))
}

// Arthur's shield is rigidly bound to the Dun bone in the combined APK mesh.
// Preserve its UVs and use the same body texture for the orbiting copies.
export function shieldOrbit(body){
  const source=body.children.find(child=>child.isSkinnedMesh)
  const bone=source.skeleton.bones.findIndex(b=>b.name==='Dun')
  const {index,attributes:{skinIndex,position,uv}}=source.geometry
  const points=[],coords=[]
  for(let i=0;i<index.count;i+=3){
    const face=[index.getX(i),index.getX(i+1),index.getX(i+2)]
    if(!face.every(v=>skinIndex.getX(v)===bone))continue
    for(const v of face){
      points.push(position.getX(v),position.getY(v),position.getZ(v))
      coords.push(uv.getX(v),uv.getY(v))
    }
  }
  const geometry=new T.BufferGeometry()
  geometry.setAttribute('position',new T.Float32BufferAttribute(points,3))
  geometry.setAttribute('uv',new T.Float32BufferAttribute(coords,2))
  geometry.center().rotateX(-Math.PI/2)
  const orbit=new T.Group()
  const material=source.material.clone()
  material.color.multiplyScalar(1.6)
  for(let i=0;i<3;i++){
    const shield=new T.Mesh(geometry,material)
    const angle=i*Math.PI*2/3
    shield.position.set(3.1*Math.sin(angle),1.2,3.1*Math.cos(angle))
    shield.rotation.y=angle
    orbit.add(shield)
  }
  body.add(orbit)
  orbit.visible=false
  return orbit
}

export function fadeBody(model,opacity){
  if(model.fadeOpacity===opacity)return
  model.fadeOpacity=opacity
  model.traverse(part=>{
    if(!part.isMesh)return
    const m=part.material
    if(m.transparent!==(opacity<1)){
      m.transparent=opacity<1
      m.depthWrite=!m.transparent
      m.needsUpdate=true
    }
    m.opacity=opacity
  })
}
