import {daybreakClip} from './assets/daybreak-clip.js'
import {particleFrame} from './particle-frame.js'
import {rangeLayer} from './range-layer.js'

export function daybreakLayer(scene,strip){
  const {mesh,color,material,band}=daybreakClip
  const layer=rangeLayer(scene,'Daybreak radius',mesh,strip,color,material)
  // Align the brightest row of the 32-pixel attack strip with the limit.
  layer.scale=2/(1-band*1.5/32)
  layer.daybreak=true
  return layer
}

// Approximate the detached scrolling textures with a soft ground halo.
// Unobserved enemy casts never disclose their age through the fade.
export function drawDaybreak(ctx,x,y,s,aspect,left,steady){
  const {glow}=daybreakClip
  const frame=particleFrame(glow,steady?0:Math.max(0,glow.life-left))
  if(!frame)return
  ctx.save()
  ctx.translate(x,y)
  ctx.scale(frame.width*s,frame.width*s*aspect)
  ctx.globalCompositeOperation='lighter'
  ctx.globalAlpha=.42*frame.alpha
  const gradient=ctx.createRadialGradient(0,0,0,0,0,1)
  for(const [r,a] of [[0,.15],[.56,.5],[.72,1],[1,0]])
    gradient.addColorStop(r,'rgba('+frame.rgb.join(',')+','+a+')')
  ctx.fillStyle=gradient
  ctx.fillRect(-1,-1,2,2)
  ctx.restore()
}
