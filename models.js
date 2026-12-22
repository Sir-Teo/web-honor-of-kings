import {actorFrames} from './assets/actor-frames.js'
import * as T from './lib/three.module.min.js'

import {loadDefeat,defeatMaterial} from './golem-death.js'
import {loadStormMaps,stormMaterial} from './storm-effects.js'
import {armorPhase,armorMask} from './armor-material.js'
import {outline} from './assets/hero-outline.js'
import {unitLight,unitReflection} from './assets/unit-light.js'
import {heroMatcap} from './hero-reflection.js'

const cache = new Map()
// The projectile uses the same patch of the atlas as the adult's quills.
export function boarSurface(){
  const url='./assets/boar-body.png'
  return cached(url,()=>new T.TextureLoader().loadAsync(url))
}

// Share successful and pending loads across previews and matches. A network
// failure must leave the key available for the next attempt.
function cached(key,load){
  if(!cache.has(key))cache.set(key,load().catch(error=>{
    cache.delete(key)
    throw error
  }))
  return cache.get(key)
}
async function reflectionMaps(file){
  const [map,cap]=await Promise.all([
    cached(file,()=>new T.TextureLoader().loadAsync('./assets/'+file)),
    cached('hero-matcap',heroMatcap)
  ])
  map.wrapS=map.wrapT=T.RepeatWrapping
  map.generateMipmaps=false
  map.minFilter=map.magFilter=T.LinearFilter
  return {map,cap}
}

async function heroLight(form){
  const [values,maps]=await Promise.all([
    cached('hero-light',()=>fetch('./assets/hero-light.json').then(r=>r.json())),
    reflectionMaps(form+'-light.png')
  ])
  return {...values[form],...maps}
}

function attachLight(body,light,wings=false){
  if(!light)return
  const glow=new T.Color().fromArray(light.glow).convertSRGBToLinear().multiplyScalar(light.intensity)
  let first=true
  body.traverse(part=>{
    if(!part.isSkinnedMesh||wings!==(part===body.openWing||part===body.foldedWing))return
    part.material.heroLight={...light,glow}
    // Several skins share one map, just like their diffuse.
    if(first)part.material.addEventListener('dispose',()=>{
      light.map.dispose()
      light.cap.dispose()
    })
    first=false
  })
}

export async function loadBody(id,detail=false,lit=detail) {
  if(id===193&&lit){
    const [make,mask]=await Promise.all([
      bodyFactory(id),cached('193-mask',()=>new T.TextureLoader().loadAsync('./assets/193-mask.png')).catch(()=>null)
    ])
    const body=make()
    if(mask)armorMask(body.suit,mask)
    return body
  }
  if(id===110&&lit){
    const [make,armor,wings]=await Promise.all([
      bodyFactory(id),heroLight('110').catch(()=>null),heroLight('110-wings').catch(()=>null)
    ])
    const body=make()
    attachLight(body,armor)
    attachLight(body,wings,true)
    return body
  }
  if(id===537){
    const [base,transformed,normal,legacy]=await Promise.all([
      loadBody('537',detail),loadBody('legacy'),
      lit&&heroLight('537').catch(()=>null),lit&&heroLight('legacy').catch(()=>null)
    ])
    attachLight(base,normal)
    attachLight(transformed,legacy)
    const group=new T.Group()
    group.add(base,transformed)
    group.base=base;group.transformed=transformed
    if(!legacy)transformed.traverse(part=>{if(part.isMesh)part.material.color.multiplyScalar(1.8)})
    transformed.visible=false
    return group
  }
  return (await bodyFactory(id,detail,lit))()
}

// Pooled soldiers and individually loaded monsters share the same
// materials. Only the linked body gets skin lighting, never an effect.
let unitCap
function unitSurface(material){
  const profile=material.unitLight
  const surface={offset:profile.offset,gloss:1,metalness:1,glow:new T.Color(0)}
  if(material.reflectionMaps)return {...surface,...material.reflectionMaps}
  if(!unitCap){
    // The mask is white so roughness is always 1. Only the APK's
    // two-by-two mip is sampled, even on the close-up camera.
    unitCap=new T.DataTexture(Uint8Array.from(unitReflection),2,2)
    unitCap.wrapS=unitCap.wrapT=T.RepeatWrapping
    unitCap.minFilter=unitCap.magFilter=T.LinearFilter
    unitCap.needsUpdate=true
  }
  material.defines={...material.defines,FIXED_REFLECTION:1}
  return {...surface,cap:unitCap}
}

