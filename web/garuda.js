import {recastFraction} from './recast.js'
import {launches} from './ranged.js'
import {fieldLift,aimShot,confirmShot} from './attack-motion.js'
import {controlDuration} from './boots.js'
import {basicHit} from './weapons.js'
import {blockSkill} from './wukong.js'
import {shape,burst,burstAngle} from './aim.js'
import {refreshGear} from './equipment.js'
import {disable} from './rewards.js'
import {walkGround} from './locomotion.js'
import {volleyTime} from './garuda-motion.js'

export const formationInterval=.5,formationPulses=5
const structure=e=>e.kind==='tower'||e.kind==='base'
export const wingShield=u=>300+30*(u.ranks[1]-1)+.55*(u.magic||0)
export const featherSlow=u=>.15+.03*(u.ranks[0]-1)
export function wingSpeed(u,t){
  if(u.hero?.id!==110||!u.ranks[1])return 0
  const rank=u.ranks[1]
  return 10+5*rank+(u.wingSpeed>t?(u.wingSpeed-t)*(60+40*rank)/3:0)
}
export function garudaDamage(u,i){
  const rank=u.ranks[i]-1,magic=u.magic||0
  return [150+30*rank+.3*magic,200+40*rank+.4*magic,54+27*rank+.1*magic][i]
}

export function clearDread(u){
  if(!u.dread)return
  u.dread=u.fearUntil=0
  if(u.hero)refreshGear(u)
}

export function flee(u,t,dt){
  if(!(u.fearUntil>t)||u.indomitable>t||u.launchedUntil>t||u.frozen>t||u.petrifiedUntil>t)return
  u.face=u.fleeDir
  walkGround(u,u.face,u.speed*dt)
}

export function scatter(g,u){
  const volley=u.volley
  if(!recastFraction(u,g.time))return false
  const count=volley.left
  u.volley=null
  g.effect('ring',u,u,'#ffda83',.6,burst.dread).scatter=true
  u.action='Spell3_4';u.busy=g.time+.6
  for(const foe of g.enemies(u,burst.dread)){
    if(structure(foe)||foe.invulnerable>g.time||foe.indomitable>g.time||blockSkill(g,foe))continue
    foe.dread=g.time+2
    if(foe.hero)refreshGear(foe)
    const x=foe.x-u.x,y=foe.y-u.y,d=Math.hypot(x,y)
    foe.fleeDir=d?{x:x/d,y:y/d}:volley.direction
    foe.fearUntil=g.time+.5*controlDuration(foe,g.time)
    disable(g,u,foe,foe.fearUntil)
  }
  for(let j=0;j<count;j++){
    const angle=burstAngle(j,count)
    volley.fire({x:Math.cos(angle),y:Math.sin(angle)},g.time)
  }
  return true
}

export const featherPower=(u,power)=>120+Math.round(120*(u.level-1)/14)+power+.35*(u.magic||0)
export function keenFeathers(g,u,power){
  const damage=featherPower(u,power),roll=u.weaponRoll
  const hand=launches[110][u.swing]
  const release=g.time+(u.busy-g.time)*hand[0]/hand[1]
  aimShot(u,release)
  g.feathers.push({x:u.x,y:u.y,v:u.face,u,life:u.life,left:11,release,hand,seen:new Set(),
    strike:e=>basicHit(g,u,e,roll,damage*(structure(e)?.5:1),true)})
}

export function castGaruda(g,u,i,{start,v,range,shift,hit,shield,color}){
  const t=g.time,spec=shape(u.hero,i),damage=garudaDamage(u,i)
  if(!i){
    const at=shift(start,v,range),slow=featherSlow(u)
    g.effect('formation',at,at,color,formationPulses*formationInterval,spec.width)
    for(let j=0;j<formationPulses;j++)g.later(u,j*formationInterval,()=>{
      for(const e of g.enemies(u,spec.width,at)){
        if(!hit(e,1,0,0,false,damage)||e.indomitable>g.time||!e.hp)continue
        e.featherSlow=g.time+1;e.featherRate=slow
      }
    })
    return
  }
  if(i===1){
    shield(wingShield(u),3)
    u.wingSpeed=t+3
    g.effect('ring',u,u,color,.4,spec.reach)
    for(const e of g.enemies(u,spec.reach))hit(e,1,0,0,false,damage)
    return
  }
  u.wingFinish=null
  const volley=u.volley={direction:v,start:t,end:t+volleyTime,left:90}
  const strike=e=>hit(e,1,0,0,false,damage)
  volley.fire=(direction,release)=>{
    volley.left--
    g.feathers.push({x:u.x,y:u.y,u,life:u.life,v:direction,left:spec.reach,release,strike})
  }
  for(let j=0;j<90;j++)g.later(u,j/18,()=>{
    if(u.volley!==volley||!volley.left)return
    const angle=((j*7)%15-7)*.014,c=Math.cos(angle),s=Math.sin(angle)
    volley.fire({x:v.x*c-v.y*s,y:v.y*c+v.x*s},t+j/18)
  })
  g.later(u,volleyTime,()=>{
    if(u.volley!==volley)return
    u.wingFinish=volley.end
    u.volley=null
  })
}

export function advanceFeathers(g,dt){
  if(!g.feathers.length)return
  g.feathers=g.feathers.filter(p=>{
    if(p.hand&&(!p.u.hp||p.u.stun>g.time||p.life!==p.u.life))return false
    if(!p.seen&&p.life!==p.u.life)return false
    if(p.release>g.time)return true
    let reach=0
    if(p.hand){
      confirmShot(p.u,p.release,g.time)
      const [,,forward,side,height]=p.hand
      p.hand=null
      p.x=p.u.x;p.y=p.u.y
      // The collision sweep includes the distance from the body to the
      // hand. The visible dart only descends over the remaining distance.
      const span=p.left-forward
      p.flight={lateral:side/span,drop:(height+fieldLift-1.2)/span}
      reach=forward
      const hand={x:p.x+forward*p.v.x+side*p.v.y,y:p.y+forward*p.v.y-side*p.v.x}
      const ring=g.effect('featherRelease',hand,hand,'#ffde90',.23)
      ring.height=height+fieldLift;ring.yaw=Math.atan2(p.v.x,p.v.y)
    }
    // Sweep from the body through the release point so an enemy at
    // point-blank range is still pierced. Total reach stays at eleven.
    const step=Math.min(p.left,reach+(p.seen?36:48)*Math.min(dt,g.time-p.release))
    const {v}=p,width=p.seen?1:1.2
    const along=e=>(e.x-p.x)*v.x+(e.y-p.y)*v.y
    const targets=g.enemies(p.u,step+width,p).filter(e=>(p.seen||!structure(e))&&
      !p.seen?.has(e)&&along(e)>=0&&along(e)<=step+1e-7&&
      Math.abs((e.x-p.x)*v.y-(e.y-p.y)*v.x)<=width)
    for(const e of targets.sort((a,b)=>along(a)-along(b))){
      p.strike(e)
      if(!p.seen)return false
      p.seen.add(e)
    }
    p.x+=v.x*step;p.y+=v.y*step;p.left-=step
    if(p.flight){
      const f=p.flight,side=f.lateral*p.left
      f.x=p.x+v.y*side;f.y=p.y-v.x*side
      f.height=1.2+f.drop*p.left
    }
    return p.left>1e-7
  })
}
