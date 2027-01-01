import {campOrb} from './assets/camp-swipes.js'
import {campActions} from './assets/camp-actions.js'
import {linearValue,particleFrame} from './particle-frame.js'

const {glow,trail}=campOrb
const delay=campActions.behavior.healing.delay/1000

// The orb can curve after a moving killer. Only paint consecutive
// visible samples, including when a replay seeks across a fog boundary.
export function drawCampHeal(ctx,orb,time,s,screen,sight,hidden,low,reduced){
  const age=time-orb.flyAt-delay
  const v=orb.v
  if(age<0||!v.hp||v.life!==orb.life||hidden.has(v)||!sight.sees(orb))return
  let head=orb
  if(time>orb.sampledAt){
    const dx=v.x-orb.x,dy=v.y-orb.y
    const f=Math.min(1,orb.speed*(time-orb.sampledAt)/(Math.hypot(dx,dy)||1))
    head={x:orb.x+dx*f,y:orb.y+dy*f}
    if(!sight.sees(head))return
  }
  const [x,y]=screen(head,orb.height)
  ctx.save()
  ctx.globalCompositeOperation='lighter'
  if(!low&&!reduced){
    ctx.lineWidth=s*trail.width
    let a=x,b=y
    for(let i=orb.trail.length-1;i>=0;i--){
      const p=orb.trail[i],t=(time-p.t)/trail.life
      if(t>1||!sight.sees(p))break
      const [c,d]=screen(p,orb.height)
      const color=[1,2,3].map(k=>Math.round(255*linearValue(trail.color,t,k)))
      ctx.globalAlpha=linearValue(trail.opacity,t)
      ctx.strokeStyle='rgb('+color.join(',')+')'
      ctx.beginPath()
      ctx.moveTo(a,b)
      ctx.lineTo(c,d)
      ctx.stroke()
      a=c;b=d
    }
  }
  const frame=particleFrame(glow,reduced?0:age%glow.life)
  const r=s*frame.width/2
  const light=ctx.createRadialGradient(x,y,0,x,y,r)
  light.addColorStop(0,'white')
  light.addColorStop(.32,'rgb('+frame.rgb.join(',')+')')
  light.addColorStop(1,'rgba('+frame.rgb.join(',')+',0)')
  ctx.globalAlpha=frame.alpha
  ctx.fillStyle=light
  ctx.fillRect(x-r,y-r,r*2,r*2)
  ctx.restore()
}
