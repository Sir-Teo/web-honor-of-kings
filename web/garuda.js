import {garudaActions} from './assets/garuda-actions.js'
import {effectRate,effectValue,magicDamage} from './effect-values.js'
import {advanceTime} from './match-clock.js'
import {scheduleField} from './pulse-fields.js'
import {wingPassive} from './movement.js'
import {recastFraction} from './recast.js'
import {launches,rangedRelease} from './ranged.js'
import {rangedActions} from './assets/ranged-actions.js'
import {fieldLift,aimShot,confirmShot,cancelBasicWindup} from './attack-motion.js'
import {controlDuration} from './boots.js'
import {basicHit} from './weapons.js'
import {shape,burst} from './aim.js'
import {refreshGear} from './equipment.js'
export {flee} from './ground-motion.js'
import {formationWarning,goldSchedule,formationFade,goldRecovery,blessingRecovery,
  volleyTime,volleyCount,volleyRelease,volleyDue,volleyDirection,volleyRecovery,forwardArrow,radialArrow,arrowWindow,
  scatterRecovery,scatterWaves,scatterInterval,scatterStart,scatterWave,burstDirection} from './garuda-motion.js'
import {contactOrder} from './projectiles.js'
import {targetable} from './targeting.js'

const {feathers}=rangedActions
// Match the three box centers to the lateral order of the hands on Atk1–3.
const featherBoxes=[feathers[1],feathers[2],feathers[0]]
export const featherSpeed=feathers[0].speed/1000
export const featherReach=(feathers[0].forward+feathers[0].depth/2)/1000
export const featherDepth=feathers[0].depth/1000
// The tracked point is the leading edge. Keep the trailing edge in
// front of the release origin until the full box has moved past it.
export const featherBack=p=>Math.min(featherDepth,Math.max(0,p.reach-p.left))
export function featherBox(swing){
  const box=featherBoxes[swing]
  return {side:box.side/1000,width:box.width/2000,reach:featherReach+box.distance/1000}
}
// The hand mesh converges on the centerline. The collision strip keeps
// the same lateral offset through the entire sweep, including diagonals.
export function featherOrigin(p,v,side){
  return {x:p.x+v.y*side,y:p.y-v.x*side}
}
export function featherCovers(along,across,reach,width,back=0){
  return along>=-back-1e-8&&along<=reach+1e-7&&Math.abs(across)<=width+1e-8
}
export function featherContact(p,e,reach=p.left){
  if(p.seen.has(e))return
  const x=e.x-p.x,y=e.y-p.y,{v}=p,along=x*v.x+y*v.y
  if(featherCovers(along,x*v.y-y*v.x-p.side,reach,p.width,featherBack(p)))return along
}
export const featherImpact=(rate,d)=>rangedActions.timings[110].release/(1000*rate)+
  Math.max(0,d-featherReach)/featherSpeed
const structure=e=>e.kind==='tower'||e.kind==='base'
const {gold,blessing,volley:judgment,scatter:burstEffect}=garudaActions
const spells=[gold,blessing,judgment]
export const blessingDuration=blessing.duration/1000
export const volleySpeed=judgment.speed/10000
export const wingShield=u=>magicDamage(blessing.shield,u.ranks[1]-1,u.magic||0)
export const featherSlow=u=>effectRate(gold.slow,u.ranks[0]-1)
export const featherDuration=gold.slow.duration/1000
export const dreadDuration=burstEffect.suppression/1000
export const dreadDamage=u=>magicDamage(burstEffect.damage,u.ranks[2]-1,u.magic||0)
export function wingSpeed(u,t){
  if(u.hero?.id!==110||!u.ranks[1])return 0
  const boost=effectValue(blessing.speed,u.ranks[1]-1)/10
  return wingPassive(u)+(u.wingSpeed>t?(u.wingSpeed-t)*boost/blessingDuration:0)
}
export function garudaDamage(u,i){
  return magicDamage(spells[i].damage,u.ranks[i]-1,u.magic||0)
}

