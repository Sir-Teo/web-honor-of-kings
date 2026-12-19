import {glowSheet} from './glow-sheet.js'
import {status} from './health.js'

export function controlSymbol(u,t){
  if(!u.hp||u.moonUntil>t||!(u.stun>t||u.silence>t))return
  const key=status(u,t)?.[0]
  if(key==='silence')return key
  if(key==='stun'&&!(u.charmEnd>t&&u.captivated>t))return key
}

export async function controlParticles(){
  const [sheet,fx]=await Promise.all([
    glowSheet('control-particles'),
    fetch('./assets/control-particles.json').then(r=>r.json())
  ])
  const paint=sheet.getContext('2d')
  paint.globalCompositeOperation='source-atop'
  paint.fillStyle='rgb('+fx.tint.join(',')+')'
  paint.fillRect(...fx.stun)
  const starts=new WeakMap()
  return (ctx,u,t,x,barY,scale,reduced)=>{
    const key=controlSymbol(u,t)
    if(!key){starts.delete(u);return}
    const last=starts.get(u)
    if(last?.key!==key||last.life!==u.life)starts.set(u,{key,life:u.life,at:t})
    const age=t-starts.get(u).at
    const size=Math.min(34,Math.max(17,fx.size*scale*1.65))*(u.hero?1:.72)
    ctx.save()
    ctx.translate(x,barY+size*.67+3)
    if(!reduced&&key==='stun')ctx.rotate(age*fx.speed)
    ctx.drawImage(sheet,...fx[key],-size/2,-size/2,size,size)
    ctx.restore()
  }
}
