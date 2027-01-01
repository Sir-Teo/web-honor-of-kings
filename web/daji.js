import {piercingTargets} from './strike-shapes.js'
import {targetable} from './targeting.js'
import {controlDuration} from './boots.js'
import {dajiActions} from './assets/daji-actions.js'
import {magicDamage} from './effect-values.js'
import {shape} from './aim.js'
import {stepHeart} from './daji-contacts.js'
import {advanceTime} from './match-clock.js'
import {dajiRecovery,dajiRelease,soulActive,soulProgress,soulFront,heartCount,heartSpeed,heartRadius} from './daji-timing.js'
import {dajiOrigins} from './assets/shot-origins.js'
import {prepareShot,releaseShot,launchPoint} from './global-shot.js'

export {dajiRelease,soulProgress}

export function dajiPoint(s,time,level){
  const travel=s.i?(time-s.start)*heartSpeed(s.i):s.reach-s.left
  return launchPoint(s,dajiOrigins[s.i][s.order??0],level,travel)
}

const {soul,charm,hearts,captivate:passive}=dajiActions
const powers=[soul.damage,charm.damage,hearts.damage]
export const charmDuration=charm.stun/1000
export const repeatHeart=1-hearts.repeatReduction/10000

export function soulPosition(s,age){
  const distance=s.reach*soulProgress(age)
  s.x=s.origin.x+s.dx*distance
  s.y=s.origin.y+s.dy*distance
  s.left=s.reach-distance
  s.age=age
}

// Captivate lowers resistance only after the spell deals damage.
export function captivate(v,t,reduction){
  v.stacksMagic=v.captivated>t?Math.min(passive.stacks,v.stacksMagic+1):1
  v.resistPerStack=reduction
  v.captivated=advanceTime(t,3)
}

export function captivatePenalty(v,t){
  return v.captivated>t?v.stacksMagic*v.resistPerStack:0
}

export const reductionPerStack=u=>Math.round(passive.base*(1+(u.level-1)/14))
export function dajiDamage(u,i){
  const rank=u.ranks[i]-1,magic=u.magic||0
  const row=powers[i]
  return magicDamage(row,rank,magic)
}

export function heartTargets(g,u,i,reach=i===2?heartRadius:shape(u.hero,i).reach){
  return g.enemies(u,reach).filter(e=>
    e.kind!=='base'&&e.kind!=='tower'&&!(e.invulnerable>g.time)&&!g.concealed(e,u.team))
}

export function charmTarget(g,u,aim){
  const candidates=heartTargets(g,u,1)
  const reach=shape(u.hero,1).reach
  const distance=aim?Math.min(reach,aim.distance??(aim.fraction??1)*reach):0
  const x=u.x+(aim?.x||0)*distance,y=u.y+(aim?.y||0)*distance
  let best,nearest=Infinity
  for(const e of candidates){
    if(best?.hero&&!e.hero)continue
    const d=Math.hypot(e.x-x,e.y-y)
    if(d<nearest||e.hero&&!best?.hero){best=e;nearest=d}
  }
  return best
}

export function castDaji(g,u,i,{start,v,target,hit}){
  u.busy=advanceTime(g.time,dajiRecovery[i])
  const power=dajiDamage(u,i),reduction=reductionPerStack(u)
  const struck=new Set()
  function impact(e){
    if(!e.hp||e.returning)return
    const repeat=struck.has(e)
    // A wave gets one contact per target, including a blocked one.
    // Otherwise the rear of the box can strike again after Shroud ends.
    if(!i){
      if(repeat)return
      struck.add(e)
    }
    if(e.invulnerable>g.time)return
    const charm=i===1&&!(e.indomitable>g.time)?advanceTime(g.time,charmDuration*controlDuration(e,g.time)):0
    const visible=!g.concealed(e,g.player.team)
    if(!hit(e,1,i===1?charmDuration:0,0,false,power*(repeat?repeatHeart:1),true))return
    if(i)struck.add(e)
    if(visible)g.effect('heartHit',e,e,null,i===0?.4:.28,repeat?1.4:2.2).spell=i
    if(!e.hp)return
    captivate(e,g.time,reduction)
    e.captivator=u
    if(charm&&e.stun>g.time){
      e.charmEnd=charm
      e.charmAt=g.time
    }
  }
  const shot={u,i,x:start.x,y:start.y,dx:v.x,dy:v.y,impact,power,reduction,struck}
  if(!i){
    const {reach,width}=shape(u.hero,i)
    g.dajiShots.push(prepareShot(g,{...shot,age:0,reach,left:reach,width},dajiRelease(i)))
    return
  }
  if(i===1){
    const charm=prepareShot(g,{...shot,target,life:target.life,order:0},dajiRelease(i))
    charm.start=charm.release
    g.dajiShots.push(charm)
    return
  }
  // The hearts can finish during the next spell. Each selects its own
  // target on launch and only moves for the remainder of its first tick.
  const cast=g.time
  for(let order=0;order<heartCount;order++){
    const delay=dajiRelease(i,order)
    g.later(u,delay,()=>{
      const e=g.sample(heartTargets(g,u,i))
      if(e)g.dajiShots.push({...shot,x:u.x,y:u.y,target:e,life:e.life,start:advanceTime(cast,delay),order})
    })
  }
}

function advance(g,s,dt){
  if(s.drawing){
    dt=releaseShot(g,s,dt)
    if(dt===null)return false
    if(s.drawing)return true
    if(!s.i)s.origin={x:s.x,y:s.y}
  }
  const e=s.target
  if(e){
    if(!targetable(e,g.time,s.life))return false
    const state=stepHeart(s,e,g.time,dt)
    if(state==='hit')s.impact(e)
    return state==='flight'
  }
  // Sweep the full width between frames so a dropped frame cannot skip a hit.
  const age=s.age+dt,step=s.left-s.reach*(1-soulProgress(age))
  const area={lo:-soulFront,hi:step+soulFront,width:s.width}
  for(const enemy of piercingTargets(g,s.u,s,{x:s.dx,y:s.dy},area,s.struck))s.impact(enemy)
  soulPosition(s,age)
  if(age+1e-8<soulActive)return true
  if(age<.7){
    const fade=g.effect('soulFade',s,s,null,.7)
    fade.start-=age
    fade.dx=s.dx;fade.dy=s.dy;fade.width=s.width
  }
  return false
}

export function advanceDaji(g,dt){
  if(g.dajiShots.length)g.dajiShots=g.dajiShots.filter(s=>advance(g,s,dt))
}