export function clearDread(u){
  if(!u.dread)return
  u.dread=u.fearUntil=0
  if(u.hero)refreshGear(u)
}

export function scatter(g,u){
  const volley=u.volley
  if(!recastFraction(u,g.time))return false
  cancelBasicWindup(g,u)
  const count=volley.left
  u.volley=null
  u.action='Spell3_4';u.busy=g.time+scatterRecovery
  // Dread follows the caster through the windup. The arrows detach
  // separately at the start of each wave.
  // Preserve the inclusive edge after projecting a diagonal Flash.
  const zone=g.warn(u,null,burst.dread+1e-8,scatterStart,'dread')
  zone.strike={u,life:u.life,slot:2,power:()=>volley.dread,stun:true}
  zone.scatter={count,power:volley.damage,dread:volley.dread,direction:volley.direction}
  const start=zone.at
  // Use the remaining ammo once. The APK sends three groups down the
  // twelve bearings, starting at the caster's position on each release.
  let j=0
  for(let wave=0;wave<scatterWaves;wave++){
    const delay=wave*scatterInterval
    const launch=()=>{
      if(!u.hp)return
      if(!wave)dread(g,u,volley,zone.radius)
      while(j<count&&scatterWave(j,count)===wave){
        volley.fire(burstDirection(j++,count),Math.min(g.time,start+delay),true)
      }
    }
    if(!wave)launch.dread=zone
    g.later(u,scatterStart+delay,launch)
  }
  return true
}

export const fearDuration=(foe,at)=>.5*controlDuration(foe,at)

export function fleeDirection(origin,foe,fallback){
  const x=foe.x-origin.x,y=foe.y-origin.y,d=Math.hypot(x,y)
  return d?{x:x/d,y:y/d}:fallback
}

function dread(g,u,volley,radius){
  g.effect('ring',u,u,'#ffda83',.6,burst.dread).scatter=true
  for(const foe of g.enemies(u,radius)){
    // Both circles share one damage and suppression effect. Resolve it
    // through the regular skill path before the first arrow moves.
    if(structure(foe)||!volley.burst(foe)||!foe.hp||!(foe.stun>g.time)||foe.indomitable>g.time)continue
    foe.dread=advanceTime(g.time,dreadDuration)
    if(foe.hero)refreshGear(foe)
    foe.fleeDir=fleeDirection(u,foe,volley.direction)
    foe.fearUntil=advanceTime(g.time,fearDuration(foe,g.time))
  }
}

export const featherPower=(u,power)=>120+Math.round(120*(u.level-1)/14)+power+.35*(u.magic||0)
export const featherDamage=(power,target)=>structure(target)?power/2:power
export function keenFeathers(g,u,power){
  const damage=featherPower(u,power),roll=u.weaponRoll
  const hand=launches[110][u.swing]
  const release=g.time+rangedRelease(110,u.busy-g.time)
  aimShot(u,release)
  u.swingMotion.releasePose=hand[0]/hand[1]
  const {reach,side,width}=featherBox(u.swing)
  g.feathers.push({x:u.x,y:u.y,v:u.face,u,life:u.life,reach,left:reach,
    side,width,release,hand,damage,roll,attackAt:u.attackAt,seen:new Set(),
    strike:e=>basicHit(g,u,e,roll,featherDamage(damage,e),true)})
}

export function slowFeather(g,e,rate){
  if(e.indomitable>g.time||!e.hp)return
  e.featherSlow=advanceTime(g.time,featherDuration*controlDuration(e,g.time))
  e.featherRate=rate
}

