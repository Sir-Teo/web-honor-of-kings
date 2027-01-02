import {fork} from './unit.js'
import {advanceBlade,bladeFrame,isolatedMultiplier,brandPoint} from './kaizer.js'
import {projectHalberd} from './lu-bu.js'
import {spinFrames} from './spin-contacts.js'
import {steering,steeringPath} from './ground-steering.js'
import {brandSpeed,bounceSpeed,bounceRange,armorDuration,projectilePoint} from './kaizer-motion.js'
import {pendingTempest} from './tempest-contacts.js'
import {advanceTime,impactTime,tickRate} from './match-clock.js'
import {strikeDash,orderedStrikePoint,strikeDashPoint} from './strike-motion.js'
import {shotSchedule,advanceLaneItems,advanceLaneShots} from './lane-projectiles.js'
import {marchPreview} from './march-preview.js'
import {maxMarchSpeed} from './waves.js'
import {flightSpeed} from './shadow.js'
import {dist} from './kits.js'
import {coversStrike} from './strike-shapes.js'
import {adjustedDamage} from './strikes.js'
import {defenseMultiplier} from './mitigation.js'

export const activeWarrior=({u,fn,life},team)=>fn.warrior&&fn.warrior===u.warrior&&
  u.life===life&&u.team===team&&u.hp&&!u.retired

// Keep the live registration order. Before the armor equips, the
// new burns inherit the transformation job’s position in the queue.
export function warriorPulses(g,team,seconds,include){
  const orders=new Map(),events=[],paths=new Map()
  for(const [i,job] of g.queue.entries())if(activeWarrior(job,team)){
    if(!orders.has(job.u))orders.set(job.u,[])
    orders.get(job.u).push(i)
  }
  for(const [u,order] of orders){
    const frames=spinFrames(g,u,seconds)
    if(!frames)continue
    // The blast precedes its tick's walk. Use the armor speed bonus
    // only from that walk onward, without touching the real hero.
    if(steering(g,u,true)){
      const runner=fork(u),path=steeringPath(g,runner)
      if(!u.warrior.count){
        path(impactTime(g.time,u.warrior.transform-g.time))
        runner.armorUntil=advanceTime(u.warrior.transform,armorDuration)
      }
      paths.set(u,path)
    }else if(u.tempestDash&&!u.tempestDash.cancelled)paths.set(u,at=>projectilePoint(g,u,at))
    for(const [i,f] of frames.entries()){
      const center=paths.get(u)?.(f.at)??f.center
      if(!include(center,f.radius,u,u))continue
      events.push({...f,center,order:order[i]??order[0]})
    }
  }
  if(!events.length)return
  events.sort((a,b)=>a.at-b.at||a.order-b.order)
  let next=0
  return {last:events.at(-1).at,paths,advance(frame,hit){
    while(next<events.length&&events[next].at<=frame.time+1e-8){
      const f=events[next++]
      for(const b of frame.enemies(f.u,f.radius,f.center))hit(f,b)
    }
  }}
}

const flying=u=>u.blade?.x!=null&&u.blade.target!==u
const slash=job=>job.fn.field?.kind==='tempest'
const sweepRadius=(u,steps)=>Math.max(...steps.map(f=>dist(u,f.origin)+Math.hypot(f.hi,f.width)))
function bladeRadius(s,seconds){
  const first=s.target?0:Math.hypot(Math.min(s.left,seconds*brandSpeed)+s.box.front,s.box.radius)
  return first+seconds*bounceSpeed+bounceRange
}

export function pendingBlades(g,team){
  return g.heroes.some(u=>u.team===team&&flying(u))||
    g.queue.some(job=>slash(job)&&job.u.team===team)
}

// Copy a released blade, retaining the current leg, spent hits and
// original life lock. A hidden locked unit gives away no future bounces.
function copyBlade(u,body){
  const shot=u.blade
  const target=shot.target&&body(shot.target)
  if(shot.target&&!target)return
  const caster=Object.assign(fork(u),{cd:u.cd.slice()})
  const seen=new Set([...shot.seen].map(e=>body(e)??e))
  caster.blade={...shot,u:caster,seen,target,restore:()=>{}}
  return caster
}

