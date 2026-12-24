import {counterClip as clip} from './assets/counter-clip.js'
import {counterDuration} from './countersiege.js'
import {linearValue,particleFrame} from './particle-frame.js'

const turn=Math.PI*2
const mix=([lo,hi],t)=>lo+(hi-lo)*t

// A faceted thorn approximates the spike mesh and tint mask. Keep the
// orientation deterministic when seeking a replay or stepping a drill.
function spike(ctx,angle,r,length,width,alpha){
  ctx.save()
  ctx.rotate(angle)
  ctx.translate(0,-r)
  ctx.globalAlpha=alpha
  ctx.fillStyle='#a61729'
  ctx.strokeStyle='#ff6843'
  ctx.lineWidth=1
  ctx.beginPath()
  ctx.moveTo(0,width*.6)
  ctx.lineTo(-width,0)
  ctx.lineTo(0,-length)
  ctx.lineTo(width,0)
  ctx.closePath()
  ctx.fill()
  ctx.stroke()
  ctx.fillStyle='#fff1bd'
  ctx.beginPath()
  ctx.moveTo(-width*.8,0)
  ctx.lineTo(0,-length)
  ctx.lineTo(0,-length*.23)
  ctx.fill()
  ctx.restore()
}

export function drawCounter(ctx,x,y,s,aspect,left,still){
  const {glow,rim,thorns}=clip
  const age=still?1:Math.max(0,1-left/counterDuration)*glow.life
  const light=particleFrame(glow,age,true),edge=particleFrame(rim,age-rim.delay)
  if(!light)return
  const r=light.width*s*.46
  ctx.save()
  ctx.translate(x,y)
  ctx.scale(1,aspect)
  const fill=ctx.createRadialGradient(0,0,r*.55,0,0,r)
  fill.addColorStop(0,'rgba('+light.rgb+',0)')
  fill.addColorStop(1,'rgba('+light.rgb+','+light.alpha+')')
  ctx.fillStyle=fill
  ctx.beginPath()
  ctx.arc(0,0,r,0,turn)
  ctx.fill()
  if(edge){
    ctx.lineWidth=edge.width*s*.46
    ctx.strokeStyle='rgba('+edge.rgb+','+edge.alpha*.45+')'
    ctx.stroke()
  }
  ctx.lineWidth=1.3
  ctx.strokeStyle='#ffab71'
  ctx.stroke()
  for(let i=0;i<thorns.count;i++)spike(ctx,turn*(i+.5)/thorns.count,r,s*thorns.size[0],s*.15,1)
  if(!still){
    const first=Math.max(0,Math.floor((age-thorns.life[1])*thorns.rate))
    for(let i=first;i<=Math.min(age,thorns.duration)*thorns.rate;i++){
      const f=(i*.618034)%1,t=(age-i/thorns.rate)/mix(thorns.life,f)
      if(t>=1)continue
      const a=linearValue(thorns.opacity,t)
      if(a)spike(ctx,f*turn,r+s*t*thorns.radius,s*mix(thorns.size,1-f)*(.6+t),s*.095,a)
    }
  }
  ctx.restore()
}

export function drawCounterHit(ctx,x,y,s,age,eco){
  if(age<0||age>=clip.pulse.life)return
  const {burst}=clip,count=eco?clip.ecoCount:clip.count
  ctx.save()
  ctx.translate(x,y)
  ctx.globalCompositeOperation='lighter'
  const light=particleFrame(eco?clip.ecoFlash:clip.flash,age)
  if(light&&light.width>0){
    const r=s*light.width*.28,fill=ctx.createRadialGradient(0,0,0,0,0,r)
    fill.addColorStop(0,'rgb('+light.rgb+')')
    fill.addColorStop(1,'rgba('+light.rgb+',0)')
    ctx.globalAlpha=light.alpha*.65
    ctx.fillStyle=fill
    ctx.fillRect(-r,-r,r*2,r*2)
  }
  const pulse=!eco&&particleFrame(clip.pulse,age)
  if(pulse&&pulse.width>0){
    ctx.globalAlpha=pulse.alpha*(1-linearValue(clip.dissolve,age))
    ctx.strokeStyle='rgb('+pulse.rgb+')'
    ctx.lineWidth=Math.max(1,s*.16)
    ctx.beginPath()
    ctx.arc(0,0,s*pulse.width*.5,0,turn)
    ctx.stroke()
  }
  ctx.globalCompositeOperation='source-over'
  for(let i=0;i<count;i++){
    const f=i*7%count/(count-1),t=age/mix(burst.life,f)
    if(t>=1)continue
    const size=s*mix(burst.size,f)
    spike(ctx,i*turn/count+.17,s*burst.radius+size*t*.46,size*.4*(1-t),s*.09,(1-t)*linearValue(burst.opacity,t))
  }
  ctx.restore()
}
