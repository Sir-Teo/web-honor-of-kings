import {inField} from './nav.js'
import {targetable} from './targeting.js'
import {hymnDuration,hymnInterval,hymnRadius,tuneDuration,tuneInterval,tuneRadius,
  noteSpeed,noteRelease,noteRecovery,noteDistance,noteBox,bounceSpeed,bounceRadius,
  repeatLimit,bounceLimit,chainLifetime} from './song-timing.js'
import {dist,restore} from './kits.js'
import {unitContact} from './projectiles.js'
import {inSight} from './vision.js'
import {noteTrailLife,sampleNote,launchNote,sampleTrail} from './note-trail.js'
import {prepareShot,releaseShot} from './global-shot.js'

export const songHeal=(rank,magic)=>60+rank*12+.2*magic
export const earwormDamage=(rank,magic)=>270+rank*54+.48*magic
export const tuneHeal=(rank,magic)=>90+rank*45+.45*magic
export const tuneDefense=(rank,magic)=>200+rank*100+.3*magic
export const repeatRate=.25
export {hymnDuration,tuneDuration}

const inRange=(u,a,r)=>a.hp&&a.team===u.team&&dist(u,a)<=r+1e-8
export function tuneTarget(g,u,radius=tuneRadius){
  let best
  for(const a of g.heroes)if(inRange(u,a,radius)&&(!best||a.hp/a.max<best.hp/best.max))best=a
  return best
}

function heal(g,u,a,amount,song=false){
  const restored=restore(g,a,amount,u)
  if(a.hero&&restored>=1){
    a.healPulse=g.time+.46
    if(song)a.hymnPulse=g.time
  }
}

export const hymnBoost=u=>.35+.025*(u.level-1)
export const hymnHeal=u=>250+20*(u.level-1)+.5*(u.magic||0)
export function songStats(u,t){
  const rows=[]
  function count(name,pulse){
    const {left,amount}=pulse
    const value=left?`${left} × ${Math.round(amount)} HP`:'All pulses sent'
    rows.push([name,value])
  }
  if(u.songEnd>t&&u.song)count('Healing Hymn',u.song)
  if(u.tuneEnd>t&&u.tune){
    count('Tune of Tranquility',u.tune)
    const ally=u.recipient
    if(ally?.hp&&ally.wardEnd>t)rows.push(['Protected',`${ally===u?'Self':ally.hero.name} · +${Math.round(ally.ward)} both defenses`])
  }
  return rows
}

export function hymnSpeed(u,t){
  const passive=u.hymn>t?hymnBoost(u)*(u.hymn-t)/2:0
  return 1+passive+(u.songEnd>t?.4:0)
}

export function triggerHymn(g,u){
  if(u.hymnReady>g.time)return
  u.hymnReady=g.time+10
  u.hymn=g.time+2
  for(const delay of [1,2])g.later(u,delay,()=>heal(g,u,u,hymnHeal(u)))
}

function notePath(u,start,v){
  const length=Math.hypot(v.x,v.y)
  return {...start,u,dx:length?v.x/length:1,dy:length?v.y/length:0,
    left:noteDistance,width:noteBox.radius,front:noteBox.front}
}

function followNote(n,e,elapsed){
  const duration=dist(n,e)/bounceSpeed,step=Math.min(duration,elapsed)
  const fraction=duration?step/duration:1
  n.x+=(e.x-n.x)*fraction
  n.y+=(e.y-n.y)*fraction
  n.remaining=duration-step
  return step
}

export function earwormTarget(g,u,v){
  const n=notePath(u,{x:u.x,y:u.y},v)
  return unitContact(g,n,n.left,e=>g.concealed(e,u.team))?.first
}

// Extrapolate one partial step on a display copy. Only contacts already
// visible to this player can shorten the segment before the next tick.
export function noteFrame(g,n,dt,hidden){
  if(n.target){
    const e=n.target
    if(hidden?.has(e)||!targetable(e,g.time,n.life)||e.returning)return
    followNote(n,e,dt)
  }else{
    const step=Math.min(n.left,noteSpeed*dt)
    const distance=unitContact(g,n,step,e=>hidden?.has(e))?.distance??step
    n.x+=n.dx*distance
    n.y+=n.dy*distance
  }
}

const visibleNote=(g,n)=>n.u.team===g.player.team||inSight(g,n,g.player.team)
function traceNote(g,n){
  if(visibleNote(g,n))sampleNote(n.trail,g.time,n)
  else n.trail.length=0
}

