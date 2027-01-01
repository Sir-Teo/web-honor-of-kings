import {advanceTime} from './match-clock.js'
import {controlDuration} from './boots.js'
import {meleeArea} from './melee-area.js'
import {wuyanActions} from './assets/wuyan-actions.js'
import {travel} from './nav.js'
import {effectDamage,effectRate,healthValue} from './effect-values.js'

const {dash,spinDash,slam,spin,passive}=wuyanActions
const attacks=[dash,slam,spin]
export const stoneDuration=passive.petrify/1000,stoneLockout=passive.lockout/1000
export const earthInterval=passive.interval/1000
// The level component doubles the base at level 15. Bonus health is
// added separately so that only the level gain rounds to whole points.
export const earthShield=u=>healthValue(passive.shield,0,u)+Math.round(passive.shield.base*(u.level-1)/14)
export const earthLeft=u=>Math.max(0,Math.ceil(u.shield-(u.spinBarrier||0)))
export const spinShield=u=>healthValue(spin.shield,u.ranks[2]-1,u)
export const hammerSlow=u=>effectRate(dash.slow,u.ranks[0]-1)
export const spinSpeed=u=>u.hurricane?.speed||0
export const spinStacks=spin.stacks
export const spinCount=u=>Math.min(u.hurricane?.count||0,spinStacks)
// Both damage circles spawn at the same forward offset. The release
// starts a second action whose windup ends at the actual damage event.
export const shockAndAwe={kind:'area',fixed:true,reach:slam.forward/1000,
  width:slam.radius/1000,inner:slam.center/1000,delay:(slam.release+slam.impact)/1000}
// The hammer touches the ground at frame 21. Place that pose on the
// damage event without losing any frames at the end of recovery.
export function slamPose(age,clip){
  const hit=shockAndAwe.delay,contact=21/clip.rate,length=(clip.rows.length-1)/clip.rate
  return age<hit?contact*age/hit:contact+(age-hit)*(length-contact)/(length-hit)
}

// The AGE action gives one circle. The boundary of its bonus band
// remains an estimate shared by combat, aiming and the bot.
export const hurricaneHammer={kind:'self',reach:spin.radius/1000,inner:3}
export const hammerBonus=1+slam.bonus.base/slam.damage.base
export const slamScale=(center,p)=>Math.hypot(center.x-p.x,center.y-p.y)<=shockAndAwe.inner?hammerBonus:1
export const spinPulses=spin.duration/spin.interval
export const spinInterval=spin.interval/1000
export const spinDuration=spin.duration/1000
export const hammerPulseAt=(cast,index)=>cast.start+(index+1)*spinInterval
export const hammerScale=d=>d>hurricaneHammer.inner?hammerBonus:1
export const hammerPowerAt=(cast,d)=>cast.power*hammerScale(d)
export const initialSpinSpeed=u=>effectRate(spin.speed,u.ranks[2]-1)
export const spinAngle=age=>age*(2*Math.PI/spinInterval)
export const hammerReach=dash.distance/1000
export const hammerDuration=spinning=>(spinning?spinDash:dash).travel/1000

// Storm and Stress slides along walls. Use the same short terrain steps
// for the guide and combat, including when a long tick crosses a corner.
function slide(p,dir,duration,elapsed,steps){
  for(let left=elapsed;left>1e-10;left-=1/30){
    travel(p,dir,hammerReach*Math.min(left,1/30)/duration)
    if(steps&&left>1/30+1e-10)steps.push({x:p.x,y:p.y})
  }
}

export function hammerLanding(u,dir,elapsed=Infinity,steps){
  const end={x:u.x,y:u.y},duration=hammerDuration(u.hurricane)
  slide(end,dir,duration,Math.min(duration,elapsed),steps)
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
  return effectDamage(attacks[i].damage,u.ranks[i]-1,u.bonus?.attack||0)
}

export function castHammer(g,u,i,{center,v,area,hit}){
  const t=g.time,power=hammerDamage(u,i)
  if(!i){
    const duration=hammerDuration(u.hurricane)
    u.hammerDash={dir:{x:v.x,y:v.y},end:t+duration,duration,life:u.life}
    u.hammer=t+dash.empower/1000
    u.busy=t+duration
    return
  }
  if(i===1){
    const {width,inner,delay}=shockAndAwe
    const warning=g.warn(u,center,width,delay,'slam')
    warning.inner=inner
    const damage=e=>power*slamScale(center,e)
    warning.strike={u,life:u.life,slot:i,power:damage}
    u.quake={center,start:t,end:t+delay,area,hit,damage,power,warning}
    u.busy=t+slam.recovery/1000
    return
  }
  u.hurricane={start:t,end:advanceTime(t,spinDuration),face:u.face,count:0,area,hit,power,speed:initialSpinSpeed(u)}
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
    u.shieldUntil=u.earth=advanceTime(t,earthInterval)
  }
}

export function gainSpinStack(spin){
  spin.count++
  if(spin.count>spinStacks)return false
  spin.speed+=wuyanActions.spin.boost/10000
  return true
}

export function advanceHammer(g,u,dt){
  const t=g.time,dash=u.hammerDash,quake=u.quake,spin=u.hurricane
  if(dash){
    if(u.stun>t){
      u.hammerDash=null
    }else{
      const elapsed=Math.max(0,Math.min(t,dash.end)-(t-dt))
      slide(u,dash.dir,dash.duration,elapsed)
      if(t+1e-8>=dash.end){
        u.walkFrom=dash.end
        u.hammerDash=null
      }
    }
  }
  if(quake&&t+1e-8>=quake.end){
    const {center,damage,area,hit}=quake
    clearQuake(g,u)
    const {width}=shockAndAwe
    g.effect('hammer',center,center,'#ffdc8b',.48,width)
    for(const e of area(center,width))hit(e,1,0,0,false,damage(e))
  }
  // Spell3 turns once every twelve frames at 30 fps.
  while(spin&&spin.count<spinPulses&&t+1e-8>=hammerPulseAt(spin,spin.count)){
    if(gainSpinStack(spin)){
      const shield=spinShield(u)
      u.spinBarrier=(u.spinBarrier||0)+shield
      u.shield+=shield
    }
    for(const e of spin.area(u,hurricaneHammer.reach)){
      spin.hit(e,1,0,0,false,hammerPowerAt(spin,Math.hypot(u.x-e.x,u.y-e.y)))
    }
    if(spin.count===spinPulses){
      u.spinEnd=spin.end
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
      e.hammerSlow=advanceTime(g.time,dash.slow.duration/1000*controlDuration(e,g.time))
      e.hammerRate=hammer.slow
    }
    if(e!==v)g.hurt(u,e,hammer.damage,false,false,true,u.hero.skills[0][0])
  }
}
