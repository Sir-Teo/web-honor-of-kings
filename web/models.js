import * as T from './lib/three.module.min.js'

const cache = new Map()
export async function loadBody(id) {
  if(id===537){
    const [base,transformed]=await Promise.all([loadBody('537'),loadBody('legacy')])
    const group=new T.Group()
    group.add(base,transformed)
    group.base=base;group.transformed=transformed
    transformed.traverse(part=>{if(part.isMesh)part.material.color.multiplyScalar(1.8)})
    transformed.visible=false
    return group
  }
  return (await bodyFactory(id))()
}

export async function bodyFactory(id) {
  if (!cache.has(id)) cache.set(id, Promise.all([
    fetch('./assets/'+(id==='tempest'?'vanguard':id)+'.json').then(r=>r.json()),
    new T.TextureLoader().loadAsync('./assets/'+id+'-body.png'),
    id===193?new T.TextureLoader().loadAsync('./assets/193-suit.png'):null,
    id===110?new T.TextureLoader().loadAsync('./assets/110-wings.png'):null
  ]))
  const [{nodes,parts},map,suit,wings]=await cache.get(id)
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

export function animate(model,clip,elapsed,alternate=false,once=false) {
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
      target.fromArray(row,i).normalize().slerp(q.fromArray(next,i).normalize(),t)
      i+=4
    } else {
      target.fromArray(row,i).lerp(v.fromArray(next,i),t)
      i+=3
    }
  }
}
const q=new T.Quaternion(),v=new T.Vector3()

export function motion(id,action) {
  const url='./assets/'+id+'-'+action.toLowerCase()+'.json'
  if (!cache.has(url)) cache.set(url,fetch(url).then(r=>{
    if (!r.ok) throw Error('Missing animation '+url)
    return r.json()
  }))
  return cache.get(url)
}
