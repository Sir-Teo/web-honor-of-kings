import {beamDuration,pulseDelay,beamHits,beamGuard,beamGap} from './beam.js'
import {firePath,cinderPath,fireFocus,fireLanes,fireContact,fireStep,cinderPoint} from './angela-path.js'
export {flameRelease} from './angela-path.js'
import {prepareShot,releaseShot} from './global-shot.js'
import {advanceTime} from './match-clock.js'
import {controlDuration} from './boots.js'
import {shape} from './aim.js'
import {flameOrigins} from './assets/shot-origins.js'
import {fieldLift} from './attack-motion.js'
import {angelaActions} from './assets/angela-actions.js'
import {magicDamage,effectRate} from './effect-values.js'

const {barrage,cinders,beam,burning}=angelaActions
const powers=[barrage.damage,cinders.damage,beam.damage]
export const burningLimit=burning.limit,burningDuration=burning.duration/1000
export const blazeSpeed=stacks=>stacks*burning.speed/10000
export const cinderStun=cinders.stun/1000,cinderSlowTime=cinders.slow.duration/1000
export const repeatFlame=.3
export const cinderPulses=cinderPath.duration/cinderPath.interval,cinderInterval=cinderPath.interval

// The collision lanes are already spread at release. Draw them leaving
// the book, then merge onto those lanes over the first three map units.
export function flamePoint(p){
  const [,,forward,side,height]=flameOrigins[p.slot][Math.abs(p.lane)]
  const k=Math.max(0,1-(p.reach-p.left)/3)
  const path=p.slot?cinderPath:firePath
  const lateral=side+p.lane
  const depth=forward-path.forward
  return {x:p.x+k*(p.axis.x*depth+p.axis.y*lateral),
    y:p.y+k*(p.axis.y*depth-p.axis.x*lateral),height:path.height+k*(height+fieldLift-path.height)}
}

function along(p,e){
  return (e.x-p.x)*p.v.x+(e.y-p.y)*p.v.y
}

function stepLength(p,dt){
  return Math.min(p.left,p.slot?cinderPath.speed*dt:fireStep(p.reach-p.left,dt))
}

export function flameTargets(g,p,step){
  return g.enemies(p.u,Math.hypot(step+p.front,p.width)+1e-8,p).filter(e=>e.kind!=='tower'&&e.kind!=='base'&&
    !p.seen?.has(e)&&along(p,e)>=0&&along(p,e)<=step+p.front+1e-8&&
    Math.abs((e.x-p.x)*p.v.y-(e.y-p.y)*p.v.x)<=p.width+1e-8)
    .sort((a,b)=>along(p,a)-along(p,b))
}

export function flameFrame(g,p,dt,progress,hidden){
  let distance=0
  if(progress){
    const step=stepLength(p,dt)
    const first=flameTargets(g,p,step).find(e=>!hidden?.has(e)&&(p.slot||e.hero))
    distance=first?Math.max(0,along(p,first)-p.front)*progress:stepLength(p,dt*progress)
  }
  const frame={...p,x:p.x+p.v.x*distance,y:p.y+p.v.y*distance,left:p.left-distance}
  const travel=frame.reach-frame.left
  return {...flamePoint(frame),v:p.v,slot:p.slot,lane:p.lane,
    age:p.slot?travel/cinderPath.speed:fireContact(null,travel)}
}

export function flameDamage(u,i){
  return magicDamage(powers[i],u.ranks[i]-1,u.magic||0)
}
export const beamShield=u=>magicDamage(beam.shield,u.ranks[2]-1,u.magic||0)
export const cinderSlow=u=>effectRate(cinders.slow,u.ranks[1]-1)
// The passive adds a level term independently of spell rank.
export const burnPerStack=u=>magicDamage(burning.damage,0,u.magic||0)+burning.damage.increase*(u.level-1)/burning.damage.levels

// A rank comparison starts with an unmarked target. Only the fireball
// portion is reduced on repeat hits. Burning also applies to the last
// two strikes of a full beam after the target reaches the stack cap.
export function flameTotal(u,i){
  const hits=i===0?firePath.offsets.length:i===1?cinderPulses:beamHits
  const base=flameDamage(u,i),burn=burnPerStack(u)
  let power=0
  for(let n=0;n<hits;n++)power+=base*(!i&&n?repeatFlame:1)+Math.min(n,burningLimit)*burn
  return {hits,power}
}

// Burning belongs to the target. Separate casts share the stack count
// but each cast keeps the bonus damage it had at launch.
export function addBurning(e,at,burn){
  const stacks=e.burningUntil>at?e.burning:0
  e.burning=Math.min(burningLimit,stacks+1)
  e.burningUntil=advanceTime(at,burningDuration)
  return stacks*burn
}