export function lightUnit(body,quality,webgl){
  if(quality==='eco')return
  for(const part of body.children){
    const profile=part.material?.unitLight
    if(!profile)continue
    if(profile.reflective)part.material.heroLight=unitSurface(part.material)
    else part.mobileSkin=true
    part.canvasOutline=!webgl
  }
}

// Large hero previews use the more detailed rigs on Standard too. Keep
// the texture and animation identifiers independent of the selected mesh.
export async function loadActor(id,quality,webgl,preview=false){
  if(id===167&&quality==='eco')return (await modelFactory(id,'167-low'))()
  const detail=preview?quality!=='eco':webgl&&quality==='high'
  const body=await loadBody(id,detail,quality!=='eco')
  if(typeof id==='string')lightUnit(body,quality,webgl)
  if(quality!=='eco'&&outline.heroes.includes(id)){
    for(const part of body.children)if(part.isSkinnedMesh&&part!==body.suit){
      part.mobileSkin=true
      part.canvasOutline=!webgl
    }
  }
  if(webgl){
    body.renderHero=id
    body.preview=preview
  }
  return body
}

export function bodyFactory(id,detail=false,lit=true) {
  const model=detail&&[538,'537','azure','crimson','lizard','sprite','falcon'].includes(id)?id+'-detail':id
  return modelFactory(id,model,lit)
}

async function modelFactory(id,model,lit){
  const [{nodes,parts},map,suit,wings]=await cached(model,()=>Promise.all([
    fetch('./assets/'+(id==='tempest'?'vanguard':model)+'.json').then(r=>{
      if(!r.ok)throw Error('Missing model '+model)
      return r.json()
    }).then(async data=>{
      // Keep phase parts on the original skeleton and load their material
      // before play so an offline match can still switch at ten minutes.
      const loader=new T.TextureLoader()
      await Promise.all(data.parts.map(async part=>{
        if(part.stormEffect){
          part.stormMaps=await loadStormMaps(loader,part.stormEffect).catch(()=>null)
          return
        }
        const diffuse=part.diffuse||unitLight[part.name]?.diffuse
        if(!diffuse)return
        part.texture=await cached(diffuse,()=>loader.loadAsync('./assets/'+diffuse))
        part.texture.colorSpace=T.SRGBColorSpace
      }))
      if(id==='azure'||id==='crimson'){
        const layer=await loadDefeat(id,loader).catch(()=>null)
        if(layer)data.parts.push(layer)
      }
      return data
    }),
    id==='boar'?boarSurface():new T.TextureLoader().loadAsync('./assets/'+(model==='falcon-detail'?model:id)+'-body.png'),
    id===193?new T.TextureLoader().loadAsync('./assets/193-suit.png'):null,
    id===110?new T.TextureLoader().loadAsync('./assets/110-wings.png'):null
  ]))
  map.colorSpace=T.SRGBColorSpace
  if(wings)wings.colorSpace=T.SRGBColorSpace
  if(suit)suit.colorSpace=T.SRGBColorSpace
  const hero=typeof id==='number'||id==='537'||id==='legacy'
  // The two Vanguard variants share UVs and the same reflection mask.
  const mask=lit&&parts.map(p=>unitLight[p.name]?.mask).find(Boolean)
  const maps=mask?await reflectionMaps(mask).catch(()=>null):null
  const make=()=>instantiate(nodes,parts,map,suit,wings,hero,maps)
  if(id!==167&&id!==153)return make
  return ()=>{
    const body=make()
    // The double needs its own skeleton, with the same mesh as its owner.
    body.makeDouble=make
    return body
  }
}

