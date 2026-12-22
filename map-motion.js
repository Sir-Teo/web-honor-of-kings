import {mapMotion} from './assets/map-motion.js'
import {particleFrame} from './particle-frame.js'

// The browser keeps a witnessed defeat readable for three seconds. Play
// the native entrance once, hold, then fit the exit into the last half second.
export function defeatFrame(age,reduced){
  if(!(age>=0&&age<3))return
  if(reduced)return [1,1,1]
  const frame=age<2.5?Math.min(40,Math.floor(age*mapMotion.rate+1e-8)):
    40+Math.floor((age-2.5)*40+1e-8)
  return mapMotion.fallen[frame]
}

// Keep the pulse times relative to the command, including calls that stay
// active through an objective spawn. Only the steady part may be extended.
export function signalFrame(call,t,reduced){
  const age=t-call.at,left=call.until-t
  if(!(age>=0&&left>0))return
  const clip=mapMotion.calls[call.type],waves=[]
  if(reduced||!clip)return {alpha:reduced?1:Math.min(1,left*2),waves}
  const end=clip.alpha.length-2,mid=Math.floor(end/2)
  const i=Math.max(Math.min(mid,Math.floor(age*mapMotion.rate+1e-8)),end-Math.ceil(left*mapMotion.rate-1e-8))
  const alpha=Math.min(1,clip.alpha[i])
  for(const start of clip.bursts){
    const p=particleFrame(clip.wave,age-start)
    if(!p)continue
    const rgb=p.rgb.map((v,c)=>Math.min(255,Math.round(v*2*clip.tint[c])))
    waves.push({size:p.width/clip.width,opacity:p.alpha*Math.min(1,2*clip.tint[3]),rgb})
  }
  return {alpha,waves}
}

export function mapPulses(pending){
  const masks=new Map()
  for(const {image} of Object.values(mapMotion.calls)){
    if(masks.has(image))continue
    const source=new Image()
    source.src='assets/'+image
    pending?.push(source.decode())
    masks.set(image,{source})
  }
  function shade(entry,rgb){
    const {source}=entry
    if(rgb.every(c=>c===255))return source
    if(!entry.ctx){
      const canvas=document.createElement('canvas')
      canvas.width=source.naturalWidth
      canvas.height=source.naturalHeight
      entry.ctx=canvas.getContext('2d')
    }
    const ctx=entry.ctx,color='rgb('+rgb.join(',')+')'
    if(entry.color!==color){
      entry.color=color
      ctx.globalCompositeOperation='copy'
      ctx.fillStyle=color
      ctx.fillRect(0,0,ctx.canvas.width,ctx.canvas.height)
      ctx.globalCompositeOperation='multiply'
      ctx.drawImage(source,0,0)
      ctx.globalCompositeOperation='destination-in'
      ctx.drawImage(source,0,0)
    }
    return ctx.canvas
  }
  return (ctx,type,waves,x,y,diameter)=>{
    if(!waves.length)return
    const entry=masks.get(mapMotion.calls[type].image)
    if(!entry.source.naturalWidth)return
    ctx.save()
    for(const {size,opacity,rgb} of waves){
      const d=size*diameter
      ctx.globalAlpha=opacity
      ctx.drawImage(shade(entry,rgb),x-d/2,y-d/2,d,d)
    }
    ctx.restore()
  }
}
