import {chargeMotion} from './assets/arthur-motion.js'
import {chargeDamage,chargePoint} from './arthur.js'
import {arthurPosition} from './arthur-release.js'
import {basicAttacks,nextSwing} from './heroes.js'
import {steerBefore} from './ground-danger.js'
import {shieldTotal} from './kits.js'
import {tickRate,advanceTime} from './match-clock.js'
import {advanceNimbus,copyNimbus,endRecall} from './wukong.js'
import {swingInReach} from './melee.js'
import {attackParts} from './strikes.js'
import {projectSequence} from './team-aid.js'
import {whirlContacts,whirlHits} from './whirl-contacts.js'
import {curtainReady} from './weapons.js'
import {sanctuaryReady} from './sanctuary.js'

// Before the swing, use the same alternating sword track as Match.attack.
// On commitment, whirlContacts reads the actual dash, including its stop.
function strikePath(g,target,ready){
  const u=g.player
  const path={targetAt:at=>arthurPosition(g,target,Math.round((at-g.time)*tickRate))}
  if(ready){
    const {origin,landing,windup:start}=ready
    const action=basicAttacks(u.hero.id)[nextSwing(u,start)]
    const dash={wave:{p:origin,start},to:landing,samples:chargeMotion[action]}
    path.centerAt=at=>at<=start?steerBefore(g,u,at):chargePoint(dash,at)
  }
  return path
}

// The simulation moves Arthur, checks scheduled Whirl visits, then resolves
// the sword. Keep equal-tick contacts in that order. A Shroud consumed by
// Whirl can protect against the sword even though basic attacks bypass it.
export function strikeForecast(g,target,ready,shot,landing,at,point){
  const u=g.player,hits=[]
  let whirl
  if(u.whirls){
    const frames=whirlContacts(g,u,target,target,at-g.time,u,strikePath(g,target,ready))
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
