import {halberdLandingPoint,rimRecovery} from './lu-bu.js'
import {thunderPoint} from './devara-motion.js'
import {flameDamage,burnPerStack} from './angela.js'
import {barrageHits} from './barrage-contacts.js'
import {thunderDamage,thunderContact,judgmentStun} from './devara.js'
import {projectCast,projectSequence,projectSpellSequence} from './team-aid.js'
import {sunRelease,sunSpeed,sunDamage,sunStun} from './hou-yi.js'
import {rocketDamage} from './luban.js'
import {rocketWindup,rocketContact} from './projectiles.js'
import {controlDuration} from './boots.js'
import {curtainReady} from './weapons.js'
import {sanctuaryReady} from './sanctuary.js'
import {impactTime} from './match-clock.js'
import {dodgesMeteor} from './meteor-contacts.js'
import {meteorHit,stormRelease} from './qiao-timing.js'
import {dajiForecast} from './heart-forecast.js'
import {stormContacts} from './meteor-aim.js'
import {qiaoDamage} from './xiao-qiao.js'

// The outward and return contacts can share a tick or be far enough
// apart for a shield to expire. Preserve blocked contacts for Shroud.
export function fanForecast(g,v,entry){
  const {hits}=entry
  const landed=hits.filter(hit=>!hit.blocked)
  const first=landed[0]?.at
  if(!first||v.teleportGuards||g.practice?.guard.has(v))
    return {count:0,protection:entry.guard?'Shroud':'Immune'}
  if(v.recall>g.time&&v.recall<first-1e-8)return {count:0,protection:'Recall'}
  const {hpLoss,last,health,curtainUntil}=projectSpellSequence(g,v,hits)
  const count=landed.length
  const pass=count>1?'Both':landed[0].back?'Return':'Out'
  if(health&&curtainUntil)return {count,pass,protection:'Destiny'}
  if(!hpLoss)return {count,pass,protection:'Shielded'}
  if(health)return {count,pass,hpLoss}
  if(sanctuaryReady(v,last))return {count,pass,protection:'Revive'}
  return {count,pass,hpLoss,lethal:true}
}

export function fanCaption({pass,hpLoss,protection,lethal}){
  const outcome=protection||(lethal?'KO':'−'+Math.round(hpLoss)+' HP')
  return pass?pass+' · '+outcome:outcome
}

// Keep all five lanes in one cast group for reduced repeat damage.
// A blocked lane still consumes Shroud before later contacts are tried.
export function barrageForecast(g,u,v,times,draw){
  return flameForecast(g,u,v,times,0,draw)
}

export function brillianceForecast(g,u,v,times,draw){
  return flameForecast(g,u,v,times,2,draw)
}

// Only the barrage reduces repeat damage. The vortex keeps full power
// on each pulse and can trigger a stun barrier on its direct hit.
export function cinderForecast(g,u,v,hits,draw){
  return flameForecast(g,u,v,hits.times,1,draw,hits.stun)
}

function flameForecast(g,u,v,times,slot,draw,stun=false){
  if(v.teleportGuards||g.practice?.guard.has(v))return {count:0,protection:'Immune'}
  const {first,blocked}=barrageHits(v,times)
  if(first==null)return {count:0,protection:blocked?'Shroud':'Immune'}
  if(v.recall>g.time&&v.recall<first-1e-8)return {count:0,protection:'Recall'}
  const shot={burn:draw?.burn??burnPerStack(u),struck:slot?null:new Set()}
  const power=draw?.power??flameDamage(u,slot)
  const hits=times.filter(at=>!(v.invulnerable>at||v.untargetableUntil>at))
    .map(at=>({at,u,shot,power,magic:true,spell:true,stun:stun&&at===first}))
  // Count actual contacts through the first lethal hit, including a
  // same-tick volley. A later pulse can outlast Destiny's protection.
  const {hpLoss,last,health,events,curtainUntil}=projectSpellSequence(g,v,hits)
  const count=events.filter(e=>!e.blocked).length
  if(health&&curtainUntil)return {count,hpLoss,protection:'Destiny'}
  if(!hpLoss)return {count,hpLoss,protection:'Shielded'}
  if(health)return {count,hpLoss}
  if(sanctuaryReady(v,last))return {count,hpLoss,protection:'Revive'}
  return {count,hpLoss,lethal:true}
}

export function barrageCaption({count,hpLoss,protection,lethal}){
  const outcome=protection||(lethal?'KO':'−'+Math.round(hpLoss)+' HP')
  return count?count+(count===1?' hit':' hits')+' · '+outcome:outcome
}