export function instantiate(nodes,parts,map,suit,wings,hero=false,maps=null){
  const group = new T.Group()
  if(hero)group.bindNodes=nodes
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
    if(part.stormEffect&&!part.stormMaps)continue
    const g = new T.BufferGeometry()
    g.setAttribute('position',new T.Float32BufferAttribute(part.position,3))
    if(part.normal){
      const normals=Int8Array.from(atob(part.normal),c=>c.charCodeAt(0))
      g.setAttribute('normal',new T.BufferAttribute(normals,3,true))
    }
    g.setAttribute('uv',new T.Float32BufferAttribute(part.uv,2))
    g.setAttribute('skinWeight',new T.Float32BufferAttribute(part.weights,4))
    g.setAttribute('skinIndex',new T.Uint16BufferAttribute(part.joints,4))
    g.setIndex(part.index)
    const armored=suit&&part.name.includes('_Suit_')
    const wing=wings&&part.name.includes("_Wing")
    const material=part.defeat?defeatMaterial(part):part.stormEffect?stormMaterial(group,g,part):
      new T.MeshBasicMaterial({map:part.texture||(wing?wings:armored?suit:map),side:T.DoubleSide})
    if(unitLight[part.name])material.unitLight=unitLight[part.name]
    if(material.unitLight?.mask)material.reflectionMaps=maps
    const mesh=new T.SkinnedMesh(g,material)
    if(wings&&part.name.includes('_Body02_')){
      // Garuda's loose fabric has its own UV island and a feathered edge.
      mesh.fabric=true
      material.transparent=true
      material.depthWrite=false
      material.alphaTest=.05
    }
    if(part.defeat){
      mesh.name=part.name
      mesh.visible=false
      mesh.renderOrder=1
      mesh.defeatLayer=true
      group.defeatEffect={mesh,clip:part.defeat,body:group.children.find(c=>c.isSkinnedMesh)}
    }
    if(part.stormEffect){
      mesh.name=part.name
      mesh.stormEffect=true
    }
    if(part.dark){
      mesh.name=part.name
      mesh.visible=false
      group.darkParts??=[]
      group.darkParts.push(mesh)
    }
    if(wing){group[part.name.includes("Wing01")?"openWing":"foldedWing"]=mesh;mesh.visible=mesh===group.foldedWing}
    if(suit){group[armored?"suit":"normal"]=mesh;mesh.visible=!armored}
    mesh.bind(new T.Skeleton(part.bones.map(k=>bones[k]),part.bind.map(v=>new T.Matrix4().set(...v))),new T.Matrix4())
    mesh.frustumCulled=false
    group.add(mesh)
  }
  group.bones=bones
  if(group.suit)group.dashRoot=Object.values(bones).find(b=>b.name==='Bip001')
  group.scale.x=-1
  return group
}

export function setArmor(model,on,age){
  // LaFeiEri_Suit_Low adds plates, a helmet and blade extensions.
  // The arms, thighs and sword underneath are on LaFeiEri_Low.
  model.suit.visible=on
  if(on)armorPhase(model.suit,age)
}

// Optional clips may key extra wing and accessory transforms. Capture them
// on entry, so even a mid-frame interruption hands the base rig back intact.
export function registerVariation(model,base,clip){
  const extra=clip.tracks.filter(([key,prop])=>!base.tracks.some(([k,p])=>k===key&&p===prop))
  if(!extra.length)return
  model.variations??=new Map()
  model.variations.set(clip,extra.map(([key,prop])=>model.bones[key][prop]))
}

// The APK omits constant channels from some clips. A Wuyan spin animates
// the parent of Bip001, for example, but Stun never writes that rotation.
// Cache the difference by clip pair. Only the rig holds mutable bone values.
const omissions=new WeakMap()
function restoreOmitted(model,from,to){
  if(!from||from===to)return
  let pairs=omissions.get(to)
  if(!pairs){
    pairs={keys:new Set(to.tracks.map(t=>t.join())),missing:new WeakMap()}
    omissions.set(to,pairs)
  }
  let missing=pairs.missing.get(from)
  if(!missing){
    missing=from.tracks.filter(t=>!pairs.keys.has(t.join()))
    pairs.missing.set(from,missing)
  }
  for(const [key,prop] of missing)
    model.bones[key][prop].fromArray(model.bindNodes[key][prop==='quaternion'?'rotation':prop])
}

// Resolve APK path IDs once per skeleton and track list. Different actors
// can play the same clip simultaneously without sharing mutable transforms.
const rigs=new WeakMap()
function bindTracks(bones,tracks){
  let clips=rigs.get(bones)
  if(!clips)rigs.set(bones,clips=new WeakMap())
  let binding=clips.get(tracks)
  if(!binding){
    binding={rotations:[],vectors:[]}
    let offset=0
    for(const [key,prop] of tracks){
      const rotation=prop==='quaternion'
      const list=rotation?binding.rotations:binding.vectors
      list.push({target:bones[key][prop],offset})
      offset+=rotation?4:3
    }
    clips.set(tracks,binding)
  }
  return binding
}

