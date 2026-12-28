import {piercingTargets} from './strike-shapes.js'
import {controlDuration} from './boots.js'
import {targetable} from './targeting.js'
import {oakRelease,oakLock,oakPath,oakScale,vaultApproach,vaultContact,vaultLanding,vaultFlights,vaultReturn,vaultTracks} from './yu-timing.js'
import {dist} from './kits.js'
import {shape} from './aim.js'
import {protectingWinds,yuSpeed} from './traits.js'
import {fireVault} from './vault-shot.js'

export const oakDamage=(rank,bonus)=>740+148*rank+2.3*bonus
export const vaultDamage=(rank,bonus)=>340+170*rank+bonus

const pos=({x,y})=>({x,y})
const interpolate=(a,b,k)=>({x:a.x+(b.x-a.x)*k,y:a.y+(b.y-a.y)*k})
export const yuTier=(u,t)=>Math.max(0,Math.min(5,Math.floor((yuSpeed(u,t)+1e-8)/.4)))

export const oakRate=(u,t)=>1+.2*yuTier(u,t)

export function vaultTarget(g,u,aim){
  const r=shape(u.hero,2).reach
  const d=Math.min(r,aim?.distance??r*(aim?.fraction??1))
  const point=aim?{x:u.x+aim.x*d,y:u.y+aim.y*d}:u
  const enemies=g.enemies(u,r).filter(e=>e.hero&&!g.concealed(e,u.team)&&!(e.invulnerable>g.time))
  return enemies.sort((a,b)=>dist(a,point)-dist(b,point))[0]
}

export function castYu(g,u,i,{target,v,hit}){
  const t=g.time,rank=u.ranks[i]-1,bonus=u.bonus?.attack||0
  if(i===1)return protectingWinds(g,u)
  if(!i){
    const rate=oakRate(u,t)
    u.oak={start:t,release:t+oakRelease/rate,rate,v:pos(v),damage:oakDamage(rank,bonus),hit}
    u.busy=t+oakLock/rate
    return
  }
  // The volley tier is fixed at takeoff, before the landing buff.
  u.vault={start:t,origin:pos(u),target,life:target.life,impact:null,bolts:1+yuTier(u,t),
    damage:vaultDamage(rank,bonus),fired:0,hit,priorImmunity:u.indomitable||0}
  u.busy=t+vaultLanding
  u.indomitable=Math.max(u.indomitable||0,u.busy)
}

// Use the same fractional return pose for both the preview and live
// muzzle. Even simultaneous bolts have separate origins and flight paths.
export const vaultPosition=(a,age)=>interpolate(a.impact,a.origin,vaultReturn(age))
export function vaultBolt(a,n,target){
  const {release:age,lifetime}=vaultFlights[a.bolts-1][n]
  const release=a.start+age
  return {...fireVault(n,vaultPosition(a,age),a.yaw,a.bolts,target),release,expires:release+lifetime,
    damage:a.damage*(n===0?1:n===1?.6:.2)}
}

function advanceVault(g,u){
  const a=u.vault,e=a.target,elapsed=g.time-a.start
  // A finished recall or Teleport must not drag her across the map.
  // Leave enough room for a target that Flashes during the approach.
  const valid=targetable(e,g.time,a.life)&&(!!a.impact||vaultTracks(a.origin,e))
  if(!a.impact){
    if(!valid){
      Object.assign(u,a.origin)
      // The target disappeared before contact. Drop only the immunity
      // and action lock supplied by this vault.
      if(u.indomitable===a.start+vaultLanding)u.indomitable=a.priorImmunity
      if(u.busy===a.start+vaultLanding)u.busy=g.time
      u.vault=u.castMotion=null
      return
    }
    const d=dist(a.origin,e)
    if(d>0){
      const dx=e.x-a.origin.x,dy=e.y-a.origin.y
      u.face={x:dx/d,y:dy/d}
      if(u.castMotion)u.castMotion.yaw=Math.atan2(dx,dy)
    }
    Object.assign(u,interpolate(a.origin,e,vaultApproach(elapsed)))
    if(elapsed+1e-9<vaultContact)return
    a.impact=pos(e)
    a.yaw=Math.atan2(u.face.x,u.face.y)
    if(a.hit(e,0,.5,0,false,0)){
      if(!(e.indomitable>g.time))e.vaultSlow=g.time+2*controlDuration(e,g.time)
    }else a.blocked=true
  }
  Object.assign(u,vaultPosition(a,elapsed))
  const flights=vaultFlights[a.bolts-1]
  while(a.fired<a.bolts&&elapsed+1e-9>=flights[a.fired].release){
    const n=a.fired++
    if(!valid||a.blocked)continue
    const shot=vaultBolt(a,n,e)
    shot.release=Math.min(g.time,shot.release)
    g.shots.push({u,v:e,life:a.life,yuBolt:true,secondary:true,...shot})
  }
  if(elapsed+1e-9>=vaultLanding){
    Object.assign(u,a.origin)
    u.walkFrom=a.start+vaultLanding
    u.vault=null
    u.vaultSpeed=u.walkFrom+4
  }
}