// Only a surviving hero can intercept the dagger. A spent Shroud
// can still guard it briefly. Attribute only the second loss to Sling.
export function slingFollowup(g,u,v,strike,at,power,attackPoint){
  if(v.teleportGuards||g.practice?.guard.has(v))return {protection:'Immune'}
  const dagger={u,at,power,attackPoint,slot:1,spell:true,requiresContact:true}
  const events=projectSequence(g,v,[strike,dagger])
  const first=events.find(e=>e.hit===strike)
  if(first?.hp===0)return curtainReady(v,strike.at)?{protection:'Immune'}:undefined
  const last=events.find(e=>e.hit===dagger)
  if(!last)return {protection:'Physical'}
  if(last.blocked)return {protection:last.blocked}
  return spellResult(v,at,last.hpLoss,last.hp)
}

// Only visible contacts feed the overlay. Use the snapshotted power
// during the draw, even if a purchase changes the next cast's stats.
export function piercingForecast(g,u,contact){
  if(contact.followup)return contact.followup
  if(contact.sling&&contact.target.immune>contact.at)return {protection:'Physical'}
  if(contact.magic)return dajiForecast(g,u,contact.target,0,contact)
  return spellForecast(g,u,contact)
}

// A preview is conditional on selection. In a group only one hero is
// chosen for each fall. Selection and impact are separate scheduled ticks.
export function firstMeteor(g,u,target,search=impactTime(g.time,stormRelease),contacts=stormContacts(g,u)){
  const at=impactTime(search,meteorHit)
  if(dodgesMeteor(target,g.time,at))return {protection:'Takeoff dodge'}
  if(target.teleportGuards||g.practice?.guard.has(target))return {protection:'Immune'}
  const strike={u,at,power:qiaoDamage(u,2),meteorLock:search,magic:true,spell:true}
  const hits=contacts(target,at,true)
  const {events,curtainUntil}=projectSpellSequence(g,target,[...hits,strike])
  const last=events.at(-1)
  if(last?.blocked==='Recall')return {protection:'Recall'}
  if(last?.hit!==strike)return {protection:'Earlier KO'}
  if(last.blocked)return {protection:last.blocked}
  if(curtainUntil>at)return {protection:'Destiny'}
  return spellResult(target,at,last.hpLoss,last.hp)
}

function spellForecast(g,u,contact){
  const {target:v,at,recalling,power,magic}=contact
  if(recalling)return {protection:'Recall'}
  if(v.invulnerable>at||v.untargetableUntil>at||v.teleportGuards||g.practice?.guard.has(v))
    return {protection:'Immune'}
  if(v.shroud>at)return {protection:'Shroud'}
  if(!magic&&v.immune>at)return {protection:'Physical'}
  const {hpLoss,health}=projectCast(g,v,[{at,u,power,magic,spell:true,attackPoint:contact.attackPoint}])
  return spellResult(v,at,hpLoss,health)
}

function spellResult(v,at,hpLoss,health){
  if(!hpLoss)return {protection:'Shielded'}
  if(health)return {hpLoss}
  if(curtainReady(v,at))return {protection:'Destiny'}
  if(sanctuaryReady(v,at))return {protection:'Revive'}
  return {hpLoss,lethal:true}
}

export function piercingCaption(contact,hit,t){
  if(hit.protection)return contact.sling?'Sling · '+hit.protection:hit.protection
  const outcome=hit.lethal?'KO':'−'+Math.round(hit.hpLoss)+' HP'
  if(contact.sling)return 'Sling · '+(contact.at-t).toFixed(2)+'s · '+outcome
  const detail=contact.magic?(contact.at-t).toFixed(2)+'s':Math.round(100*contact.scale)+'%'
  return detail+' · '+outcome
}

export function shotArrival(t,rocket,distance){
  const wait=rocket?rocketWindup+rocketContact(null,distance):sunRelease+distance/sunSpeed
  return impactTime(t,wait)
}

