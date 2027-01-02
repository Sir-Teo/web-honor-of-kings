import {fork} from './unit.js'
import {caiYanActions} from './assets/cai-yan-actions.js'
import {effectRate,magicDamage} from './effect-values.js'
import {lowestHealth,supportPath} from './song-flow.js'
import {planRecovery,hymnHeal,healingForecast,openingSong} from './recovery.js'
import {targetable} from './targeting.js'
import {advanceTime,healingOrder,tickRate} from './match-clock.js'
import {previewWait} from './skill-buffer.js'
import {steering,steerBefore} from './ground-steering.js'
import {inField} from './nav.js'
import {minionMagicDamage} from './strikes.js'
import {bossMultiplier} from './river-rewards.js'
import {hymnDuration,hymnInterval,hymnRadius,tuneDuration,tuneInterval,tuneRadius,
  noteSpeed,noteRelease,noteRecovery,noteDistance,noteBox,bounceSpeed,bounceRadius,
  repeatLimit,bounceLimit,chainLifetime,wardDuration,passiveDuration,passiveInterval,passivePulses} from './song-timing.js'
import {dist,restore} from './kits.js'
import {contactOrder,unitContact} from './projectiles.js'
import {inSight} from './vision.js'
import {noteTrailLife,sampleNote,launchNote,sampleTrail} from './note-trail.js'
import {prepareShot,releaseShot} from './global-shot.js'

const {hymn,tune,passive,note}=caiYanActions
export const songHeal=(rank,magic)=>magicDamage(hymn.heal,rank,magic)
export const earwormDamage=(rank,magic)=>magicDamage(note.damage,rank,magic)
export const tuneHeal=(rank,magic)=>magicDamage(tune.heal,rank,magic)
export const tuneDefense=(rank,magic)=>magicDamage(tune.defense,rank,magic)
export const repeatRate=note.repeat/10000
export const noteStun=count=>(count?note.repeatStun:note.stun)/1000
export const noteRate=count=>count?repeatRate:1
export {hymnDuration,tuneDuration}

const inRange=(u,a,r)=>a.hp&&a.team===u.team&&dist(u,a)<=r+1e-8
export function tuneTarget(g,u,radius=tuneRadius){
  return lowestHealth(g.heroes.filter(a=>inRange(u,a,radius)))
}

function songOrigin(g,u,slot,n,at){
  if(n===1||!steering(g,u))return u
  if(slot===2)return steerBefore(g,u,at)
  // Hymn's speed boost starts on release, before the final walk.
  const cast=advanceTime(g.time,(n-1)/tickRate)
  const boosted=Object.assign(fork(u),{songEnd:cast+hymnDuration})
  return steerBefore(g,boosted,at,g.time,steerBefore(g,u,cast),n-1)
}

// Both opening pulses run in the queue pass after casting. Even a
// zero-delay job waits one more tick after a buffered release.
export function songAim(g,u,slot){
  if(!u.ranks[slot])return {origin:u,targets:[]}
  const rank=u.ranks[slot]-1,magic=u.magic||0
  const wait=u===g.player?previewWait(g,slot):0
  const n=1+Math.round(wait*tickRate),at=advanceTime(g.time,n/tickRate)
  const steps=[{n,at}],radius=slot===2?tuneRadius:hymnRadius
  const origin=songOrigin(g,u,slot,n,at)
  const eligible=new Map()
  for(const h of g.heroes){
    if(!h.hp||h.team!==u.team||h!==u&&!h.nimbus&&h.recall>g.time&&h.recall<at)continue
    const point=h===u?origin:supportPath(g,h,steps)?.[0]??h
    if(dist(origin,point)<=radius+1e-8)eligible.set(h,point)
  }
  const amount=slot===2?tuneHeal(rank,magic):songHeal(rank,magic)
  const targets=openingSong(g,u,slot,[...eligible.keys()],at,amount,
    step=>step.n===n?origin:songOrigin(g,u,2,step.n,step.at))
  for(const row of targets){
    const {target,amount}=row,point=eligible.get(target)
    if(point.x!==target.x||point.y!==target.y)row.point={x:point.x,y:point.y}
    if(slot===2){
      row.defense=Math.round(tuneDefense(rank,magic))
      row.detail=(amount?'+'+amount+' HP · ':'')+'+'+row.defense+' both defenses on first pulse'
    }
  }
  return {origin,targets}
}

export const songPreview=(g,u,slot)=>songAim(g,u,slot).targets

// Only show remaining opportunities to receive healing. The ward and
// speed effects last half a second longer than the final pulse.
export function alliedSong(g,p){
  if(!p.hp||p.hp>=p.max||p.hero.id===184)return
  const plan=healingForecast(p,g.time,g)
  if(!plan)return
  const rows=[]
  for(const key of ['song','tune']){
    const r=plan.rows.find(row=>row.key===key)
    if(r)rows.push({label:key==='song'?'Hymn':'Tune',left:r.left,amount:Math.round(r.first),
      total:Math.round(r.hp),next:r.next,end:r.end})
  }
  if(rows.length)return rows
}

function heal(g,u,a,amount,song=false){
  const restored=restore(g,a,amount,u)
  if(a.hero&&restored>=1){
    a.healPulse=g.time+.46
    if(song)a.hymnPulse=g.time
  }
}

export const hymnCooldown=passive.cooldown/1000,hymnPassiveDuration=passiveDuration
export const hymnBoost=u=>effectRate(passive.speed,u.level-1)
export {hymnHeal}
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

export const hymnHaste=(u,t)=>u.hymn>t?hymnBoost(u)*(u.hymn-t)/hymnPassiveDuration:0
export function hymnSpeed(u,t){
  return 1+hymnHaste(u,t)+(u.songEnd>t?effectRate(hymn.speed,0):0)
}

