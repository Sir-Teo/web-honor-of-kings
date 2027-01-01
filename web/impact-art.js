import {impactClip} from './assets/impact-clip.js'
import {impactDelay} from './defensive-actives.js'
import {linearValue} from './particle-frame.js'

const turn=2*Math.PI
function sample(track,frame){
  const i=Math.floor(frame)
  return track[i]+((track[i+1]??track[i])-track[i])*(frame-i)
}

// The two teams share a controller but have separate materials and
// slightly different snow onset. Keep the last frame stable on seeking.
export function impactFrame(enemy,age,reduced=false){
  const {fill,rim,floor}=enemy?impactClip.enemy:impactClip.ally
  const frame=Math.max(0,Math.min(impactClip.angle.length-1,age*impactClip.rate))
  const f=Math.max(0,Math.min(1,(age-floor.delay)/floor.life))
  return {angle:reduced?0:sample(impactClip.angle,frame)*turn/360,
    fill:sample(fill.alpha,frame),rim:sample(rim.alpha,frame),snow:linearValue(floor.opacity,f),
    ice:[1,2,3].map(c=>Math.round(255*linearValue(floor.color,f,c)))}
}

// Both renderers project this layer onto the ground. The six facets
// rotate inside the exact hit boundary. The frost stays at the detonation.
export function drawImpact(ctx,frost,x,y,r,aspect,enemy,elapsed,burst,reduced,inner){
  const {fill,rim}=enemy?impactClip.enemy:impactClip.ally
  const a=impactFrame(enemy,elapsed+(burst?impactDelay:0),reduced)
  const edge=burst?'#b8f2ff':enemy?'#ff6149':'#62d6ff',light=enemy?'#ffdfb3':'#ecffff'
  const alpha=burst?Math.max(0,1-elapsed*4):1
  ctx.save()
  ctx.translate(x,y)
  ctx.scale(1,aspect)
  ctx.beginPath()
  ctx.arc(0,0,r,0,turn)
  ctx.fillStyle='rgb('+fill.tint+')'
  ctx.globalAlpha=burst?0:a.fill*(enemy?1.7:.52)
  ctx.fill()
  if(a.snow>0){
    ctx.save()
    ctx.clip()
    ctx.globalAlpha=a.snow*(reduced?.34:.56)
    ctx.drawImage(frost,-r,-r,r*2,r*2)
    ctx.fillStyle='rgb('+a.ice+')'
    ctx.globalAlpha=a.snow*.18
    ctx.fill()
    ctx.restore()
  }
  ctx.globalAlpha=alpha
  ctx.strokeStyle=burst?'#337eae':'rgb('+rim.tint+')'
  ctx.lineWidth=3.5
  ctx.stroke()
  ctx.strokeStyle=edge
  ctx.lineWidth=1.6
  ctx.stroke()
  if(!reduced&&a.rim>0){
    ctx.globalAlpha=a.rim*4
    ctx.lineWidth=r*.095
    ctx.beginPath()
    ctx.arc(0,0,r*.94,0,turn)
    ctx.stroke()
  }
  if(burst&&alpha>0){
    // Both item tiers release a second, smaller burst at the same instant.
    ctx.globalAlpha=alpha*.8
    ctx.lineWidth=Math.max(1,inner*.055)
    ctx.strokeStyle=light
    ctx.beginPath()
    ctx.arc(0,0,inner,0,turn)
    ctx.stroke()
  }
  if(!burst){
    ctx.rotate(a.angle)
    ctx.globalAlpha=.95
    ctx.lineWidth=Math.max(1,r*.012)
    ctx.fillStyle=light
    for(let i=0;i<6;i++){
      ctx.rotate(turn/6)
      ctx.beginPath()
      ctx.arc(0,0,r*.912,.064,turn/6-.064)
      ctx.stroke()
      ctx.beginPath()
      ctx.moveTo(r*.78,0)
      ctx.lineTo(r*.92,-r*.04)
      ctx.lineTo(r*.987,0)
      ctx.lineTo(r*.92,r*.04)
      ctx.closePath()
      ctx.fill()
      ctx.stroke()
    }
  }
  ctx.restore()
}