export function castGaruda(g,u,i,{start,v,range,shift,hit,shield,color}){
  const t=g.time,spec=shape(u.hero,i),damage=garudaDamage(u,i)
  if(!i){
    const at=shift(start,v,range),slow=featherSlow(u)
    u.busy=t+goldRecovery
    // The ground animation starts half a second before the first damage pulse.
    g.later(u,formationWarning,()=>{
      const field=g.effect('formation',at,at,color,formationFade,spec.width)
      field.start=t+formationWarning
      field.team=u.team
      field.owner=u
    })
    scheduleField(g,u,at,{...goldSchedule,slot:i,power:damage,slow},e=>{
      if(hit(e,1,0,0,false,damage))slowFeather(g,e,slow)
    })
    return
  }
  if(i===1){
    u.busy=t+blessingRecovery
    shield(wingShield(u),Infinity)
    u.wingSpeed=advanceTime(t,blessingDuration)
    g.effect('ring',u,u,color,.54,spec.reach).blessing=true
    for(const e of g.enemies(u,spec.reach))hit(e,1,0,0,false,damage)
    return
  }
  u.busy=t+volleyRecovery
  u.wingFinish=null
  const volley=u.volley={direction:v,start:t,end:t+volleyTime,left:volleyCount,damage,life:u.life,dread:dreadDamage(u)}
  volley.burst=e=>hit(e,1,.5,0,false,volley.dread,true)
  const strike=e=>hit(e,1,0,0,false,damage)
  volley.fire=(direction,release,scatter=false)=>{
    volley.left--
    const arrow=volleyArrow(u,u,direction,release,scatter)
    arrow.volleyStart=t
    arrow.strike=strike
    arrow.damage=damage
    g.feathers.push(arrow)
  }
}

export function volleyArrow(u,origin,v,release,scatter=false){
  const {distance,forward}=scatter?radialArrow:forwardArrow
  return {x:origin.x+forward*v.x,y:origin.y+forward*v.y,u,life:u.life,v,left:distance,release,scatter}
}

function fireVolley(u,t){
  const volley=u.volley,v=volley.direction
  if(!u.hp||u.life!==volley.life){u.volley=null;return}
  const due=volleyDue(t-volley.start)
  for(let j=volleyCount-volley.left;j<due;j++){
    // Clamp sub-nanosecond rounding at tick boundaries. A shot emitted
    // now must also be visible to the recorder on the same tick.
    volley.fire(volleyDirection(v,j),Math.min(t,volley.start+volleyRelease(j)))
  }
  if(t+1e-9>=volley.end){
    u.wingFinish=volley.end
    u.volley=null
  }
}

// A radial recast can launch over eighty arrows together. Select the
// first interceptor in one pass without sorting the units.
export function firstFeather(g,p,step,hidden){
  const {x,y,v,u}=p,{box,open:begin,close}=arrowWindow(p)
  const end=Math.min(step,close)
  if(begin>end+1e-8)return
  let first,distance=end+box.depth+1e-8
  for(const e of g.units){
    if(e.team===u.team||structure(e)||!targetable(e,g.time)||e.buff&&e.returning)continue
    const dx=e.x-x,dy=e.y-y,along=dx*v.x+dy*v.y
    if(along<begin-box.depth-1e-8||along>distance||first&&contactOrder(along,distance)>=0||
      Math.abs(dx*v.y-dy*v.x)>box.width+1e-8||hidden?.has(e))continue
    first=e
    distance=along
  }
  return first
}

function fly(p,step){
  p.x+=p.v.x*step;p.y+=p.v.y*step;p.left-=step
  if(p.flight){
    const f=p.flight,side=f.lateral*p.left,back=f.back*p.left
    f.x=p.x+p.v.y*side-p.v.x*back;f.y=p.y-p.v.x*side-p.v.y*back
    f.height=1.2+f.drop*p.left
  }
}

export function featherFrame(g,p,elapsed,hidden){
  const step=Math.min(p.left,elapsed*(p.flight?featherSpeed:p.scatter?radialArrow.speed:forwardArrow.speed))
  const e=!p.flight&&firstFeather(g,p,step,hidden)
  if(p.flight)p.flight={...p.flight}
  fly(p,e?(e.x-p.x)*p.v.x+(e.y-p.y)*p.v.y:step)
}

