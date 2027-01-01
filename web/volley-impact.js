import {impactTime} from './match-clock.js'
import {steerBefore,steering} from './ground-steering.js'
import {shroudGuardEnd,endRecall} from './wukong.js'
import {projectSequence} from './team-aid.js'
import {heroSpellHit} from './lane-time.js'
import {farmHits} from './counter-contacts.js'
import {shieldTotal} from './kits.js'
import {curtainReady} from './weapons.js'
import {sanctuaryReady} from './sanctuary.js'

export const activeDread=({u,life,fn},team)=>fn.dread&&u.team===team&&u.life===life&&u.hp&&!u.retired

// Only the opening hit is committed during the windup. A radial arrow
// can still be intercepted and enters the lane and camp guides on release.
export function dreadPulses(g,team,seconds,include){
  const pulses=[]
  for(const [order,job] of g.queue.entries()){
    if(!activeDread(job,team))continue
    const {u,fn:{dread:zone}}=job,at=impactTime(g.time,job.at-g.time)
    if(at>g.time+seconds+1e-8)continue
    const center=steering(g,u,true)?steerBefore(g,u,at):{x:u.x,y:u.y}
    if(include(center,zone.radius,u,u))pulses.push({at,order,u,center,radius:zone.radius,
      power:zone.strike.power(),direction:zone.scatter.direction})
  }
  if(!pulses.length)return
  let next=0
  return {last:pulses.at(-1).at,advance(frame,hit){
    while(next<pulses.length&&pulses[next].at<=frame.time+1e-8){
      const pulse=pulses[next++]
      for(const body of frame.enemies(pulse.u,pulse.radius,pulse.center))hit(pulse,body)
    }
  }}
}

// At point-blank range an entire wave may collide on one tick. After
// a repeat, evaluate identical contacts together. Consume only confirmed
// hits, one at a time, so a KO still exposes the next blocker immediately.
function arrowEvent(g,body,mark,hit,scatter,viewer){
  const v=body.target,sequence=body.sequence??=[]
  const repeat=scatter&&v.hero&&mark.hits.at(-1)?.at===hit.at
  if(repeat){
    if(!body.batch?.length||body.batch.at(-1).hit.at!==hit.at){
      const extra=Array.from({length:12},()=>({...hit}))
      body.batch=projectSequence(g,v,sequence.concat(extra),v,viewer).slice(sequence.length).reverse()
    }
    const event=body.batch.pop()
    if(!event)return
    sequence.push(event.hit)
    mark.hits.push(event.hit)
    return event
  }
  sequence.push(hit)
  mark.hits.push(hit)
  const events=v.hero?projectSequence(g,v,sequence,v,viewer):farmHits(g,v,sequence)
  const event=events.at(-1)
  if(event?.hit===hit)return event
}

// Resolve on private bodies, in impact order. A defeated blocker no
// longer intercepts the arrows behind it, even on the same tick.
export function arrowContact(g,u,body,at,point,power,scatter,viewer=u.team,basic=false){
  return resolveContact(g,u,body,at,point,power,basic?'basic':scatter?'radial':'mark',viewer)
}

export function dreadContact(g,u,body,at,point,power){
  return resolveContact(g,u,body,at,point,power,'dreadHit',u.team)
}

function resolveContact(g,u,body,at,point,power,key,viewer){
  const v=body.target,basic=key==='basic',scatter=key==='radial'
  if(body.saved)return
  const mark=body[key]??={target:v,at,point:{x:body.x,y:body.y},hits:[],count:0,remaining:v.hp,absorbed:0,loss:0}
  if(!basic&&!body.guardEnd&&v.shroud>at&&!(v.invulnerable>at))body.guardEnd=shroudGuardEnd(at)
  if(v.teleportGuards||g.practice?.guard.has(v)){mark.protection='Guarded';return}
  // Forward shots and Dread can spend protection before Burst arrives.
  // Keep one defense timeline but bill damage only to the matching shot.
  const hit={u,at,power,magic:true,spell:!basic,attackPoint:point}
  if(key==='dreadHit')hit.stun=true
  const event=arrowEvent(g,body,mark,hit,scatter,viewer)
  if(!event||event.blocked){
    if(!mark.count)mark.protection??=event?.blocked||'Immune'
    return
  }
  if(event.cleansed)mark.cleansed=true
  mark.count++
  mark.loss+=event.hpLoss
  mark.absorbed=Math.min(shieldTotal(v,g.time),mark.absorbed+Math.max(0,event.damage-event.hpLoss))
  body.hp=mark.remaining=event.hp
  body.recall=0
  mark.protection=mark.loss?null:'Shielded'
  if(!body.hp){
    if(v.hero&&curtainReady(v,at)){
      // The saved hero still screens the rest of the spread.
      body.saved=true
      body.hp=mark.remaining=1
      mark.loss--
      mark.protection='Destiny'
    }else if(v.hero&&sanctuaryReady(v,at))mark.protection='Revive'
    else mark.protection='KO'
  }
  // A hit absorbed by a shield also ends out-of-combat movement.
  return true
}

// Keep the hero's shield and survival timeline separate from the lane
// and camp copies. A live hero may already have a staff mark of its own.
export function screenArrow(g,p,body,at,clock){
  // A released Time Bomb can attach before or after an arrow. Spend
  // shields, spell guards and saves in one timeline through detonation.
  if(clock){
    const hit={u:p.u,at,power:p.damage,magic:true,spell:true,attackPoint:p.u}
    if(heroSpellHit(g,body,hit)&&!body.hp)clock.explode(body,p.scatter?'burst':'volley')
    return
  }
  const v=body.original
  const state=body.arrowState??={target:v,hp:v.hp,x:v.x,y:v.y}
  if(arrowContact(g,p.u,state,at,p.u,p.damage,p.scatter)&&body.nimbus)endRecall(body)
  body.hp=state.hp
}
