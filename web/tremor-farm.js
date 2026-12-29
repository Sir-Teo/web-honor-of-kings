import {shroudGuardEnd} from './wukong.js'
import {controlDuration} from './boots.js'
import {enemyDistance} from './targeting.js'
import {tremorPath,tremorPower,tremorSlow} from './lian-po.js'
import {tremorRadius} from './lian-po-timing.js'
import {ramScans} from './ram-assist.js'
import {castOrigin} from './skill-buffer.js'
import {advanceTime,impactTime,tickRate} from './match-clock.js'
import {dist} from './kits.js'

export const activeTremor=({fn,u,life},team)=>fn.tremorFist&&fn.tremorFist.state===u.tremor&&
  u.team===team&&u.hp&&!u.retired&&u.life===life

// Take the remaining fists directly from the live queue. Each samples
// its own moving center and reaches different bodies after prior slows.
export function tremorFrames(g,team,seconds,include){
  if(g.replay)return
  const fields=[],paths=new Map(),end=g.time+seconds+1e-8
  for(const [order,job] of g.queue.entries()){
    if(!activeTremor(job,team))continue
    const {u}=job,{state,i}=job.fn.tremorFist
    const at=impactTime(g.time,job.at-g.time)
    if(at>end||i<state.stage)continue
    if(!paths.has(u)){
      const frames=u.sweepDash&&castOrigin(u,1,g.time)===u.sweepDash.to&&
        ramScans(u.sweepDash,g.time,Math.ceil(seconds*tickRate))
      paths.set(u,tremorPath(g,u,frames))
    }
    const point=paths.get(u)(at)
    if(include(point,tremorRadius,u,u))
      fields.push({u,at,order,point,i,rank:state.rank,launch:i===2?1:0})
  }
  if(!fields.length)return
  return {paths,last:Math.max(...fields.map(f=>f.at)),advance(frame,hit){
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
  if(!g.queue.some(j=>activeTremor(j,team)))return
  const fists=tremorFrames(g,team,seconds,()=>true)
  if(!fists)return
  const frame={enemies:(u,r,p)=>enemyDistance(u,body,p,r,frame.time)>=0?[body]:[]}
  return at=>{
    frame.time=at
    fists.advance(frame,({launch},b)=>{
      if(b.shroud>at){
        b.shroud=0
        b.invulnerable=shroudGuardEnd(at)
        return false
      }
      if(launch&&!(b.indomitable>at))
        b.stun=Math.max(b.stun,advanceTime(at,launch*controlDuration(b,at)))
      return true
    })
  }
}