// Release can fall between two ticks. Both the forecast and the live
// projectile sweep only the fraction of that first step spent in flight.
export function advanceArrow(g,p,dt){
  const arrow=p.scatter?radialArrow:forwardArrow
  const step=Math.min(p.left,arrow.speed*Math.max(0,Math.min(dt,g.time-p.release)))
  const e=firstFeather(g,p,step)
  fly(p,e?(e.x-p.x)*p.v.x+(e.y-p.y)*p.v.y:step)
  return e
}

// Forecast only detached ultimate arrows. A pending launch can still
// change direction or become Burst. Basics carry a separate piercing set.
export function releasedArrow(p,team,t){
  return !p.seen&&p.u.team===team&&!p.u.retired&&p.life===p.u.life&&p.release<=t+1e-8
}

export function arrowRadius(p){
  const {box,close}=arrowWindow(p)
  return Math.hypot(Math.max(0,close)+box.depth,box.width)
}

const flashUntil=new WeakMap()
export function advanceFeathers(g,dt){
  for(const u of g.heroes)if(u.volley)fireVolley(u,g.time)
  if(!g.feathers.length)return
  g.feathers=g.feathers.filter(p=>{
    if(p.hand&&(!p.u.hp||p.u.stun>g.time||p.life!==p.u.life))return false
    if(!p.seen&&p.life!==p.u.life)return false
    if(p.release>g.time+1e-8)return true
    if(!p.seen){
      const arrow=p.scatter?radialArrow:forwardArrow
      const e=advanceArrow(g,p,dt)
      if(!e&&p.left>1e-7)return true
      // Darts can converge at point-blank range. Resolve every hit but
      // keep only one active flash per target to prevent whiteout.
      const flash=e&&p.strike(e)&&!(flashUntil.get(e)>g.time)
      if(flash)flashUntil.set(e,g.time+.15)
      if(flash||!p.scatter){
        const length=arrow.distance-p.left
        const origin={x:p.x-p.v.x*length,y:p.y-p.v.y*length}
        const end=g.effect('barrageEnd',p,origin,'#ffda83',p.scatter?.15:.3)
        end.contact=!!flash
        end.scatterShot=p.scatter
      }
      return false
    }
    let reach=0
    if(p.hand){
      confirmShot(p.u,p.release,g.time)
      const [,,forward,side,height]=p.hand
      p.hand=null
      p.x=p.u.x;p.y=p.u.y
      // Sweep with the leading edge of the box. The visible dart starts
      // at the hand and catches up with the edge over the rest of the path.
      reach=featherReach
      const span=p.left-reach
      p.flight={lateral:side/span,back:(reach-forward)/span,drop:(height+fieldLift-1.2)/span}
      const hand={x:p.x+forward*p.v.x+side*p.v.y,y:p.y+forward*p.v.y-side*p.v.x}
      const ring=g.effect('featherRelease',hand,hand,'#ffde90',.23)
      ring.height=height+fieldLift;ring.yaw=Math.atan2(p.v.x,p.v.y)
    }
    return sweepFeather(g,p,dt,reach)
  })
}

export function sweepFeather(g,p,dt,reach=0){
  // Sweep from the body through the release point so an enemy at
  // point-blank range is still pierced.
  const step=Math.min(p.left,reach+featherSpeed*Math.max(0,Math.min(dt,g.time-p.release)))
  const {v,width,side}=p
  const along=e=>(e.x-p.x)*v.x+(e.y-p.y)*v.y
  const radius=Math.hypot(Math.max(step,featherBack(p)),width+Math.abs(side))+1e-7
  const targets=g.enemies(p.u,radius,p).filter(e=>featherContact(p,e,step)!=null)
  for(const e of targets.sort((a,b)=>along(a)-along(b))){
    p.strike(e)
    p.seen.add(e)
  }
  fly(p,step)
  return p.left>1e-7
}
