import {qiaoActions} from './assets/qiao-actions.js'
import {magicDamage} from './effect-values.js'
import {markLaunch} from './control.js'
import {shape} from './aim.js'
import {targetable} from './targeting.js'
import {fanOrigin} from './assets/shot-origins.js'
import {launchPoint} from './global-shot.js'
import {advanceTime,tickRate} from './match-clock.js'
import {fanRelease,fanSpeed,fanFront,fanHeight,windWarning,windRelease,windHit,windScans,windZone,windLaunch,windEnd,qiaoRecovery,
  stormRelease,stormDuration,stormInterval,stormLimit,stormSearches,meteorHit} from './qiao-timing.js'

export {fanRelease,fanSpeed}
const {fan,wind,storm,haste}=qiaoActions
const spells=[fan,wind,storm]
export const breezeSpeed=1+haste.rate/10000
export const breezeEnd=(u,at)=>Math.max(u.breeze||0,advanceTime(at,haste.duration/1000))
export const meteorRepeat=1-storm.repeatReduction/10000

export function qiaoDamage(u,i){
  return magicDamage(spells[i].damage,u.ranks[i]-1,u.magic||0)
}

// Each cast owns its hit counts, including soldiers without HUD counters.
// Only the latest released storm supplies the player's next-search guide.
const storms=new WeakMap()
export function activeStorm(g,u){
  const storm=storms.get(u)
  if(storm?.next>g.time&&storm.life===u.life&&storm.end===u.meteorUntil&&u.hp&&!u.retired)return storm
}

export const stormEligible=(e,at,hits)=>e.kind!=='tower'&&e.kind!=='base'&&
  !(e.invulnerable>at)&&(hits?.get(e)||0)<stormLimit

export function stormPool(pool){
  const heroes=pool.filter(e=>e.hero)
  return heroes.length?heroes:pool
}

export function stormTargets(g,u,hits){
  return stormPool(g.enemies(u,shape(u.hero,2).reach).filter(e=>
    stormEligible(e,g.time,hits)&&!g.concealed(e,u.team)))
}

// Every scan consumes a target's one contact, including a block. The
// lane forecast supplies private bodies and a separate set of visits.
export function sweepWind(g,u,center,radius,seen,contact){
  for(const e of g.enemies(u,radius,center)){
    if(seen.has(e))continue
    seen.add(e)
    contact(e)
  }
}

export function castQiao(g,u,i,{v,range,shift,hit}){
  const spec=shape(u.hero,i),power=qiaoDamage(u,i)
  u.busy=g.time+qiaoRecovery[i]
  if(!i){
    u.fan={release:g.time+fanRelease,dx:v.x,dy:v.y,left:spec.reach,width:spec.width,
      seen:new Set(),hits:0,hit,power}
    return
  }
  if(i===1){
    const center=shift(u,v,range)
    const seen=new Set(),start=g.time,life=u.life
    // Keep the original placement and damage for the caster's guide.
    // The warning is public only when the wind becomes visible.
    const zone=windZone(center,start)
    zone.struck=seen
    const cast=u.windCast={center,zone,power,life,start}
    let wind,warning
    g.later(u,windWarning,()=>{
      wind=g.effect('whirlwind',center,center,'#ffadeb',windHit-windWarning,spec.width)
      wind.start=start+windWarning
      wind.team=u.team
      warning=g.warn(u,center,spec.width,zone.at-g.time,'breeze')
      warning.lastScan=zone.lastScan
    })
    // S2B2 is the advance warning. Once S2B1 launches, its ground
    // field and all contact checks are independent of the caster.
    g.later(null,windRelease,()=>{
      if(u.life!==life&&u.windCast===cast)u.windCast=null
      if(wind&&u.life!==life){
        wind.duration=0
        warning.at=g.time
        wind=null
      }else if(wind)zone.strike=warning.strike={u,slot:i,power:()=>power,stun:true}
    })
    // Check new arrivals through the active interval, once per target.
    for(let n=0;n<windScans;n++){
      const scan=()=>{
        if(n+1===windScans&&u.windCast===cast)u.windCast=null
        if(!wind||u.retired)return
        // The opening can miss a hero who Flashes into a later scan.
        // Keep the next deadline only for targets still eligible to hit.
        warning.struck=seen
        if(n+1<windScans)zone.at=warning.at=start+windHit+(n+1)/tickRate
        if(!n){
          wind.active=true
          // The flower's lifetime starts before contact, independently of
          // the knock-up and the brief window for hitting new arrivals.
          wind.start=start+windHit
          wind.duration=windEnd-windHit
        }
        sweepWind(g,u,center,spec.width,seen,e=>{
          if(hit(e,1,windLaunch,0,false,power))markLaunch(e,g.time,windLaunch)
        })
      }
      scan.breeze=zone
      g.later(null,windHit+n/tickRate,scan)
    }
    return
  }
  const hits=new Map(),end=advanceTime(g.time+stormRelease,stormDuration)
  const storm={hits,end,life:u.life,index:0},start=g.time
  g.later(u,stormRelease,()=>{
    u.breeze=u.meteorUntil=end
    storms.set(u,storm)
  })
  function search(){
    // Search deadlines stay relative to the original cast, even if a
    // search found nobody or the previous callback ran a tick late.
    storm.index++
    storm.next=storm.index<stormSearches?advanceTime(start,stormRelease+storm.index*stormInterval):null
    const e=g.sample(stormTargets(g,u,hits))
    if(!e)return
    // Each fall finishes before the next search. Snapshot this cast's
    // repeat damage now so defenses can react to a selected meteor only.
    const life=e.life,count=hits.get(e)||0,damage=count?power*meteorRepeat:power
    const meteor=g.effect('meteor',e,e,'#ffd5ed',meteorHit)
    Object.assign(meteor,{target:e,life,owner:u,sourceLife:u.life,power:damage,ordinal:count+1,stormEnd:end})
    const land=()=>{
      meteor.duration=0
      if(!targetable(e,g.time,life)||e.returning)return
      // A meteor already in flight still lands, but its flash must not
      // disclose an enemy who just entered brush or went invisible.
      const visible=!g.concealed(e,g.player.team)
      const guarded=g.damageBlocked(e,false)
      if(hit(e,1,0,0,false,damage)&&!guarded){
        hits.set(e,count+1)
        // Training can overlap two storms. Only the newest supplies
        // the on-screen tally. Each cast keeps its own damage history.
        if(e.hero&&u.meteorUntil===end){
          e.meteorCount=count+1
          e.meteorEnd=end
        }
        if(visible)g.effect('ring',e,e,'#ffd5ed',.65,1.5).flower=true
      }
    }
    land.meteor=meteor
    g.later(u,meteorHit,land)
  }
  search.storm=storm
  for(let n=0;n<stormSearches;n++)g.later(u,stormRelease+n*stormInterval,search)
}

