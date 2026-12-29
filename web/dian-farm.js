import {controlDuration} from './boots.js'
import {cleaveRadius,dianPoint,leapDepth,leapWidth,stompRadius} from './dian-motion.js'
import {furyDamage,inLeapArea} from './dian-wei.js'
import {steerBefore,steeringInput} from './ground-steering.js'
import {advanceTime,impactTime} from './match-clock.js'

export const activeDian=({fn,u,life},team)=>fn.field?.kind==='dian'&&
  u.team===team&&u.hp&&!u.retired&&u.life===life

function dianPath(g,u){
  const dash=u.dianMotion
  const walk=u===g.player&&!g.botPlayer&&steeringInput(g)
  return at=>{
    if(dash&&at<=dash.until+1e-8)return dianPoint(dash,at)
    const origin=dash?.end??u
    return walk?steerBefore(g,u,at,dash?.until??g.time,origin):origin
  }
}

// Outburst follows the caster through the first scan, then stays put.
// Leap of Fury commits the rectangle at cast, before the backstep.
export function dianFields(g,team,seconds,include){
  if(g.replay)return
  const fields=[],paths=new Map(),end=g.time+seconds+1e-8
  for(const [order,job] of g.queue.entries()){
    if(!activeDian(job,team))continue
    const {u}=job,source=job.fn.field,{area,until,power,rate,roll,lock}=source
    const at=impactTime(g.time,job.at-g.time)
    if(at>end||at+1e-8>=until)continue
    const cleave=source.slot===0,shot=lock?.cleave?.shot
    // The charge loses the marked target on the first interrupted
    // movement tick, even if the stun expires before release.
    if(lock&&(!shot?.v||lock.lostTarget||u.stun>impactTime(g.time,0)||
      !shot.v.hp||shot.v.life!==shot.life||g.concealed(shot.v,u.team)))continue
    if(!paths.has(u))paths.set(u,dianPath(g,u))
    const path=paths.get(u),center=source.center||area?.center||path(at)
    const radius=(cleave?cleaveRadius:area?Math.hypot(leapDepth,leapWidth):stompRadius)+1e-8
    if(!include(center,radius,u,source.center||u))continue
    fields.push({u,area,power,rate,order,at,until,path,center,radius,cleave,roll,lock:shot?.v,seen:new Set(source.seen)})
  }
  if(!fields.length)return
  const queued=[],furious=new Set(),last=Math.min(end,Math.max(...fields.map(f=>f.until)))
  return {last,paths,advance(frame,hit,bodies){
    const at=frame.time
    for(const f of fields){
      if(f.cancelled||at<f.at-1e-8||at+1e-8>=f.until)continue
      if(f.lock){
        const target=bodies.get(f.lock)??f.lock
        f.lock=null
        if(!target.hp){f.cancelled=true;continue}
      }
      const {u,area,power,order,seen}=f,point=f.path(at)
      for(const b of frame.enemies(u,f.radius,f.center)){
        const actor=b.original??b
        if(seen.has(actor))continue
        if(f.cleave){
          seen.add(actor)
          queued.push({f,b,point})
          continue
        }
        // Winds skips the stomp's scan. A blocked ability consumes its
        // visit, and cannot grant Fury or its follow-up true damage.
        if(area?!inLeapArea(area,b):b.immune>at)continue
        seen.add(actor)
        if(b.invulnerable>at)continue
        const event={u,at,order,point,power,pure:!!area,name:area?'Leap of Fury':'Outburst'}
        if(!hit(event,b))continue
        if(area)furious.add(u)
        else if(b.hp&&(u.fury>at||furious.has(u)))
          hit({...event,power:furyDamage(b),pure:true,secondary:true,name:'Fury'},b)
        if(b.hp&&!(b.indomitable>at)){
          b.dianRate=f.rate
          b.dianSlow=advanceTime(at,(area?3:2)*controlDuration(b,at))
        }
      }
    }
  },cleaves(frame,hit){
    // The queue registers one basic per body. Resolve them only after
    // existing shots. Shroud never blocks a basic attack.
    const at=frame.time
    for(const {f,b,point} of queued){
      if(!b.hp||b.untargetableUntil>at||b.invulnerable>at||b.immune>at)continue
      const {u,power,order,roll}=f
      const fury=u.fury>at||furious.has(u)?furyDamage(b):0
      if(hit({u,at,point,power,order,roll,fury},b))f.roll=null
    }
    queued.length=0
  }}
}