// The passive and the active Healing Hymn run on independent clocks.
// The first pulse is due one second after losing HP, the second at expiry.
export function pendingHymn(u,t){
  if(u.hymn>t&&u.hp)return u.healPlans?.find(p=>p.key==='hymn'&&p.life===u.life&&p.until===u.hymn&&p.left)
}

export function triggerHymn(g,u){
  if(u.hymnReady>g.time)return
  u.hymnReady=advanceTime(g.time,hymnCooldown)
  u.hymn=advanceTime(g.time,hymnPassiveDuration)
  const plan=planRecovery(g,u,'hymn',{next:advanceTime(g.time,passiveInterval),left:passivePulses,mana:0})
  for(let j=1;j<=passivePulses;j++)g.later(u,j*passiveInterval,()=>{
    if(plan.until!==u.hymn)return
    plan.left--
    plan.next=u.hymn
    heal(g,u,u,hymnHeal(u))
  })
}

export function notePath(u,start,v){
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

export {earwormChain,earwormTarget,earwormAim} from './note-aim.js'

// Flight and prediction break equal-distance ties in match order. The
// real projectile can discover a unit in fog. The aim guide cannot.
export function nextNote(g,n,from,hidden,point=e=>e){
  const center=point(from)
  let next,gap=Infinity
  for(const a of g.enemies(n.u,bounceRadius+1e-8,center)){
    if(a===from||a.kind==='tower'||a.kind==='base'||a.invulnerable>g.time||
      (n.visits.get(a)||0)>=repeatLimit||hidden?.(a))continue
    const d=dist(point(a),center)
    if(contactOrder(d,gap)<0){next=a;gap=d}
  }
  return next
}

// A protected target can still pass the note on and receive a return
// visit. Check defenses at the damage tick, including on a repeat.
export function noteBodyHealth(g,u,e,hp,power,at,hit){
  if(e.teleportGuards||g.practice?.guard.has(e)){
    hit.protection='Immune'
    return hp
  }
  const raw=power*bossMultiplier(u,e,at)
  const left=Math.max(0,hp-minionMagicDamage(g,u,e,raw,at,hp))
  if(!left)hit.ko=true
  return left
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
    u.songEnd=advanceTime(g.time,hymnDuration)
    const troops=magicDamage(hymn.troops,rank,magic)
    const pulse=u.song={order:healingOrder(g),left:hymnDuration/hymnInterval,amount:songHeal(rank,magic)}
    for(let j=0;j<hymnDuration/hymnInterval;j++)g.later(u,j*hymnInterval,()=>{
      if(u.song!==pulse)return
      pulse.left--
      for(const a of g.units)if((a.hero||a.kind==='minion')&&inRange(u,a,hymnRadius))
        heal(g,u,a,a.hero?pulse.amount:troops,true)
    })
  }else{
    u.tuneEnd=advanceTime(g.time,tuneDuration)
    u.recipient=null
    const pulse=u.tune={order:healingOrder(g),left:tuneDuration/tuneInterval,amount:tuneHeal(rank,magic),
      defense:tuneDefense(rank,magic)}
    for(let j=0;j<tuneDuration/tuneInterval;j++)g.later(u,j*tuneInterval,()=>{
      if(u.tune!==pulse)return
      pulse.left--
      const a=tuneTarget(g,u)
      if(!a)return
      heal(g,u,a,pulse.amount)
      a.ward=pulse.defense
      a.wardEnd=advanceTime(g.time,wardDuration)
      u.tunePulse=g.time
      u.recipient=a
    })
  }
}

function landNote(g,n,e,elapsed,count){
  const rate=noteRate(count)
  if(!n.hit(e,0,noteStun(count),0,false,n.damage*rate))return false
  // Flash at contact, then an 800 ms ring after the 80 ms burst delay.
  const impact=g.effect('earworm',e,e,null,.88,count?1.35:2)
  impact.start=g.time-elapsed
  impact.bounce=n.contacts
  return true
}

function bounce(g,n,e,elapsed,land){
  const count=n.visits.get(e)||0
  if(!land(g,n,e,elapsed,count))return false
  n.x=e.x;n.y=e.y
  n.visits.set(e,count+1)
  if(!n.contacts)n.chainEnd=g.time-elapsed+chainLifetime
  if(++n.contacts>=bounceLimit)return false
  const next=nextNote(g,n,e)
  if(!next)return false
  n.target=next;n.life=next.life;n.legTime=n.remaining=dist(n,next)/bounceSpeed
  // Preserve the change of direction between two fixed simulation ticks.
  if(n.trail&&elapsed>1e-6&&visibleNote(g,n)){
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

export function advanceNote(g,n,elapsed,land=landNote){
  if(!n.target){
    const step=Math.min(n.left,elapsed*noteSpeed)
    const contact=unitContact(g,n,step)
    if(!contact){
      n.x+=n.dx*step;n.y+=n.dy*step;n.left-=step
      return n.left>1e-8&&inField(n)
    }
    elapsed-=contact.distance/noteSpeed
    if(!bounce(g,n,contact.first,elapsed,land))return false
  }
  // Carry unused time into each leg so six hits take the same time at any tick rate.
  while(elapsed>1e-8){
    const e=n.target
    if(!targetable(e,g.time,n.life)||e.returning)return false
    const available=n.chainEnd-(g.time-elapsed)
    if(available<=1e-8)return false
    elapsed-=followNote(n,e,Math.min(elapsed,available))
    if(n.remaining<=1e-8&&!bounce(g,n,e,elapsed,land))return false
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