export const fanPower=(power,hits)=>power*Math.max(.5,1-.2*hits)

// The centered box extends behind the current position as well as
// ahead of it. Keep the same inclusive edges for guides and combat.
export function fanCrossing(f,e,step){
  const x=e.x-f.x,y=e.y-f.y,d=x*f.dx+y*f.dy
  if(d>=-fanFront-1e-8&&d<=step+fanFront+1e-8&&Math.abs(x*f.dy-y*f.dx)<=f.width+1e-8)return d
}

function fanTargets(g,u,f,step){
  const along=e=>(e.x-f.x)*f.dx+(e.y-f.y)*f.dy
  return g.enemies(u,Math.hypot(step+fanFront,f.width)+1e-8,f).filter(e=>
    !f.seen.has(e)&&!e.returning&&fanCrossing(f,e,step)!=null)
    .sort((a,b)=>along(a)-along(b))
}

function sweep(g,u,f,step){
  for(const e of fanTargets(g,u,f,step)){
    f.seen.add(e)
    if(f.hit(e,1,0,0,false,fanPower(f.power,f.hits)))f.hits++
  }
}

// The return turns toward the current catcher before sweeping its box.
// The walking guide uses the same turn on a private copy each tick.
export function homeFan(f,u){
  const dx=u.x-f.x,dy=u.y-f.y,d=Math.hypot(dx,dy)
  if(d){f.dx=dx/d;f.dy=dy/d}
  return d
}

// The render clock may cross the turn between simulation ticks. Move a
// copy through both legs, leaving hits and the per-leg target set alone.
function travelFan(f,u,travel,g){
  function step(distance){
    if(g)sweep(g,u,f,distance)
    f.x+=distance*f.dx
    f.y+=distance*f.dy
  }
  if(f.left>0){
    const amount=f.left<=travel+1e-8?f.left:travel
    step(amount)
    travel-=amount;f.left-=amount
    if(f.left>0)return
    if(g)f.seen.clear()
  }
  // Re-aim every frame, including after Flash or an abrupt change in direction.
  const d=homeFan(f,u)
  if(d)step(Math.min(d,Math.max(0,travel)))
  if(d<=travel+1e-8&&g)u.fan=null
}

export function advanceFan(g,u,dt){
  const f=u.fan
  if(g.time+1e-8<f.release)return
  if(f.x==null){f.x=u.x;f.y=u.y}
  travelFan(f,u,Math.max(0,Math.min(dt,g.time-f.release))*fanSpeed,g)
}

export function fanFrame(f,u,dt,time){
  const p={x:f.x,y:f.y,dx:f.dx,dy:f.dy,left:f.left}
  if(u&&dt>0)travelFan(p,u,dt*fanSpeed)
  const age=Math.max(0,time-f.release)
  const point=launchPoint(p,fanOrigin,fanHeight,age*fanSpeed)
  point.age=age
  point.catch=u&&p.left===0?Math.max(0,1-Math.hypot(p.x-u.x,p.y-u.y)/4):0
  return point
}