export function animate(model,clip,elapsed,alternate=false,once=false,weight=1,overlay=false) {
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
  if(model.bindNodes){
    if(overlay)model.overlayClip=clip
    else{
      restoreOmitted(model,model.baseClip,clip)
      restoreOmitted(model,model.overlayClip,clip)
      model.baseClip=clip
      model.overlayClip=null
    }
  }
  const {rows,rate,tracks}=clip
  // A newly loaded pose can have a start time ahead of the render clock.
  const frame=Math.max(0,elapsed*rate)
  const f=once||rows.length===1?Math.min(frame,rows.length-1):frame%(rows.length-1)
  const row=rows[Math.floor(f)]
  const next=rows[Math.floor(f)+1]||row
  const t=f%1
  const {rotations,vectors}=bindTracks(model.bones,tracks)
  for(const {target,offset} of rotations){
    const rotation=weight===1?target:blendQ
    rotation.fromArray(row,offset).normalize().slerp(q.fromArray(next,offset).normalize(),t)
    if(weight!==1)target.slerp(rotation,weight)
  }
  for(const {target,offset} of vectors){
    const vector=weight===1?target:blendV
    vector.fromArray(row,offset).lerp(v.fromArray(next,offset),t)
    if(weight!==1)target.lerp(vector,weight)
  }
}
const q=new T.Quaternion(),v=new T.Vector3(),blendQ=new T.Quaternion(),blendV=new T.Vector3()

// Ying’s partial tracks leave some hair and cloth bones unkeyed. Sample
// Idle underneath them and blend the two long flourishes at both ends.
export function layeredPose(model,base,clip,pose){
  animate(model,base,pose.baseTime??0)
  animate(model,clip,pose.elapsed,false,true,pose.weight,true)
}

// Garuda's moving first skill keys only two of the twenty open-wing bones.
// His second skill keys none. Keep the missing tracks on the barrage clock.
export function wingCast(model,loop,age,clip,elapsed){
  animate(model,loop,age,true)
  animate(model,clip,elapsed,true,true,1,true)
}

// Overlay the original hit pose only after sampling the normal animation.
// Keep the weapon windup intact and ease back into the ongoing stride or swing.
export function hitReaction(model,u,t,reduced){
  const {Hit,Idle,Stun}=model.clips
  const age=t-u.recoilAt
  if(!Hit||reduced||!(age>=0&&age<.34)||!u.hp||u.stun>t||u.windup||u.monsterStrike)return
  const base=model.last
  const strength=base==='Idle'?.9:base.startsWith('Run')?.55:base.startsWith('Atk')?.32:0
  if(!strength)return
  if(!model.hitReady){
    // Cannon carriage and accessory channels can be absent from Idle or Stun.
    const reset=new Set(Stun.tracks.map(track=>track.join()))
    registerVariation(model,{tracks:Idle.tracks.filter(track=>reset.has(track.join()))},Hit)
    model.hitReady=true
  }
  const phase=age/.34
  const weight=strength*u.recoilPower*Math.min(1,phase*7,(1-phase)*2)
  animate(model,Hit,phase*(Hit.rows.length-1)/Hit.rate,false,true,weight)
}

// Unity stores one additional dense sample beyond the stop time. Keep
// the raw export for audits, but give every consumer the playable range,
// including the actual final pose. Other effect clips keep their own clock.
export function playableClip(id,action,clip){
  const last=actorFrames[id]?.[action.toLowerCase()]
  if(last==null)return clip
  if(clip.rows.length!==last+2)throw Error('Unexpected sample count for '+id+' '+action)
  return {...clip,rows:clip.rows.slice(0,last+1)}
}

export function motion(id,action) {
  // 12.1.1.10 binds three distinct empowered staff actions to byte-identical
  // exported tracks. Keep the action IDs, share one request and decoded clip.
  if(id===167&&(action==='Atk4_3'||action==='Atk4_4'))action='Atk4_2'
  const url='./assets/'+id+'-'+action.toLowerCase()+'.json'
  return cached(url,()=>fetch(url).then(r=>{
    if (!r.ok) throw Error('Missing animation '+url)
    return r.json()
  }).then(clip=>playableClip(id,action,clip)))
}

export function fadeBody(model,opacity){
  if(model.fadeOpacity===opacity)return
  model.fadeOpacity=opacity
  // A preview can also contain a second rig and additive skill meshes.
  // Fade only the skins belonging to this actor.
  model.children.forEach(part=>{
    if(!part.isSkinnedMesh||part.stormEffect||part.defeatLayer)return
    if(part.outline)part.outline.visible=opacity===1
    const m=part.material
    if(!part.fabric&&m.transparent!==(opacity<1)){
      m.transparent=opacity<1
      m.depthWrite=!m.transparent
      m.needsUpdate=true
    }
    m.opacity=opacity
  })
}
