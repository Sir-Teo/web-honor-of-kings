import {thunderFrames} from './devara.js'
import {thunderStop} from './dash.js'
import {advanceCollision,advancePoint,vaultRadius,shroudGuardEnd} from './wukong.js'
import {controlDuration} from './boots.js'
import {enemyDistance} from './targeting.js'
import {ramPower,tremorPath,tremorPower,tremorSlow} from './lian-po.js'
import {tremorRadius} from './lian-po-timing.js'
import {coversStrike,strikeRange} from './strike-shapes.js'
import {ramScans} from './ram-assist.js'
import {castOrigin} from './skill-buffer.js'
import {advanceTime,impactTime,tickRate} from './match-clock.js'
import {dist} from './kits.js'

export const activeTremor=({fn,u,life},team)=>fn.tremorFist&&fn.tremorFist.state===u.tremor&&
  u.team===team&&u.hp&&!u.retired&&u.life===life

const activeRam=(u,team)=>u.sweepDash?.base!=null&&u.hero?.id===105&&u.team===team&&u.hp&&!u.retired

const activeAdvance=(u,team)=>u.sweepDash?.kind==='advance'&&u.team===team&&u.hp&&!u.retired&&
  u.sweepDash.life===u.life&&u.sweepDash.action===u.action

export const activeSweep=(u,team)=>activeRam(u,team)||activeAdvance(u,team)||
  u.lightningDash&&u.life===u.lightningDash.life&&u.team===team&&u.hp&&!u.retired

export const pendingTremor=(g,team)=>g.heroes.some(u=>activeRam(u,team))||
  g.queue.some(job=>activeTremor(job,team))

// Dashes scan before the queued fists. Retain hero order on ties,
// including when one dash consumes Shroud before the other arrives.
export function tremorFrames(g,team,seconds,include){
  if(g.replay)return
  const fields=[],sweeps=[],paths=new Map(),end=g.time+seconds+1e-8
  let vault=false
  for(const u of g.heroes){
    if(!activeSweep(u,team))continue
    if(u.lightningDash){
      const d=u.lightningDash,seen=new Set(d.seen)
      const stop=thunderStop(g,u,d)
      const frames=thunderFrames(g.time,d,dist(u,d.start),0,u.stun,stop)
      paths.set(u,at=>frames[Math.round((at-g.time)*tickRate)-1]?.point??stop?.to??d.end)
      for(const area of frames){
        if(area.at>end)break
        const radius=strikeRange(area)+1e-8
        if(include(d.start,radius,u,u))
          sweeps.push({u,at:area.at,area,radius,point:area.point,seen,blaze:d})
      }
      continue
    }
    const d=u.sweepDash
    if(d.kind==='advance'){
      if(u.stun>advanceTime(g.time,1/tickRate)||!include(d.wave.p,vaultRadius,u,u))continue
      const advance={...d}
      for(let n=1,nMax=Math.ceil((d.end-g.time)*tickRate-1e-8);n<=nMax;n++){
        const at=advanceTime(g.time,n/tickRate)
        if(at>end)break
        if(at<d.wave.start)continue
        vault=true
        sweeps.push({u,at,n,advance})
      }
      continue
    }
    if(castOrigin(u,1,g.time)!==d.to)continue
    const frames=ramScans(d,g.time,Math.ceil(seconds*tickRate-1e-8))
    if(!frames.length)continue
    if(u.tremor)paths.set(u,tremorPath(g,u,frames))
    else paths.set(u,at=>frames[Math.round((at-g.time)*tickRate)]?.p??d.to)
    const seen=new Set(d.seen)
    for(const {area,at,p} of frames.slice(1)){
      const radius=strikeRange(area)+1e-8
      if(include(area.origin,radius,u,u))sweeps.push({u,at,area,radius,point:p,seen})
    }
  }
  for(const [order,job] of g.queue.entries()){
    if(!activeTremor(job,team))continue
    const {u}=job,{state,i}=job.fn.tremorFist
    const at=impactTime(g.time,job.at-g.time)
    if(at>end||i<state.stage)continue
    if(!paths.has(u))paths.set(u,tremorPath(g,u))
    const point=paths.get(u)(at)
    if(include(point,tremorRadius,u,u))
      fields.push({u,at,order,point,i,rank:state.rank,launch:i===2?1:0})
  }
  if(!fields.length&&!sweeps.length)return
  const last=Math.max(...fields.map(f=>f.at),...sweeps.map(f=>f.at))
  // Each dash spends its one visit even if the body is immune or
  // carries Shroud. The stationary tail still scans for late entrants.
  return {paths,last,vault,sweep(frame,hit,units){
    for(const {u,at,area,radius,point,seen,blaze,n,advance} of sweeps){
      if(Math.abs(frame.time-at)>1e-8)continue
      if(advance){
        if(advance.stopped||!units)continue
        // The first body ends the vault even when it blocks the hit.
        // An earlier hero has already taken this tick's Tempest step.
        const contact=advanceCollision({time:at,units},u,advance,b=>
          b.noteStopped?b:advancePoint(g,u,b.original,{at,n}))
        if(!contact)continue
        advance.stopped=true
        const b=contact.victim
        if(!(b.invulnerable>at))hit({u,at,point:contact.point,power:advance.power,advance},b)
        continue
      }
      for(const b of frame.enemies(u,radius,area.origin)){
        const target=b.original
        if(seen.has(target)||!coversStrike(area,area.origin,area.v,b))continue
        seen.add(target)
        if(b.invulnerable>at)continue
        if(blaze)hit({u,at,point,power:blaze.power,magic:true,launch:0},b)
        else hit({u,at,point,power:ramPower(u.sweepDash.base,u,b),launch:.5,ram:true},b)
      }
    }
  },advance(frame,hit){
    for(const f of fields){
      const {u,at,point,rank,i}=f
      if(Math.abs(frame.time-at)>1e-8)continue
      for(const b of frame.enemies(u,tremorRadius,point)){
        if(b.invulnerable>at)continue
        const power=tremorPower(u,b,rank,i,dist(point,b))
        if(hit({...f,power},b)&&i<2)tremorSlow(b,rank,i,at)
      }
    }
  }}
}

// The separate homing pass only needs the change to the soldier's
// route. Damage and death are still priced by laneSpellContacts.
export function tremorStride(g,team,body,seconds){
  if(!pendingTremor(g,team))return
  const action=tremorFrames(g,team,seconds,()=>true)
  if(!action)return
  const frame={enemies:(u,r,p)=>enemyDistance(u,body,p,r,frame.time)>=0?[body]:[]}
  function control({launch,at},b){
    if(b.shroud>at){
      b.shroud=0
      b.invulnerable=shroudGuardEnd(at)
      return false
    }
    if(launch&&!(b.indomitable>at))
      b.stun=Math.max(b.stun,advanceTime(at,launch*controlDuration(b,at)))
    return true
  }
  return at=>{
    frame.time=at
    action.sweep(frame,control)
    action.advance(frame,control)
  }
}
