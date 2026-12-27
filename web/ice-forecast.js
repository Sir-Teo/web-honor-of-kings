import {blastPreview} from './blast-aim.js'
import {groundPoint} from './area-aim.js'
import {shape} from './aim.js'
import {enemyDistance} from './targeting.js'
import {iceContact,iceRelease} from './zhaojun-timing.js'
import {freezeDuration,frostDamage,iceBurstPower,iceBurstRadius,willBurst} from './zhaojun.js'
import {controlDuration} from './boots.js'
import {impactTime,advanceTime,impactCountdown,tickRate} from './match-clock.js'
import {projectSequence} from './team-aid.js'
import {curtainReady} from './weapons.js'
import {sanctuaryReady} from './sanctuary.js'

function prison(u,v,at,power){
  return {u,at,power,spell:true,magic:true,chill:true,stun:true,freeze:freezeDuration*controlDuration(v,at)}
}

// During a combo, spend the earlier prison against the same defenses.
// Only show HP lost to the skill being aimed. On a tie Shattered Ice
// resolves in advanceIce, before queued prison, burst and storm contacts.
function forecast(g,u,v,slot,hits){
  if(v.teleportGuards||g.practice?.guard.has(v))return {protection:'Immune'}
  const end=hits.at(-1).at
  if(slot!==1)for(const w of g.warnings){
    if(w.kind!=='prison'||w.strike?.u!==u||w.strike.life!==u.life||w.at<=g.time+1e-8)continue
    const at=impactTime(g.time,w.at-g.time)
    if(enemyDistance(u,v,w,w.radius,at,groundPoint(g,v,at-g.time))<0)continue
    if(at<end||slot===2&&at===end)
      hits.unshift({...prison(u,v,at,w.strike.power()),pending:true})
  }
  let hpLoss=0,freeze=0,cleansed=false,burst=false,storm=false,blocked
  for(const event of projectSequence(g,v,hits)){
    const {hit}=event
    if(hit.pending){
      if(event.blocked==='Recall')return {protection:'Recall'}
      if(event.hp===0)return {protection:'Prison first'}
      continue
    }
    if(event.blocked){blocked=event.blocked;continue}
    hpLoss+=event.hpLoss
    if(hit.burst)burst=true
    else if(slot===2)storm=true
    if(!event.hp){
      if(curtainReady(v,hit.at))return {protection:'Destiny'}
      if(sanctuaryReady(v,hit.at))return {protection:'Revive'}
      return {hpLoss,burst,storm,lethal:true}
    }
    freeze=event.freeze||0
    cleansed=event.cleansed
  }
  const protection=hpLoss?undefined:blocked||'Shielded'
  return {hpLoss,burst,storm,freeze,cleansed,protection}
}

// During the draw the spell can still be stopped. After release use
// the live warning or field instead, including its original damage.
function pendingIce(g){
  const {player:u,input:i,time:t}=g,cast=u.iceCast
  if(i.preview||i.aiming||i.bufferedSkill)return
  const next=advanceTime(t,1/tickRate)
  if(cast&&cast.life===u.life&&!(u.stun>next||u.silence>next||u.moonUntil>next)){
    const {slot,center,power}=cast
    const at=impactTime(t,u.shotReady-t+iceContact[slot]-iceRelease[slot])
    return {slot,center,power,at,origin:u,release:u.shotReady,drawing:true}
  }
  let pending
  for(const w of g.warnings){
    if(w.kind!=='prison'||w.strike?.u!==u||w.strike.life!==u.life||w.at<=t+1e-8)continue
    if(!pending||w.at<pending.at)pending={slot:1,center:w,power:w.strike.power(),at:impactTime(t,w.at-t)}
  }
  for(const f of g.pulseFields){
    if(f.u!==u||f.life!==u.life||f.slot!==2||f.next||f.times[0]<=t+1e-8)continue
    if(!pending||f.times[0]<pending.at)pending={slot:2,center:f,power:f.power,at:f.times[0]}
  }
  return pending
}

// Only the opening storm scan belongs in the estimate. Once the shield
// bursts, its damage is already reflected in the live health bars.
export function iceGuide(g,hidden,preview=blastPreview(g)){
  const {player:u,input:i,time:t}=g
  if(u.hero.id!==152||!u.hp||g.replay||g.botPlayer||g.winner!=null||i.cancel||i.castError)return
  const plan=preview||pendingIce(g)
  if(!plan)return
  const {slot,center,at,origin,wait=0}=plan,delay=at-t
  const radius=shape(u.hero,slot).width
  const power=plan.power??frostDamage(u.ranks[slot]-1,u.magic||0,slot)
  const release=plan.release??impactTime(t,wait+iceRelease[slot])
  const burst=slot===2&&origin&&willBurst(u,t,release)
  const contacts=[],trails=[]
  for(const v of g.heroes){
    if(!v.hp||v.team===u.team||hidden.has(v))continue
    const hits=[]
    if(burst&&enemyDistance(u,v,origin,iceBurstRadius,release,groundPoint(g,v,release-t))>=0)
      hits.push({u,at:release,power:iceBurstPower(u),magic:true,chill:true,burst:true})
    const point=groundPoint(g,v,delay)
    const inside=enemyDistance(u,v,center,radius,at,point)>=0
    if(point!==v&&(inside||v===i.castTarget||Math.hypot(v.x-center.x,v.y-center.y)<=radius))
      trails.push({target:v,p:point,inside})
    if(inside)hits.push(slot===1?prison(u,v,at,power):{u,at,power,magic:true,chill:true,spell:true})
    if(hits.length)contacts.push({target:v,slot,delay,inside,...forecast(g,u,v,slot,hits)})
  }
  const timer=impactCountdown(at,t)
  const hint=slot===0?'Ice '+timer:slot===1?'Prison '+timer:
    (burst?'Burst '+impactCountdown(release,t)+' · ':'')+'Storm '+timer
  const description=[hint,...contacts.map(h=>h.target.hero.name+' · '+iceCaption(h))].join(' · ')
  return {slot,center,radius,drawing:plan.drawing,contacts,trails,hint,description}
}

export function icePreview(g,hidden){
  return iceGuide(g,hidden)?.contacts
}

export function iceCaption({slot,delay,hpLoss,burst,storm,protection,freeze,cleansed,lethal}){
  const result=protection||(lethal?'KO':'−'+Math.round(hpLoss)+' HP')
  if(protection&&protection!=='Shielded')return result
  let detail
  if(slot===2)detail=burst?storm?'Burst + 1st':'Burst':'1st hit'
  else if(slot===1&&!lethal)detail=freeze?'Freeze '+freeze.toFixed(1)+'s':cleansed?'Cleanse':'Resist'
  else detail=impactCountdown(delay??iceContact[slot],0)
  return detail+' · '+result
}