export function oakTargets(g,u,v,origin=u,from=oakPath.spawn-oakPath.front,to=oakPath.reach,seen){
  return piercingTargets(g,u,origin,v,{lo:from,hi:to,width:oakPath.radius},seen,true)
}

// Trace only the remaining sweep. Between release and the child action's
// first movement the muzzle is fixed but the box cannot hit yet.
export function oakWait(g,p,h){
  if(p.done||p.seen.has(h))return
  const {spawn,front,speed,radius}=oakPath
  const x=h.x-p.x,y=h.y-p.y,d=x*p.v.x+y*p.v.y
  if(d< -front-1e-8||d>p.reach-p.distance+front+1e-8||Math.abs(x*p.v.y-y*p.v.x)>radius+1e-8)return
  return Math.max(0,p.flyAt-g.time)+Math.max(0,d-front)/speed
}

export function oakContact(g,p,h,team){
  const wait=oakWait(g,p,h)
  if(wait==null)return
  const {spawn,front}=oakPath
  let count=p.seen.size
  for(const e of oakTargets(g,p.u,p.v,p.origin,spawn+p.distance-front,spawn+p.reach+front,p.seen)){
    if(g.concealed(e,team))continue
    if(e===h)return {wait,power:p.damage*oakScale(count)}
    count++
  }
}

export function advanceYu(g){
  for(const u of g.heroes){
    if(u.vault)advanceVault(g,u)
    const a=u.oak
    if(!a)continue
    if(u.stun>g.time||u.silence>g.time){u.oak=u.castMotion=null;u.busy=0;continue}
    if(g.time+1e-8<a.release)continue
    u.oak=null
    u.walkFrom=a.release
    // Freeze the muzzle at release. The child projectile appears later,
    // even if the archer has since moved, Flashed or died.
    const {v}=a
    g.oakBolts.push({u,x:u.x+v.x*oakPath.spawn,y:u.y+v.y*oakPath.spawn,origin:pos(u),v,
      hit:a.hit,damage:a.damage,seen:new Set(),distance:0,reach:oakPath.distance,
      release:a.release,flyAt:a.release+oakPath.delay})
  }
  advanceOakBolts(g)
}

export function advanceOakBolts(g){
  for(const b of g.oakBolts){
    if(g.time+1e-8<b.flyAt)continue
    const {reach,v}=b,{spawn,front,speed}=oakPath
    const before=b.distance
    const travel=speed*Math.max(0,g.time-b.flyAt)
    b.distance=travel+1e-8>=reach?reach:travel
    const {x,y}=b.origin
    const targets=oakTargets(g,b.u,v,b.origin,spawn+before-front,spawn+b.distance+front,b.seen)
    for(const e of targets){
      const scale=oakScale(b.seen.size)
      if(b.hit(e,1,0,0,false,b.damage*scale)&&!(e.immune>g.time))
        g.effect('yuHit',e,e,'#aaffa0',.7,1.8)
      b.seen.add(e)
    }
    b.x=x+v.x*(spawn+b.distance);b.y=y+v.y*(spawn+b.distance)
    b.done=b.distance>=reach
  }
  if(g.oakBolts.length)g.oakBolts=g.oakBolts.filter(b=>!b.done)
}
