import {blastPreview} from './blast-aim.js'
import {tremorPreview} from './lian-po-release.js'
import {magmaPreview} from './magma-aim.js'
import {shape,burst,indicatorSlot} from './aim.js'
import {bake,rangeLayer,paintLayer} from './range-layer.js'
import {particleFrame} from './particle-frame.js'

// This is a personal activation cue. Its size carries no combat distance.
export const personalRadius=3.2
const personalSlots={114:0,129:0,166:0,167:0,169:0,174:1}
const personalSpells=['cleanse','sprint','frenzy']

export function skillRing(g,magma=magmaPreview(g),tremor=tremorPreview(g),blast=blastPreview(g)){
  const {input:i,player:u}=g,spec=i.shape
  if(blast?.spec.kind==='self')return {kind:'filled',radius:blast.spec.reach,origin:blast.wait?blast.origin:undefined}
  if(blast?.wait)return {kind:'range',radius:blast.spec.reach,origin:blast.origin}
  if(tremor?.ticks)return {kind:'range',radius:shape(u.hero,2).reach,origin:tremor.origin}
  if(magma)return {kind:'filled',radius:shape(u.hero,1).reach,origin:magma.origin}
  if(!u.hp||g.winner!=null||!i.preview||i.cancel||i.dashPath||!spec?.reach||spec===burst)return
  const id=u.hero.id,common=spec===shape(u.hero,3,u.common)
  const personal=common?personalSpells.includes(u.common):
    personalSlots[id]!=null&&spec===shape(u.hero,personalSlots[id])
  if(!personal&&spec.kind!=='self'&&spec.kind!=='area')return
  if(i.castError)return {kind:'error',radius:spec.reach}
  if(personal)return {kind:'filled',radius:personalRadius,age:g.time-i.previewAt}
  const targeted=common?u.common==='disrupt'||u.common==='smite':
    indicatorSlot(id)!=null&&spec===shape(u.hero,indicatorSlot(id))
  return {kind:targeted||spec.kind==='area'?'range':'filled',radius:spec.reach}
}

export function pulseFrame(pose,layer,reduced){
  if(reduced||!Number.isFinite(pose.age)||pose.age<=0)return
  const frame=particleFrame(layer,pose.age%layer.life)
  if(frame?.width>0)return frame
}

export async function skillIndicators(scene,tex,assets){
  const [[attack,blue],red,data]=await Promise.all([assets,tex('skill-range-red'),
    fetch('assets/skill-indicators.json').then(r=>r.json())])
  const {mesh,layers}=data
  const art={}
  for(const kind of ['range','filled','error','pulse']){
    const fill=kind==='filled'||kind==='pulse'
    const color=kind==='pulse'?[1,1,1]:layers[kind].color
    const error=kind==='error'
    art[kind]=rangeLayer(scene,'Skill indicator '+kind,fill?mesh:attack.full.mesh,error?red:blue,color,error?data.red:data.blue)
  }
  if(!scene)await bake(Object.values(art),192)
  let previous
  function draw(pose,point,reduced,ctx,screen,s,aspect){
    if(previous&&scene){
      previous.visible=false
      art.pulse.mesh.visible=false
      previous=null
    }
    if(!pose)return
    const {kind,radius}=pose,layer=layers[kind]
    const size=radius*layer.size/10
    const alpha=art[kind].mix.alpha
    const pulse=pulseFrame(pose,layers.pulse,reduced)
    if(scene){
      function place(m,diameter,opacity){
        m.visible=true
        m.rotation.x=-Math.PI/2
        m.position.set(point.x,.1,point.y)
        m.scale.setScalar(diameter)
        m.material.opacity=alpha*opacity
      }
      previous=art[kind].mesh
      place(previous,size,layer.alpha)
      if(pulse){
        const m=art.pulse.mesh
        m.material.color.setRGB(...pulse.rgb.map(v=>v/255))
        place(m,pulse.width*radius/10,pulse.alpha)
      }
    }else{
      ctx.save()
      ctx.translate(...screen(point,.1))
      ctx.scale(s,s*aspect)
      paintLayer(ctx,art[kind],size,layer.alpha)
      if(pulse){
        // Interpolate the two endpoint tints without re-rasterizing 176
        // triangles or reading the canvas back on every animation frame.
        const mix=pose.age%layers.pulse.life/layers.pulse.life
        const diameter=pulse.width*radius/10
        paintLayer(ctx,art.filled,diameter,pulse.alpha*(1-mix))
        paintLayer(ctx,art.pulse,diameter,pulse.alpha*mix)
      }
      ctx.restore()
    }
  }
  return draw
}
