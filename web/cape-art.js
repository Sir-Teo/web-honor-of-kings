import {capeArt} from './assets/blazing-cape.js'
import {capeInterval} from './blazing-cape.js'

const {inside,outside,glow,frames,rate}=capeArt
const turn=2*Math.PI
const rgb=values=>values.slice(0,3).map(v=>Math.round(v*255)).join(',')
const glowColor=rgb(glow)
const extent=inside.outer*inside.size

// Both mobile tiers share the four animated material tracks. Sample
// from the pulse time so seeking a replay needs no saved particle state.
export function capeFrame(age){
  if(!(age>=0&&age<capeInterval))return
  const step=age*rate,i=Math.floor(step)
  const row=frames[i],next=frames[i+1]||row
  return row.map((v,j)=>v+(next[j]-v)*(step-i))
}

function fireBand(ctx,r,layer,phase,sample,eco){
  const rim=layer===outside
  const tint=rgb(layer.tint),alpha=layer.tint[3]
  const radius=r*(rim?1:outside.size*outside.outer/extent)
  const drift=sample?sample[rim?10:8]:0
  const strength=sample?sample[rim?11:9]:0
  const angle=phase*layer.scroll*turn
  const count=eco?6:10
  const inner=radius*Math.max(layer.inner/layer.outer,.68)
  const gradient=ctx.createRadialGradient(0,0,inner,0,0,radius)
  gradient.addColorStop(0,'rgba('+tint+',0)')
  gradient.addColorStop(.68,'rgba('+tint+',.68)')
  gradient.addColorStop(1,'rgba('+tint+',0)')
  ctx.save()
  ctx.rotate(angle)
  ctx.fillStyle=gradient
  ctx.globalAlpha=alpha*(.36+.26*strength)
  ctx.fillRect(-radius,-radius,2*radius,2*radius)
  // Approximate the two scrolling texture masks with tapered flames.
  ctx.fillStyle=rim?'#ff6a28':'#ffbf46'
  for(let i=0;i<count;i++){
    const seed=turn*i/count
    const flicker=.5+.5*Math.sin(3*seed+drift*turn+phase*turn)
    const height=(.06+.12*flicker)*radius
    ctx.globalAlpha=alpha*(.16+.38*flicker+.15*strength)
    ctx.rotate(turn/count)
    ctx.beginPath()
    ctx.moveTo(radius*.73,0)
    ctx.quadraticCurveTo(radius*.89,-radius*.09,radius*.8+height,radius*.22)
    ctx.quadraticCurveTo(radius*.84,radius*.09,radius*.73,0)
    ctx.fill()
  }
  ctx.restore()
}

export function drawCape(ctx,x,y,r,aspect,u,t,enemy,reduced,eco){
  if(!(r>0))return
  const phase=Math.max(0,Math.min(1,1-(u.capeAt-t)/capeInterval))
  const sample=!reduced&&u.capePulse!=null&&capeFrame(t-u.capePulse)
  ctx.save()
  ctx.translate(x,y)
  ctx.scale(1,aspect)
  ctx.beginPath()
  ctx.arc(0,0,r,0,turn)
  ctx.strokeStyle=enemy?'#ff7549':'#ffc368'
  ctx.lineWidth=1.25
  ctx.globalAlpha=enemy?.62:.42
  ctx.stroke()
  // The arc shows the remaining time. Its radius never follows the
  // animated material, so the damage boundary stays readable.
  ctx.beginPath()
  ctx.arc(0,0,r,0,turn*(1-phase))
  ctx.lineWidth=1.7
  ctx.strokeStyle='#ffe5a4'
  ctx.globalAlpha=.72
  ctx.stroke()
  if(!reduced){
    ctx.globalCompositeOperation='lighter'
    if(!eco){
      const fill=ctx.createRadialGradient(0,0,0,0,0,r)
      fill.addColorStop(0,'rgba('+glowColor+',0)')
      fill.addColorStop(.66,'rgb('+glowColor+')')
      fill.addColorStop(1,'rgba('+glowColor+',0)')
      ctx.globalAlpha=glow[3]
      ctx.fillStyle=fill
      ctx.fillRect(-r,-r,2*r,2*r)
    }
    fireBand(ctx,r,inside,phase,sample,eco)
    fireBand(ctx,r,outside,phase,sample,eco)
    if(sample){
      for(const i of [0,4]){
        if(!sample[i+3])continue
        const edge=r*(.63-.35*sample[i?10:8])
        ctx.globalAlpha=sample[i+3]*.76
        ctx.strokeStyle='rgb('+rgb(sample.slice(i,i+3))+')'
        ctx.lineWidth=r*(i?.11:.035)
        ctx.beginPath()
        ctx.arc(0,0,edge,0,turn)
        ctx.stroke()
      }
    }
  }
  ctx.restore()
}
