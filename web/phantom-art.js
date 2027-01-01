import {phantomClip} from './assets/phantom-clip.js'
import {linearValue,particleFrame} from './particle-frame.js'
import {phantomDuration,phantomInterval} from './defensive-actives.js'

const turn=Math.PI*2
const {trail,glow,dissolve}=phantomClip
const alternate={...trail,...trail.alternate}

// Use the same particle ages on either side of a replay seek. The
// browser approximates the detached glow and streak masks with paths.
export function phantomFrame(age){
  const light=particleFrame(glow,age)
  if(!light)return
  const streak=particleFrame(trail,age)
  return {light,streak,other:streak&&particleFrame(alternate,age),fade:1-linearValue(dissolve,age)}
}

export function drawPhantomHit(ctx,x,y,scale,age){
  const frame=phantomFrame(age)
  if(!frame||!frame.light.width)return
  const {light,streak,other,fade}=frame
  ctx.save()
  ctx.translate(x,y)
  ctx.globalCompositeOperation='lighter'
  const r=light.width*scale*.5
  const gradient=ctx.createRadialGradient(0,0,0,0,0,r)
  gradient.addColorStop(0,'rgb('+light.rgb+')')
  gradient.addColorStop(.38,'rgba('+light.rgb+',.46)')
  gradient.addColorStop(1,'rgba('+light.rgb+',0)')
  ctx.globalAlpha=light.alpha
  ctx.fillStyle=gradient
  ctx.fillRect(-r,-r,r*2,r*2)
  if(streak&&other){
    ctx.globalCompositeOperation='source-over'
    for(let i=0;i<trail.count;i++){
      const mix=i/(trail.count-1),size=scale*(trail.size[0]+mix*(trail.size[1]-trail.size[0]))
      const width=size*streak.width,length=size*streak.height
      const rgb=streak.rgb.map((v,j)=>Math.round(v+(other.rgb[j]-v)*mix))
      ctx.save()
      ctx.rotate(-.46+i*turn/trail.count)
      ctx.translate(0,-scale*trail.radius)
      ctx.globalAlpha=(streak.alpha+(other.alpha-streak.alpha)*mix)*fade
      ctx.fillStyle='rgb('+rgb+')'
      ctx.beginPath()
      ctx.moveTo(-width*.52,length*.28)
      ctx.quadraticCurveTo(0,-length*.85,width*.55,-length*.12)
      ctx.quadraticCurveTo(width*.05,-length*.3,-width*.52,length*.28)
      ctx.fill()
      ctx.restore()
    }
  }
  ctx.restore()
}

// The arc tracks the field lifetime. Only show diamonds for an actual
// recipient, because moving into the ring starts a personal repeat clock.
export function drawPhantom(ctx,x,y,r,aspect,enemy,left,reduced,remaining){
  if(left<=0||r<=0)return
  const progress=Math.min(1,left/phantomDuration)
  const rim=enemy?'#ff6451':'#5adfff',hot=enemy?'#ffe4ac':'#e6ffff'
  ctx.save()
  ctx.translate(x,y)
  ctx.scale(1,aspect)
  const fill=ctx.createRadialGradient(0,0,r*.55,0,0,r)
  fill.addColorStop(0,rim+'00')
  fill.addColorStop(1,rim+(enemy?'49':'28'))
  ctx.fillStyle=fill
  ctx.beginPath()
  ctx.arc(0,0,r,0,turn)
  ctx.fill()
  ctx.strokeStyle=enemy?'#581c2cab':'#0d3c6cab'
  ctx.lineWidth=3.5
  ctx.stroke()
  ctx.lineWidth=1.6
  ctx.strokeStyle=rim
  ctx.stroke()
  if(!reduced){
    ctx.strokeStyle=hot
    ctx.lineWidth=2
    ctx.beginPath()
    ctx.arc(0,0,r*.94,-turn*.25,turn*(progress-.25))
    ctx.stroke()
  }
  const d=Math.min(5,Math.max(3,r*.055))
  const count=remaining==null?0:Math.ceil(phantomDuration/phantomInterval)
  for(let i=0;i<count;i++){
    ctx.save()
    ctx.rotate((i-(count-1)*.5)*d*3.2/r)
    ctx.translate(0,r)
    ctx.rotate(turn/8)
    ctx.fillStyle=i<remaining?hot:'#251d35'
    ctx.strokeStyle=enemy?'#9d281d':'#156194'
    ctx.lineWidth=1.4
    ctx.fillRect(-d,-d,d*2,d*2)
    ctx.strokeRect(-d,-d,d*2,d*2)
    ctx.restore()
  }
  ctx.restore()
}