export function castSong(g,u,i,{start,v,hit}){
  const rank=u.ranks[i]-1,magic=u.magic||0
  if(i===1){
    u.busy=g.time+noteRecovery
    g.notes.push(prepareShot(g,{...notePath(u,start,v),hit,trail:[],
      visits:new Map(),contacts:0,damage:earwormDamage(rank,magic)},noteRelease))
    return
  }
  if(!i){
    u.songEnd=g.time+hymnDuration
    const pulse=u.song={left:hymnDuration/hymnInterval,amount:songHeal(rank,magic)}
    for(let j=0;j<hymnDuration/hymnInterval;j++)g.later(u,j*hymnInterval,()=>{
      if(u.song!==pulse)return
      pulse.left--
      for(const a of g.units)if((a.hero||a.kind==='minion')&&inRange(u,a,hymnRadius))
        heal(g,u,a,pulse.amount*(a.hero?1:.5),true)
    })
  }else{
    u.tuneEnd=g.time+tuneDuration
    u.recipient=null
    const pulse=u.tune={left:tuneDuration/tuneInterval,amount:tuneHeal(rank,magic)}
    for(let j=0;j<tuneDuration/tuneInterval;j++)g.later(u,j*tuneInterval,()=>{
      if(u.tune!==pulse)return
      pulse.left--
      const a=tuneTarget(g,u)
      if(!a)return
      heal(g,u,a,pulse.amount)
      a.ward=tuneDefense(rank,magic)
      a.wardEnd=g.time+tuneInterval
      u.tunePulse=g.time
      u.recipient=a
    })
  }
}

const candidates=(g,n,r)=>g.enemies(n.u,r,n).filter(e=>e.kind!=='tower'&&e.kind!=='base')
function bounce(g,n,e,elapsed){
  const count=n.visits.get(e)||0
  const rate=count?repeatRate:1
  if(!n.hit(e,0,.75*rate,0,false,n.damage*rate))return false
  // Flash at contact, then an 800 ms ring after the 80 ms burst delay.
  const impact=g.effect('earworm',e,e,null,.88,count?1.35:2)
  impact.start=g.time-elapsed
  impact.bounce=n.contacts
  n.x=e.x;n.y=e.y
  n.visits.set(e,count+1)
  if(!n.contacts)n.chainEnd=impact.start+chainLifetime
  if(++n.contacts>=bounceLimit)return false
  const next=candidates(g,n,bounceRadius).filter(a=>a!==e&&!(a.invulnerable>g.time)&&(n.visits.get(a)||0)<repeatLimit)
    .sort((a,b)=>dist(a,n)-dist(b,n))[0]
  if(!next)return false
  n.target=next;n.life=next.life;n.legTime=n.remaining=dist(n,next)/bounceSpeed
  // Preserve the change of direction between two fixed simulation ticks.
  if(elapsed>1e-6&&visibleNote(g,n)){
    n.corner={t:g.time-elapsed,x:e.x,y:1.4,z:e.y}
    sampleTrail(n.trail,n.corner.t,n.corner)
  }else n.corner=null
  return true
}

export function advanceNotes(g,dt){
  if(g.noteTails.length)g.noteTails=g.noteTails.filter(({trail})=>g.time-trail.at(-1).t<noteTrailLife)
  if(!g.notes.length)return
  g.notes=g.notes.filter(n=>{
    let elapsed=dt
    if(n.drawing){
      elapsed=releaseShot(g,n,dt)
      if(elapsed===null)return false
      if(n.drawing)return true
      n.origin={x:n.x,y:n.y}
      n.start=n.release
      if(visibleNote(g,n))launchNote(n.trail,n)
    }
    const flying=advanceNote(g,n,elapsed)
    traceNote(g,n)
    if(!flying&&n.trail.length>1){
      const {u,trail,start,origin,dx,dy,release}=n
      g.noteTails.push({u,trail,start,origin,dx,dy,release})
    }
    return flying
  })
}

function advanceNote(g,n,elapsed){
  if(!n.target){
    const step=Math.min(n.left,elapsed*noteSpeed)
    const contact=unitContact(g,n,step)
    if(!contact){
      n.x+=n.dx*step;n.y+=n.dy*step;n.left-=step
      return n.left>1e-8&&inField(n)
    }
    elapsed-=contact.distance/noteSpeed
    if(!bounce(g,n,contact.first,elapsed))return false
  }
  // Carry unused time into each leg so six hits take the same time at any tick rate.
  while(elapsed>1e-8){
    const e=n.target
    if(!targetable(e,g.time,n.life)||e.returning)return false
    const available=n.chainEnd-(g.time-elapsed)
    if(available<=1e-8)return false
    elapsed-=followNote(n,e,Math.min(elapsed,available))
    if(n.remaining<=1e-8&&!bounce(g,n,e,elapsed))return false
  }
  return g.time<n.chainEnd-1e-8
}

export function supportTeam(g,u){
  const a=tuneTarget(g,u)
  if(!a)return false
  if(a.hp<a.max*.5&&g.cast(u,2))return true
  const nearby=tuneTarget(g,u,hymnRadius)
  return !!nearby&&nearby.hp<nearby.max*.8&&g.cast(u,0)
}
