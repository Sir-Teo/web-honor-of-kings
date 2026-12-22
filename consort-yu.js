import {targetable} from './targeting.js'
import {oakSpeed} from './projectiles.js'
import {oakRelease,oakLock,vaultApproach} from './yu-timing.js'
import {dist} from './kits.js'
import {shape} from './aim.js'
import {protectingWinds,yuSpeed} from './traits.js'
import {vaultContact,vaultLanding,vaultSpeed,vaultRelease,vaultReturn,fireVault} from './vault-shot.js'

export const oakDamage=(rank,bonus)=>740+148*rank+2.3*bonus
export const vaultDamage=(rank,bonus)=>340+170*rank+bonus

const pos=({x,y})=>({x,y})
const interpolate=(a,b,k)=>({x:a.x+(b.x-a.x)*k,y:a.y+(b.y-a.y)*k})
export const yuTier=(u,t)=>Math.max(0,Math.min(5,Math.floor((yuSpeed(u,t)+1e-8)/.4)))

export const oakRate=(u,t)=>1+.2*yuTier(u,t)

export function vaultTarget(g,u,aim){
  const lock=u===g.player&&g.lockedHero()
  const r=shape(u.hero,2).reach
  const d=Math.min(r,aim?.distance??r*(aim?.fraction??1))
  const point=aim?{x:u.x+aim.x*d,y:u.y+aim.y*d}:u
  const enemies=g.enemies(u,r).filter(e=>e.hero&&!g.concealed(e,u.team)&&!(e.invulnerable>g.time))
  if(lock)return enemies.includes(lock)?lock:null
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

function advanceVault(g,u){
  const a=u.vault,e=a.target,elapsed=g.time-a.start
  const valid=targetable(e,g.time,a.life)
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
      if(!(e.indomitable>g.time))e.vaultSlow=g.time+2
    }else a.blocked=true
  }
  Object.assign(u,interpolate(a.impact,a.origin,vaultReturn(elapsed)))
  while(a.fired<a.bolts&&elapsed+1e-9>=vaultRelease(a.fired,a.bolts)){
    const n=a.fired++
    if(!valid||a.blocked)continue
    // Launch from the point on the return path at the firing instant.
    const age=vaultRelease(n,a.bolts),release=Math.min(g.time,a.start+age)
    const origin=interpolate(a.impact,a.origin,vaultReturn(age))
    g.shots.push({u,v:e,life:a.life,...origin,yuBolt:true,secondary:true,speed:vaultSpeed,
      release,...fireVault(n,origin,a.yaw,a.bolts),distance:dist(origin,e),
      damage:a.damage*(n===0?1:n===1?.6:.2)})
  }
  if(elapsed+1e-9>=vaultLanding){
    Object.assign(u,a.origin)
    u.sweepLandedAt=a.start+vaultLanding
    u.vault=null
    u.vaultSpeed=u.sweepLandedAt+4
  }
}

export function oakTargets(g,u,v,origin=u,from=0,to=shape(u.hero,0).reach,seen){
  const {reach,width}=shape(u.hero,0),{x,y}=origin
  const along=e=>(e.x-x)*v.x+(e.y-y)*v.y
  return g.enemies(u,reach+width,origin).filter(e=>{
    if(seen?.has(e)||e.kind==='tower'||e.kind==='base')return false
    const d=along(e)
    return d>=from&&d<=to&&Math.abs((e.x-x)*v.y-(e.y-y)*v.x)<=width
  }).sort((a,b)=>along(a)-along(b))
}

export function advanceYu(g,dt){
  for(const u of g.heroes){
    if(u.vault)advanceVault(g,u)
    const a=u.oak
    if(!a)continue
    if(u.stun>g.time||u.silence>g.time){u.oak=u.castMotion=null;u.busy=0;continue}
    if(g.time+1e-8<a.release)continue
    u.oak=null
    u.sweepLandedAt=a.release
    g.oakBolts.push({u,...pos(u),origin:pos(u),v:a.v,hit:a.hit,damage:a.damage,
      seen:new Set(),distance:0,reach:shape(u.hero,0).reach,release:a.release})
  }
  for(const b of g.oakBolts){
    const {reach}=b
    const before=b.distance
    b.distance=Math.min(reach,before+oakSpeed*Math.max(0,Math.min(dt,g.time-b.release)))
    const {x,y}=b.origin,v=b.v
    const targets=oakTargets(g,b.u,v,b.origin,before,b.distance,b.seen)
    for(const e of targets){
      const scale=Math.max(.4,1-.15*b.seen.size)
      if(b.hit(e,1,0,0,false,b.damage*scale)&&!(e.immune>g.time))
        g.effect('yuHit',e,e,'#aaffa0',.7,1.8)
      b.seen.add(e)
    }
    b.x=x+v.x*b.distance;b.y=y+v.y*b.distance
    b.done=b.distance>=reach
  }
  if(g.oakBolts.length)g.oakBolts=g.oakBolts.filter(b=>!b.done)
}