// Brand passes each opponent on its caster's turn. A queued cut sees
// the completed dash. The lane frame already steps Tempest itself.
function bladeBlockers(g,bodies,lane=false){
  const crossing=[]
  for(const [e,b] of bodies)if(strikeDash(e)&&!(lane&&e.tempestDash))crossing.push([e,b])
  if(!crossing.length)return
  return (at,caster)=>{
    for(const [e,b] of crossing)if(!b.noteStopped){
      const p=caster?orderedStrikePoint(g,caster,e,at):strikeDashPoint(g,e,at)
      b.x=p.x;b.y=p.y
    }
  }
}

// All bars in a draw see the same march and contacts. A later attack
// can extend the horizon, but an earlier one must not inherit later hits.
export function bladeContacts(g,team,limit,record,previews){
  const cached=previews?.get(bladeContacts)
  if(cached?.team===team&&cached.limit>=limit){
    for(const hit of cached.hits)if(hit[2]<=limit)record(...hit)
    return
  }
  if(!previews)return traceBlades(g,team,limit,record)
  const hits=[]
  traceBlades(g,team,limit,(...hit)=>{hits.push(hit);record(...hit)})
  previews.set(bladeContacts,{team,limit,hits})
}

// Run the released blade before queued sword scans. A dead soldier can
// no longer take a bounce or deny isolation to the next cut or swing.
function traceBlades(g,team,limit,record){
  const frame=bladeFrame(g,team,e=>g.concealed(e,team))
  frame.paths=g.paths
  const cuts=[],zones=[],owners=[]
  const lead=g.laneCount>=0?0:1,seconds=limit/tickRate
  for(const u of g.heroes){
    if(u.team!==team||u.retired||!u.hp||!flying(u))continue
    owners.push(u)
    zones.push({center:u.blade,radius:bladeRadius(u.blade,seconds)})
  }
  for(const job of g.queue){
    if(!slash(job)||job.u.team!==team)continue
    const steps=pendingTempest(g,job)
    if(!steps?.length||steps[0].n>limit)continue
    const source=job.fn.field
    cuts.push({u:job.u,steps,power:source.power,seen:new Set(source.seen)})
    zones.push({center:job.u,radius:sweepRadius(job.u,steps)})
  }
  if(!zones.length)return
  const moving=[]
  for(const {target:m} of frame.units){
    if(m.kind!=='minion'||m.lane==null||!(m.speed||m.flight||m.squad))continue
    const reach=seconds*(m.flight?flightSpeed:maxMarchSpeed)
    if(zones.some(z=>dist(m,z.center)<=z.radius+reach+1e-8))moving.push(m)
  }
  // Pursuit follows Kaizer's own dash. Use the very same copies for
  // both scans so Brand slows and lost locks survive across the tick.
  const runner=cuts.find(c=>c.u.tempestDash)?.u
  const march=moving.length?marchPreview(g,moving,team,limit-lead,runner):null
  const walker=runner&&march?.copies.get(runner)
  if(march)for(const [i,b] of frame.units.entries()){
    const m=march.copies.get(b.target)
    if(m?.kind==='minion')frame.units[i]=Object.assign(m,{target:b.target})
  }
  const bodies=new Map(frame.units.map(b=>[b.target,b]))
  const move=bladeBlockers(g,bodies,true)
  const schedule=g.shots.length||g.queue.length?shotSchedule(g,team,bodies):null
  const blades=[]
  for(const u of owners){
    const caster=copyBlade(u,e=>bodies.get(e))
    if(caster)blades.push({u,caster})
  }
  function hit(u,b,power,n,cut,point){
    const e=b.target,t=frame.time
    if(b.immune>t||b.invulnerable>t||b.shroud>t)return false
    if(e.kind==='minion'&&!e.teleportGuards&&!g.practice?.guard.has(e)){
      const amount=adjustedDamage(frame,u,e,power,b.hp,undefined,point)*defenseMultiplier(u,e,t,false)
      b.hp=Math.max(0,b.hp-amount)
      record(u,e,n,cut,power,point,!b.hp)
    }
    return true
  }
  for(let n=1;n<=limit;n++){
    // A bot decides before the current walk. A HUD draw sees the
    // completed step. Both releases resolve before the next walk.
    if(march&&n>lead){
      if(walker&&n>1){
        const p=projectilePoint(g,runner,advanceTime(g.time,(n-1)/tickRate))
        walker.x=p.x;walker.y=p.y
      }
      march.step(n-1)
    }
    const at=advanceTime(g.time,n/tickRate)
    let more=false
    for(const {u,caster} of blades){
      if(!flying(caster))continue
      frame.sample(at,u)
      move?.(at,u)
      // The blade lands just before Kaizer's own movement on this tick.
      const point=brandPoint(g,u,u,at)
      advanceBlade(frame,caster,1/tickRate,(_,shot,b)=>hit(u,b,shot.damage,n,false,point))
      if(flying(caster))more=true
    }
    if(schedule?.size)advanceLaneItems(g,schedule,at)
    if(cuts.length){
      frame.sample(at)
      move?.(at)
    }
    for(const {u,steps,power,seen} of cuts){
      if(n<steps.at(-1).n)more=true
      const f=steps[n-steps[0].n]
      if(!f)continue
      scanTempest(frame,u,f,power,seen,b=>b.target,(b,strength)=>hit(u,b,strength,n,true,f.point))
    }
    if(!more)break
    // Homing shots can remove a blocker for the next tick, never for
    // a blade or a queued cut that has already landed on this one.
    if(schedule?.size)advanceLaneShots(g,schedule,n,at)
  }
}