export function castAngela(g,u,i,{start,v,aim,range,hit,shield}){
  const power=flameDamage(u,i),t=g.time
  if(i===2){
    const {reach,width}=shape(u.hero,i)
    if(!beamGuard(u,t)||u.indomitable!==u.shieldUntil)u.preBeamImmunity=u.indomitable||0
    // A shield break releases only the immunity attached to this exact
    // deadline. Reuse the shield clock, including its tick rounding.
    shield(beamShield(u),beamDuration)
    u.beam=u.shieldUntil;u.beamStart=t;u.busy=u.beam
    u.indomitable=Math.max(u.preBeamImmunity,u.beam)
    // Keep the cast snapshot for defensive reads. A rank change during
    // the channel doesn't alter either the base hit or the burn per stack.
    u.beamShot={start:t,life:u.life,power,burn:burnPerStack(u)}
    const pulse=()=>{
      if(u.beam<=g.time||u.beamStart!==t)return
      for(const e of g.enemies(u,reach+width)){
        if(beamGap(u,e,reach,width)<=0)hit(e,1,0,0,false,power)
      }
    }
    pulse.beamShot=u.beamShot
    for(let j=0;j<beamHits;j++)g.later(u,pulseDelay(j),pulse)
    return
  }
  const path=i?cinderPath:firePath
  const shot={u,life:u.life,hit,from:start,left:path.distance,reach:path.distance,axis:v,slot:i,power,burn:burnPerStack(u),
    width:path.width,front:path.front,release:advanceTime(t,path.release)}
  u.busy=advanceTime(t,path.recovery)
  if(i===1){
    // S2 launches its child at the end of the draw. S1 creates its
    // five children immediately and only delays their motion.
    g.fireballs.push(prepareShot(g,{...shot,...start,v,lane:0,slow:cinderSlow(u)},path.release))
    return
  }
  const focus=fireFocus(aim,range),struck=new Set()
  for(const lane of fireLanes(start,v,focus)){
    g.fireballs.push({...shot,...lane,focus,struck,seen:new Set()})
  }
}

// Rotate the lanes that have not left the book. Rebuild the lateral
// offsets at the new position even if Angela walked during the windup.
export function turnedFlame(p,landing){
  const {x,y}=landing.face
  const cos=p.axis.x*x+p.axis.y*y,sin=p.axis.x*y-p.axis.y*x
  const forward=p.slot?0:firePath.forward
  return {from:{x:landing.x,y:landing.y},axis:{x,y},
    x:landing.x+x*forward-y*p.lane,y:landing.y+y*forward+x*p.lane,
    v:{x:p.v.x*cos-p.v.y*sin,y:p.v.x*sin+p.v.y*cos}}
}

export function turnFlames(g,u,slot){
  for(const p of g.fireballs){
    if(p.u!==u||p.slot!==slot||p.launched||p.life!==u.life)continue
    Object.assign(p,turnedFlame(p,u))
  }
}

function sweep(g,p,dt){
  // Defeat cancels a pending cast. Released projectiles finish their flight.
  if(p.drawing){
    if(releaseShot(g,p,dt)==null)return false
    if(p.drawing)return true
    p.from={x:p.x,y:p.y}
    p.launched=true
  }else if(!p.launched){
    if(p.life!==p.u.life)return false
    if(g.time+1e-8<p.release)return true
    p.launched=true
  }
  const step=stepLength(p,Math.max(0,Math.min(dt,g.time-p.release)))
  for(const e of flameTargets(g,p,step)){
    if(p.slow){
      vortex(g,p,e)
      return false
    }
    p.seen.add(e)
    if(p.hit(e,1,0,0,false,p.power*(p.struck.has(e)?repeatFlame:1)))p.struck.add(e)
    if(e.hero)return false
  }
  p.x+=step*p.v.x;p.y+=step*p.v.y;p.left-=step
  if(p.left>1e-7)return true
  if(p.slow)vortex(g,p)
  return false
}

function vortex(g,p,first){
  const d=first?Math.max(0,along(p,first)-p.front):0
  const origin={x:p.x+p.v.x*d,y:p.y+p.v.y*d}
  g.cinders.push({...origin,origin,u:p.u,v:p.v,hit:p.hit,first,power:p.power,burn:p.burn,slow:p.slow,
    start:g.time,ticks:0,radius:cinderPath.radius})
}

export function advanceFire(g,dt){
  if(g.fireballs.length)g.fireballs=g.fireballs.filter(p=>sweep(g,p,dt))
  if(!g.cinders.length)return
  g.cinders=g.cinders.filter(c=>{
    while(c.ticks<cinderPulses&&g.time+1e-8>=c.start+c.ticks*cinderInterval){
      // A long step may cross multiple pulses. Sample each at its own center.
      const point=cinderPoint(c,c.start+c.ticks*cinderInterval)
      for(const e of g.enemies(c.u,c.radius,point)){
        const stun=!c.ticks&&e===c.first?cinderStun:0
        if(!c.hit(e,1,stun,0,false,c.power)||!e.hp||e.indomitable>g.time)continue
        e.cinderSlow=advanceTime(g.time,cinderSlowTime*controlDuration(e,g.time))
        e.cinderRate=c.slow
      }
      c.ticks++
    }
    Object.assign(c,cinderPoint(c,g.time))
    return g.time+1e-8<c.start+cinderPath.duration
  })
}

// Share the contact rules between lane and jungle forecasts. A vortex
// opened by a projected orb must inherit only the private hit callback.
export function copyFlames(frame,flames,vortices,bodies,fireHit){
  const visits=seen=>new Set(Array.from(seen,e=>bodies.get(e)))
  const volleys=new Map()
  frame.fireballs=flames.map(p=>{
    const copy={...p,hit:fireHit(p)}
    if(p.struck){
      if(!volleys.has(p.struck))volleys.set(p.struck,visits(p.struck))
      copy.struck=volleys.get(p.struck)
      copy.seen=visits(p.seen)
    }
    return copy
  })
  frame.cinders=vortices.map(c=>({...c,first:bodies.get(c.first),hit:fireHit(c)}))
}