// Distance is travel to first box contact, not center-to-center distance.
export function shotForecast(g,u,v,distance,arrival,splash=false,prior){
  const rocket=u.hero.id===112,rank=u.ranks[rocket?1:2]-1
  if(rank<0||!v.hp)return
  const at=arrival??shotArrival(g.time,rocket,distance)
  const result={at,delay:at-g.time,stun:0,remaining:v.hp,lethal:false}
  if(v.teleportGuards||g.practice?.guard.has(v))return {...result,protection:'Immune'}
  const bonus=u.bonus?.attack||0
  const power=rocket?rocketDamage(rank,bonus):sunDamage(rank,bonus)
  const stun=!rocket&&!splash?sunStun(distance)*controlDuration(v,at):0
  const shot=rocket?{kind:'rocket',rank}:null
  const strike={u,at,power,spell:true,shot,stun}
  const events=projectSequence(g,v,prior?.length?[...prior,strike]:[strike])
  const hit=events.at(-1)
  if(hit.blocked==='Recall')return {...result,recalling:true}
  if(hit.blocked)return {...result,protection:hit.blocked}
  result.remaining=hit.hp
  if(!result.remaining){
    if(curtainReady(v,at)){
      result.remaining=1
      result.protection='Destiny'
    }else if(sanctuaryReady(v,at))result.protection='Revive'
    else result.lethal=true
  }else if(!hit.hpLoss)result.protection=v.immune>at&&(!rocket||hit.hp===v.max)?'Physical':'Shielded'
  // An earlier projectile can break Angela's beam shield. Resolve
  // control immunity at this contact, after the earlier hits.
  if(result.remaining&&!hit.cleansed&&!hit.controlImmune)result.stun=stun
  // An ordinary shield absorbs damage after contact breaks the channel.
  // Winds stops the physical hit, but a stun or missing-HP magic can
  // still land. Never credit this shot for an earlier interruption.
  if(v.recall>g.time&&result.remaining&&hit.hit===strike&&
      (!(v.immune>at)||result.stun||rocket&&hit.damage>0)&&
      !events.some(e=>e!==hit&&!e.blocked&&(e.damage>0||e.hit.stun&&!e.controlImmune&&!e.cleansed)))
    result.breaksRecall=true
  return result
}

export function shotCaption(hit,stunDecimals=2){
  if(hit.recalling)return 'Recall before impact · '+hit.delay.toFixed(1)+'s'
  const outcome=hit.protection||(hit.lethal?'KO':Math.ceil(hit.remaining)+' HP')
  const stun=hit.stun?' · '+Number(hit.stun.toFixed(stunDecimals))+'s stun':''
  return 'Hit in '+hit.delay.toFixed(1)+'s · '+outcome+stun+(hit.breaksRecall?' · Stops Recall':'')+(hit.landing?' · Landing':'')
}

function judgmentHit(g,u,v,at){
  const result={at,delay:at-g.time,stun:0,remaining:v.hp,lethal:false}
  if(v.teleportGuards||g.practice?.guard.has(v))return {...result,protection:'Immune'}
  const dash=thunderContact(g,u,v)
  const blast={at,u,power:thunderDamage(u,1),spell:true,magic:true,stun:judgmentStun}
  const sequence=dash?[dash]:[]
  const d=u.lightningDash
  if(d&&(v.halberd||v.arena)&&!(u.stun>impactTime(g.time,0))){
    const rim=rimRecovery(g,v,u,t=>thunderPoint(d.start,d.end,d.length,t-d.at),at)
    if(rim)sequence.push(rim)
  }
  sequence.push(blast)
  for(const event of projectSequence(g,v,sequence)){
    const {hit,hp,blocked}=event
    if(blocked==='Recall')return {...result,recalling:true}
    if(blocked){
      if(hit===blast)result.protection=blocked
      continue
    }
    result.remaining=hp
    if(!hp){
      result.at=hit.at
      result.delay=hit.at-g.time
      if(curtainReady(v,hit.at)){result.remaining=1;result.protection='Destiny'}
      else if(sanctuaryReady(v,hit.at))result.protection='Revive'
      else result.lethal=true
      break
    }
    if(hit===blast){
      if(!event.hpLoss)result.protection='Shielded'
      if(!event.cleansed&&!event.controlImmune)result.stun=judgmentStun*controlDuration(v,at)
    }
  }
  return result
}

export function judgmentForecast(g,u,plan){
  if(!u.ranks[1]||g.replay||g.winner!=null)return
  const splash=new Map()
  if(plan.interrupted){
    const hint=plan.interrupted.target.hero.name+' interrupts launch'
    return {splash,hint,description:hint}
  }
  for(const v of plan.victims)if(v.hero){
    const hit=judgmentHit(g,u,v,plan.at)
    if(halberdLandingPoint(v,hit.at))hit.landing=true
    splash.set(v,hit)
  }
  let hint=splash.size===1?shotCaption(splash.values().next().value,2):
    'Blast in '+(plan.at-g.time).toFixed(1)+'s'+(splash.size?' · '+splash.size+' heroes':'')
  if(plan.dodges?.length)hint+=' · '+plan.dodges[0].hero.name+' dodges'
  else if(plan.misses?.length)hint+=' · '+plan.misses[0].target.hero.name+' dashes clear'
  const description=splash.size===1?splash.keys().next().value.hero.name+' · '+hint:
    [hint,...Array.from(splash,([e,hit])=>e.hero.name+' · '+shotCaption(hit,2))].join(' · ')
  return {splash,hint,description}
}