// Isolation is measured again on every scan. An already visited body
// still counts toward the crowd, but a fallen soldier no longer does.
function scanTempest(frame,u,f,power,seen,original,hit){
  const foes=frame.enemies(u,Math.hypot(f.hi,f.width),f.origin).filter(b=>coversStrike(f,f.origin,f.v,b))
  const strength=power*(foes.length===1?isolatedMultiplier:1)
  for(const b of foes){
    const e=original(b)
    if(seen.has(e)||b.immune>frame.time)continue
    seen.add(e)
    hit(b,strength)
  }
}

export const activeTempest=(job,team)=>slash(job)&&job.u.team===team

// Each sword box owns its own visits. Keep the whole sweep in view:
// a weak neighbor can die on the approach before the launch opens.
export function campTempest(g,team,horizon,include){
  const cuts=[],paths=new Map()
  let last=0
  for(const [order,job] of g.queue.entries()){
    if(!activeTempest(job,team)||job.at>horizon+1e-8)continue
    const steps=pendingTempest(g,job)
    if(!steps?.length)continue
    const {u}=job,{power,seen,launch}=job.fn.field
    const radius=sweepRadius(u,steps)
    if(!include(u,radius,u,u))continue
    if(u.tempestDash)paths.set(u,at=>projectilePoint(g,u,at))
    cuts.push({u,steps,power,seen:new Set(seen),launch:launch?1:0,order})
    last=Math.max(last,steps.at(-1).at)
  }
  if(!cuts.length)return
  return {paths,last,advance(frame,n,hit){
    for(const cut of cuts){
      const {u,steps,power,seen}=cut
      const f=steps[n-steps[0].n]
      if(!f)continue
      scanTempest(frame,u,f,power,seen,b=>b.original,(b,strength)=>hit(cut,f,b,strength))
    }
  }}
}

// A visible blade can reach the pack directly or via a competing relay.
export function campBlades(g,team,seconds,include){
  return g.heroes.filter(u=>{
    if(!u.hp||u.retired||u.team!==team||!flying(u))return false
    const s=u.blade
    if(s.target&&(!s.target.hp||s.target.life!==s.life||s.target.returning||g.concealed(s.target,team)))return false
    return include(s,bladeRadius(s,seconds))
  })
}

// Camp and soldier copies are shared with later spells. The blade sees
// the defender's position on the caster's turn, then the dash completes
// this tick's step before fuses, arrows and other projectiles resolve.
export function campBladeFlight(g,owners,sim,bodies,hit){
  const shots=[],jumps=[],move=bladeBlockers(g,bodies)
  for(const u of owners){
    const caster=copyBlade(u,e=>bodies.get(e))
    if(caster)shots.push({u,caster})
  }
  for(const [e,b] of bodies)if(e.halberd)jumps.push([e,b])
  const frame={units:[...bodies.values()],enemies:sim.enemies}
  return {shots,advance(){
    frame.time=sim.time
    for(const [e,b] of jumps)projectHalberd(b,e,sim.time)
    for(let i=0;i<shots.length;){
      const {u,caster}=shots[i]
      move?.(sim.time,u)
      advanceBlade(frame,caster,1/tickRate,(_,shot,b)=>hit(u,b,shot.damage,brandPoint(g,u,u,sim.time)))
      if(flying(caster))i++
      else shots.splice(i,1)
    }
    move?.(sim.time)
  }}
}
