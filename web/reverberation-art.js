import {echoAction,echoArt} from './assets/reverberation.js'
import {linearValue,particleFrame} from './particle-frame.js'

const {rate,wave,profile,smoke,flash}=echoArt
const turn=2*Math.PI
const active=echoAction.active/1000

// The animated material moves its vertical UV offset across a mesh
// with nonuniformly spaced rows. Fit its outer edge to the hit circle.
export function echoFrame(age){
  const sample=Math.max(0,age*rate),index=Math.floor(sample)
  if(index>=wave.length)return
  const row=wave[index],next=wave[index+1]||row
  const [offset,r,g,b,alpha]=row.map((x,i)=>x+(next[i]-x)*(sample-index))
  return {radius:linearValue(profile,1-offset),alpha,rgb:[r,g,b].map(x=>Math.round(255*x))}
}

function band(ctx,inner,outer,rgb,alpha){
  const fill=ctx.createRadialGradient(0,0,inner,0,0,outer)
  const shade='rgba('+rgb+','
  fill.addColorStop(0,shade+'0)')
  fill.addColorStop(.68,shade+'.48)')
  fill.addColorStop(.9,shade+'1)')
  fill.addColorStop(1,shade+'0)')
  ctx.fillStyle=fill
  ctx.globalAlpha=alpha
  ctx.fillRect(-outer,-outer,outer*2,outer*2)
}

export function drawEcho(ctx,x,y,r,aspect,age,enemy,reduced,eco){
  if(age<0||r<=0)return
  ctx.save()
  ctx.translate(x,y)
  ctx.scale(1,aspect)
  if(age<active){
    // The moving glow is decorative. Hold a separate, stationary edge
    // until the last scan, even when motion is reduced.
    ctx.strokeStyle=enemy?'#ff9779':'#a3dafa'
    ctx.globalAlpha=enemy?.83:.48
    ctx.lineWidth=enemy?1.75:1
    ctx.beginPath()
    ctx.arc(0,0,r,0,turn)
    ctx.stroke()
  }
  if(!reduced){
    ctx.globalCompositeOperation='lighter'
    for(const delay of smoke.bursts){
      const cloud=particleFrame(smoke,age-delay)
      if(!cloud)continue
      const edge=r*cloud.width/smoke.width.at(-1)[1]
      const color=cloud.rgb.map((v,i)=>Math.round(v*smoke.tint[i]))
      band(ctx,edge*smoke.inner/smoke.outer,edge,color,cloud.alpha*smoke.tint[3])
    }
    const rim=echoFrame(age)
    if(rim){
      const edge=r*rim.radius
      band(ctx,edge*.56,edge,rim.rgb,rim.alpha)
      ctx.strokeStyle='rgb('+rim.rgb+')'
      ctx.globalAlpha=rim.alpha
      ctx.lineWidth=Math.max(1,r*.025)
      ctx.beginPath()
      ctx.arc(0,0,edge*.92,0,turn)
      ctx.stroke()
    }
    const light=!eco&&particleFrame(flash,age)
    if(light?.width){
      const size=r*light.width/(2*echoAction.radius/1000)
      const glow=ctx.createRadialGradient(0,0,0,0,0,size)
      glow.addColorStop(0,'rgb('+light.rgb+')')
      glow.addColorStop(1,'rgba('+light.rgb+',0)')
      ctx.globalAlpha=light.alpha*flash.tint[3]
      ctx.fillStyle=glow
      ctx.fillRect(-size,-size,size*2,size*2)
    }
  }
  ctx.restore()
}
