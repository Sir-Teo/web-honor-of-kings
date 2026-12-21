import {meleeArea} from './melee-area.js'
import {travel} from './nav.js'

const health=u=>u.bonus?.health||0
const bonus=u=>u.bonus?.attack||0
export const earthShield=u=>Math.round(300+300*(u.level-1)/14)+.08*health(u)
export const spinShield=u=>80+40*(u.ranks[2]-1)+.03*health(u)
export const hammerSlow=u=>.25+.05*(u.ranks[0]-1)
export const spinSpeed=u=>u.hurricane?.speed||0
// The hammer reaches the ground on frame 21 of the 30 fps Spell2 clip.
export const shockAndAwe={kind:'area',reach:4,width:3.5,inner:1.8,delay:21/30}
export const hurricaneHammer={kind:'self',reach:5,inner:3}
export const hammerBonus=1.5
const spinPulses=8
export const spinInterval=.4
export const spinDuration=spinPulses*spinInterval
export const spinAngle=age=>age*(2*Math.PI/spinInterval)
export const hammerReach=5
export const hammerDuration=spinning=>spinning?spinInterval:.3

// Storm and Stress slides along walls. Use the same short terrain steps
// for the guide and combat, including when a long tick crosses a corner.
function slide(p,dir,duration,elapsed){
  for(let left=elapsed;left>1e-10;left-=1/30)
    travel(p,dir,hammerReach*Math.min(left,1/30)/duration)
}

export function hammerLanding(u,dir){
  const end={x:u.x,y:u.y},duration=hammerDuration(u.hurricane)
  slide(end,dir,duration,duration)
  return end
}

export function hammerPoint(u,t,delta){
  const p={x:u.x,y:u.y},dash=u.hammerDash
  slide(p,dash.dir,dash.duration,Math.min(delta,dash.end-t))
  return p
}

export function clearQuake(g,u){
  if(!u.quake)return
  g.warnings=g.warnings.filter(w=>w!==u.quake.warning)
  u.quake=null
}

export function hammerDamage(u,i){
  const rank=u.ranks[i]-1,attack=bonus(u)
  return [250+50*rank+.5*attack,700+140*rank+2*attack,300+150*rank+attack][i]
}

export function castHammer(g,u,i,{start,v,range,shift,area,hit}){
  const t=g.time,power=hammerDamage(u,i)
  if(!i){
    const duration=hammerDuration(u.hurricane)
    u.hammerDash={dir:{x:v.x,y:v.y},end:t+duration,duration,life:u.life}
    u.hammer=t+4
    u.busy=t+duration
    return
  }
  if(i===1){
    const {reach,width,inner,delay}=shockAndAwe
    const center=shift(start,v,Math.min(reach,range))
    const warning=g.warn(u,center,width,delay)
    warning.inner=inner
    u.quake={center,start:t,end:t+delay,area,hit,power,warning}
    u.busy=t+.95
    return
  }
  u.hurricane={start:t,face:u.face,count:0,area,hit,power,speed:.1+.05*(u.ranks[2]-1)}
}

// Track the part of the combined shield that expires with Hurricane Hammer.
// Incoming damage consumes that shorter-lived layer first.
export function updateEarth(u,t){
  if(!u.hurricane&&u.spinBarrier){
    u.shield=Math.max(0,u.shield-u.spinBarrier)
    u.spinBarrier=0
  }
  if(!(u.earth>t)){
    u.shield=earthShield(u)+(u.spinBarrier||0)
    u.shieldUntil=u.earth=t+3
  }
}

export function advanceHammer(g,u,dt){
  const t=g.time,dash=u.hammerDash,quake=u.quake,spin=u.hurricane
  if(dash){
    const elapsed=Math.max(0,Math.min(t,dash.end)-(t-dt))
    slide(u,dash.dir,dash.duration,elapsed)
    if(t+1e-8>=dash.end){
      u.sweepLandedAt=dash.end
      u.hammerDash=null
    }
  }
  if(quake&&t+1e-8>=quake.end){
    const {center,power,area,hit}=quake
    clearQuake(g,u)
    const {width,inner}=shockAndAwe
    g.effect('hammer',center,center,'#ffdc8b',.48,width)
    for(const e of area(center,width)){
      const central=Math.hypot(center.x-e.x,center.y-e.y)<=inner
      hit(e,1,0,0,false,power*(central?hammerBonus:1))
    }
  }
  // Spell3 turns once every twelve frames at 30 fps.
  while(spin&&spin.count<spinPulses&&t+1e-8>=spin.start+(spin.count+1)*spinInterval){
    spin.count++
    if(spin.count<=4){
      const shield=spinShield(u)
      spin.speed+=.05
      u.spinBarrier=(u.spinBarrier||0)+shield
      u.shield+=shield
    }
    for(const e of spin.area(u,hurricaneHammer.reach)){
      const edge=Math.hypot(u.x-e.x,u.y-e.y)>hurricaneHammer.inner
      spin.hit(e,1,0,0,false,spin.power*(edge?hammerBonus:1))
    }
    if(spin.count===spinPulses){
      u.spinEnd=spin.start+spinDuration
      u.hurricane=null
    }
  }
}

export function hammerImpact(g,shot){
  const {u,v,hammer}=shot
  g.effect('hammer',v,v,'#ffdc8b',.32,2.5)
  const targets=meleeArea(g,u,'hammer',hammer.yaw)
  if(!targets.includes(v))targets.push(v)
  for(const e of targets){
    if(e.immune>g.time||e.invulnerable>g.time)continue
    if(!(e.indomitable>g.time)){
      e.hammerSlow=g.time+2
      e.hammerRate=hammer.slow
    }
    if(e!==v)g.hurt(u,e,hammer.damage,false,false,true,u.hero.skills[0][0])
  }
}
