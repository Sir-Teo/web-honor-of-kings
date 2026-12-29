import {nextBolt,echoPoint,echoLanding,inLanding} from './millennium-echo.js'
import {impactTime} from './match-clock.js'
import {pulseRoute} from './river-motion.js'
import {projectSpellSequence} from './team-aid.js'
import {shroudGuardEnd} from './wukong.js'

// Recheck priority at each remaining bolt. The landing is a separate
// scan. Only the active cast's queued jobs can produce another contact.
export function risingContacts(g,h,u,until=Infinity,groundAt){
  const cast=u.thunderCast
  if(!cast?.struck||!(u.rising>g.time)||!u.hp||u.retired)return
  const struck=new Set(cast.struck),bodies=new Map(),hits=[]
  const hidden={has:e=>bodies.get(e)?.dead||g.concealed(e,h.team)}
  let first
  function body(e){
    if(!bodies.has(e))bodies.set(e,{
      path:pulseRoute(g,e,e===h?groundAt:undefined),
      guard:e.invulnerable,shroud:e.shroud,hits:[]
    })
    return bodies.get(e)
  }
  function position(e,at){
    if(!e.hero)return e
    const b=body(e)
    if(!b.path.returned(at))return b.path.targetAt(at)
  }
  for(const job of g.queue){
    if(job.u!==u||job.life!==u.life)continue
    const blast=job.fn.echoBlast===cast
    if(!blast&&job.fn.echoBolt!==cast)continue
    const at=impactTime(g.time,job.at-g.time)
    if(at>until+1e-8)continue
    let target=h
    if(blast){
      if(!inLanding(u,h,echoLanding(u),at,echoPoint(h,at,position)))continue
    }else{
      target=nextBolt(g,u,struck,u,hidden,at,position)
      if(!target)continue
      struck.add(target)
      if(!target.hero)continue
    }
    const hit={at,u,power:blast?cast.blast:cast.bolt,magic:true,spell:true,slot:2,source:cast,blast}
    const b=body(target)
    if(target===h)hits.push(hit)
    if(target.teleportGuards||g.practice?.guard.has(target))continue
    if(target!==h){
      // Defeat removes a competitor from later scans, while a block
      // still counts as a visit and does not interrupt movement.
      b.hits.push(hit)
      const result=projectSpellSequence(g,target,b.hits,h.team)
      b.dead=result.health<=0
      if(!result.events.at(-1)?.blocked)b.path.contact(at)
      continue
    }
    if(b.guard>at)continue
    if(b.shroud>at){
      b.shroud=0
      b.guard=shroudGuardEnd(at)
      continue
    }
    b.path.contact(at)
    first??=hit
  }
  return {hits,first}
}
