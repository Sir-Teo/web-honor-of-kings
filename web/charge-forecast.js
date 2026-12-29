import {meleeRoute} from './support-motion.js'
import {chargeDamage,chargePoint,chargeTrack} from './arthur.js'
import {arthurPosition} from './arthur-release.js'
import {steerBefore} from './ground-danger.js'
import {shieldTotal} from './kits.js'
import {tickRate,advanceTime} from './match-clock.js'
import {coversStrike} from './strike-shapes.js'
import {sweepFrames} from './dash-contacts.js'
import {advanceSupport,advanceNimbus,copyNimbus,endRecall} from './wukong.js'
import {swingInReach} from './melee.js'
import {attackParts} from './strikes.js'
import {projectSequence} from './team-aid.js'
import {whirlContacts,whirlHits} from './whirl-contacts.js'
import {curtainReady} from './weapons.js'
import {sanctuaryReady} from './sanctuary.js'

// The opposing sweep can meet Arthur mid-charge. Only visible contacts
// can change the predicted vault or build Lian Po's damage reduction.
export function chargeExchange(g,target,ready,until){
  const u=g.player,d=target.sweepDash
  if(!d||d.kind!=='advance'&&target.hero?.id!==105||target.life!==d.life||target.action!==d.action||target.stun>advanceTime(g.time,1/tickRate))return
  const start=ready?.windup??g.time
  const dash=ready?chargeTrack(u,ready.origin,ready.landing,start):u.chargeDash
  const earlier=g.heroes.indexOf(target)<g.heroes.indexOf(u)
  const centerAt=at=>{
    if(earlier)at=advanceTime(at,-1/tickRate)
    if(at<=g.time)return u
    if(at<=start)return steerBefore(g,u,at)
    return dash?chargePoint(dash,at):u
  }
  if(d.kind==='advance')return {targetAt:advanceSupport(g,target,false,u,centerAt)}
  return ramExchange(g,target,until,centerAt)
}

export function ramExchange(g,target,until,centerAt){
  const u=g.player,d=target.sweepDash
  if(!d||target.hero?.id!==105||target.life!==d.life||target.action!==d.action)return
  const spirit=[],seen=new Set(d.seen)
  for(const frame of sweepFrames(g.time,target,d)){
    if(frame.at>until)break
    for(const e of g.units){
      if(!e.hp||e.team===target.team||e.retired||seen.has(e)||e.kind==='base'||e.kind==='tower'||
         e.untargetableUntil>frame.at)continue
      if(!coversStrike(frame,frame.origin,frame.v,e===u?centerAt(frame.at):e)||g.concealed(e,u.team))continue
      seen.add(e)
      if(!(e.immune>frame.at||e.shroud>frame.at||e.invulnerable>frame.at))
        spirit.push({u:target,at:frame.at,spiritContact:true})
    }
  }
  if(spirit.length)return {spirit}
}

// Before the swing, use the same alternating sword track as Match.attack.
// On commitment, whirlContacts reads the actual dash, including its stop.
function strikePath(g,target,ready,exchange){
  const u=g.player
  const dash=exchange?.targetAt??meleeRoute(g,target)
  const path={targetAt:dash??(at=>arthurPosition(g,target,Math.round((at-g.time)*tickRate)))}
  if(ready){
    const {origin,landing,windup:start}=ready
    const dash=chargeTrack(u,origin,landing,start)
    path.centerAt=at=>at<=start?steerBefore(g,u,at):chargePoint(dash,at)
  }
  return path
}

// The simulation moves Arthur, checks scheduled Whirl visits, then resolves
// the sword. Keep equal-tick contacts in that order. A Shroud consumed by
// Whirl can protect against the sword even though basic attacks bypass it.
export function strikeForecast(g,target,ready,shot,landing,at,point){
  const u=g.player,hits=[]
  const exchange=chargeExchange(g,target,ready,at)
  if(exchange?.targetAt)point=exchange.targetAt(at)
  if(exchange?.spirit)hits.push(...exchange.spirit)
  let whirl
  if(u.whirls){
    const frames=whirlContacts(g,u,target,target,at-g.time,u,strikePath(g,target,ready,exchange))
    whirl=frames[0]
    for(const frame of frames)whirlHits(frame,target,hit=>hits.push(hit))
  }
  // An absorbed Whirl still stops Nimbus, but a blocked visit does
  // not. Keep the last open step for an interruption above terrain.
  if(target.nimbus&&whirl){
    const contact=projectSequence(g,target,hits).find(e=>!e.blocked)
    if(contact){
      const rider={x:target.x,y:target.y}
      copyNimbus(rider,target)
      const n=Math.round((contact.hit.at-g.time)*tickRate)
      for(let i=1;i<n;i++)advanceNimbus(rider,advanceTime(g.time,i/tickRate))
      endRecall(rider)
      point={x:rider.x,y:rider.y}
    }
  }
  const miss=!swingInReach(shot??{reach:u.range},landing,point)
  // Silence checks immunity after the sword and weapon effects. Breaking
  // Angela's beam shield on any of those hits can remove its protection.
  const source=shot??{valiant:true}
  if(!miss&&!(target.immune>at)){
    attackParts({time:at},u,target,target.hp,(power,magic,secondary)=>{
      if(power)hits.push({u,at,source,power,magic,secondary,melee:!secondary,silence:true,attackPoint:landing})
    },()=>true,()=>{},{weapon:!shot||!!shot.roll,powerOverride:shot?.damage??chargeDamage(u)})
  }
  let remaining=target.hp,absorbed=0,loss=0,spinDamage=0,strikeDamage=0
  let control=false,blocked,finish,whirlFinish,stop
  for(const e of projectSequence(g,target,hits)){
    const sword=e.hit.source===source
    if(e.blocked){
      if(sword||e.blocked==='Recall')blocked=e.blocked
      continue
    }
    if(sword){
      control=!!e.controlImmune
      strikeDamage+=e.damage
    }else spinDamage+=e.damage
    remaining=e.hp
    absorbed+=Math.max(0,e.damage-e.hpLoss)
    loss+=e.hpLoss
    if(!remaining){
      if(curtainReady(target,e.hit.at)){
        remaining=1
        loss--
        finish='Destiny'
      }else finish=sanctuaryReady(target,e.hit.at)?'Revive':'KO'
      if(!sword){
        finish='Whirl '+finish
        whirlFinish=e.hit.at
        // The next movement tick loses the target. Destiny keeps the
        // original life and lets the dash finish through immunity.
        if(!remaining)stop=e.hit.attackPoint
      }
      break
    }
  }
  const combined=spinDamage>0&&strikeDamage>0
  const onlyWhirl=spinDamage>0&&!strikeDamage
  absorbed=Math.min(shieldTotal(target,g.time),absorbed)
  return {point,miss,whirl,combined,onlyWhirl,remaining,absorbed,loss,control,blocked,finish,whirlFinish,stop}
}
