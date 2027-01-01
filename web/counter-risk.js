import {attackBoundary} from './attack-limits.js'
import {gearHealth} from './equipment.js'
import {attributes} from './progression.js'
import {awardXP} from './experience.js'
import {projectedKillXP} from './rewards.js'
import {recipients,waveReward} from './farming.js'
import {roundReward} from './economy.js'
import {maxLevel,passiveXP,xpNeeded} from './skill-order.js'
import {spearCount} from './ying.js'
import {spearShield,spearShieldTime} from './ying-stats.js'
import {enhancedHeal} from './devara.js'
import {laneContacts} from './lane-impact.js'
import {breakStealth} from './traceless.js'
import {reflectedDamage} from './countersiege.js'
import {basicReady} from './attack-speed.js'
import {dist} from './kits.js'
import {canPetrify,iceArmorGrant} from './contact-control.js'
import {frozenBonus} from './common.js'
import {advanceTime,tickRate} from './match-clock.js'
import {afterPrecisionLift,tapPosition} from './attack-reach.js'
import {nimbusLanding} from './wukong.js'
import {trackedSwing} from './swing-preview.js'
import {rangedTiming} from './ranged.js'
import {defensePath,movingContacts,positionAtHit} from './attack-forecast.js'
import {canSpread,counterContacts,spreadsWithoutContact} from './counter-contacts.js'
import {startDaybreak} from './daybreak.js'
import {basicBlocked} from './strikes.js'
import {iciclesReady} from './zhaojun.js'
import {projectSequence} from './team-aid.js'
import {attackDrain,magicDrain,curtainReady,lightningRecovery} from './weapons.js'
import {firstlightAlly,firstlightShield} from './firstlight.js'
import {sanctuaryReady} from './sanctuary.js'
import {basicRecovery} from './lu-bu.js'
import {outburstHeal} from './dian-wei.js'

// Forecast a basic attack against visible targets. A blocked
// main shot can still send a Volley copy or pierce into another enemy.
export function counterRisk(g,u,v,tap=false){
  const t=g.time
  if(!u?.hero||!v?.hp||!u.hp||u.team===v.team||g.winner!=null||
     !basicReady(u,t)||g.practice?.guard.has(u)||u.teleportGuards)return
  if(!(v.counterUntil>t)){
    const pending=tap&&u.hero.id===169&&u.multi>t
    if(!pending&&!canSpread(u,t)||!g.heroes.some(h=>h.team!==u.team&&h.hp&&h.counterUntil>t))return
  }
  let d=dist(u,v)
  if(d>attackBoundary(g.attackReach(u))||g.concealed(v,u.team))return
  // The HUD reads the field before the next input step. Idle swings
  // already have a start tick and can still precede the defender's walk.
  let path
  const manual=u===g.player&&!g.botPlayer&&!g.replay
  const tracked=trackedSwing(u,t,v)
  if(manual&&(tracked||u.hero.id===537||rangedTiming[u.hero.id])){
    const start=tap?advanceTime(t,1/tickRate):t
    const motion=defensePath(g,u,g.settings.leadAim,start)
    if(motion.tracks(v))path=motion
    if(tap){
      const lift=tracked&&g.input.precision&&!g.input.precision.pending&&g.input.precision.target===v
      const aim=path?path.point(v,start):v
      const origin=tapPosition(lift?afterPrecisionLift(g):g,v,start,1,aim===v?undefined:[aim])
      if(!origin)return
      u=origin===u?motion.actor:Object.assign(Object.create(motion.actor),origin)
      d=dist(u,aim)
      // Keep sight and unwitnessed timers at the painted tick. An enemy
      // about to leave stealth is still hidden when this warning is drawn.
      g=Object.assign(Object.create(g),{time:start,player:u,concealed:g.concealed.bind(g)})
    }
  }else if(tracked&&g.heroes.some(e=>e.team!==u.team&&e.nimbus)){
    // Bots can see the committed flight even with walking lead off.
    const flight=defensePath(g,u,false)
    if(flight.tracks(v))path=flight
  }
  // A tap starts on the next input tick, possibly after the icicles expire.
  const icicles=u.hero.id===152&&iciclesReady(u,g.time)
  if((!icicles&&basicBlocked(u,v,u.hero.id===152?g.time:t)||g.practice?.guard.has(v))&&!spreadsWithoutContact(u,g.time))return
  const normal=projectAttack(g,u,v,d,path,t)
  if(u.hero.id!==174||u.nextBolt>g.time)return normal
  // Dryad's Blessing can add a bolt. Evaluate both branches without
  // reading or advancing the random sequence. Only hold a certain KO.
  const archer=Object.assign(Object.create(u),{nextBolt:t+5})
  const scene=u===g.player?Object.assign(Object.create(g),{player:archer}):g
  const enhanced=projectAttack(scene,archer,v,d,path,t)
  return combinedRisk(normal,enhanced)
}

function combinedRisk(normal,enhanced){
  if(!enhanced&&!normal)return
  const losses=[normal?.loss||0,enhanced?.loss||0]
  const lethal=!!(normal?.lethal&&enhanced?.lethal)
  const protection=normal?.protection&&enhanced?.protection
  return {loss:Math.min(...losses),maxLoss:Math.max(...losses),lethal,source:normal?.source||enhanced?.source,
    possibleKO:!!(!lethal&&(normal?.lethal||enhanced?.lethal)),protection,
    possibleProtection:!protection&&(normal?.protection||enhanced?.protection)}
}

// Defeats pay XP on contact. The level check runs at the end of that
// tick, before queued reflections, even if the victim was a bystander.
function projectGrowth(g,u,returns,kills){
  if(u.level>=maxLevel)return
  const stats={level:u.level,xp:u.xp}
  let start=g.time,index=0
  for(const hit of returns){
    const end=advanceTime(hit.at,-1/tickRate)
    if(end<=start)continue
    const passive=g.practice?(end-start)*4:passiveXP(start,end)
    if(passive)awardXP(g,stats,passive)
    while(index<kills.length&&kills[index].at<=end){
      const {at,target}=kills[index++]
      if(target.hero)awardXP(g,stats,projectedKillXP(target,u,at))
      else if(target.kind==='minion'){
        const share=recipients({heroes:g.heroes,time:at},u,target,true).find(s=>s.hero===u)
        const reward=target.reward||waveReward(target.vanguard?'vanguard':'warrior',target.lane,at)
        if(share?.gold)awardXP(g,stats,roundReward(reward.xp*share.xp))
      }
    }
    const before=stats.level
    while(stats.level<maxLevel&&stats.xp>=xpNeeded(stats.level)){
      stats.xp-=xpNeeded(stats.level++)
    }
    if(stats.level>before)hit.counterGrowth=gearHealth(u,attributes(u.hero,stats.level))-
      gearHealth(u,attributes(u.hero,before))
    start=end
  }
}

function projectAttack(g,u,v,d,path,observedAt){
  const t=g.time,returns=[],benefits=[],kills=[]
  let first=true,granted=false,source,drain,pass
  const aim=path?path.point(v,t):v
  const forecast=path&&movingContacts(g,u,v,aim,path)
  let landings,firstWave
  for(const {hit,target,origin,reflect,hpLoss,hp} of counterContacts(g,u,v,d,forecast,observedAt)){
    if(hit.source==='Wave')firstWave??=hit.at
    // The first damaging contact interrupts Nimbus even if a shield
    // absorbs the entire hit. Later returns use the same landing.
    if(path&&target.nimbus&&!landings?.has(target))
      (landings??=new Map()).set(target,nimbusLanding(path.clock,target,hit.at))
    let restored=hit.slingHeal||0,light,thrust
    const saved=!hp&&target.hero&&curtainReady(target,hit.at)
    if(!hp&&!saved&&!sanctuaryReady(target,hit.at))kills.push({at:hit.at,target})
    const dealt=saved?Math.max(0,hpLoss-1):hpLoss
    if(hit.part&&!hit.pure&&dealt){
      const heal=dealt*(hit.magic?magicDrain(u,hit.at):attackDrain(u,hit.at))
      if(hit.groupDrain){
        // The live hit shares the smallest positive drain across the arc.
        if(heal&&(!drain||heal<drain.restored))drain={at:hit.at,restored:heal}
      }else restored+=heal
    }
    if(dealt&&hit.spearPass!=null&&pass!==hit.spearPass){
      pass=hit.spearPass
      thrust=pass
    }
    if(hit.part==='basic'||hit.part==='strafe'){
      if(u.enchant>hit.at)restored+=basicRecovery(u)
      if(u.outburst>hit.at)restored+=outburstHeal(u,dealt)
      if(first)restored+=lightningRecovery(u)
      first=false
      if(dealt&&hit.part==='basic'&&target.hero&&!granted&&u.defenseItems?.has(1353)&&!(u.lightReady>hit.at)){
        const shared=firstlightAlly(g,u,origin??positionAtHit(g,u,aim,hit.at)??u)
        light=firstlightShield(u,shared)
        granted=true
      }
    }
    if(restored||light||thrust!=null)benefits.push({at:hit.at,restored,light,thrust})
    if(!dealt||!reflect)continue
    const position=landings?.get(target)??forecast?.point?.(target,hit.at)??target
    const distance=dist(origin??positionAtHit(g,u,aim,hit.at)??u,position)
    returns.push({at:advanceTime(hit.at,1/tickRate),u:target,pure:true,secondary:true,
      power:reflectedDamage(dealt,distance),source:hit.source})
  }
  if(!returns.length)return
  projectGrowth(g,u,returns,kills)
  if(drain)benefits.push(drain)
  if(u.hero.id===537&&u.thunderHit>t){
    const at=forecast?forecast.main:advanceTime(t,laneContacts(g,u,v,d).at[0]/tickRate)
    const contact=Math.min(at??Infinity,firstWave??Infinity)
    if(Number.isFinite(contact))benefits.push({at:contact,restored:enhancedHeal(u)})
  }
  // Finish all impacts on the same tick before applying any returns.
  // A closer arrow can come back before the main shot provides a shield.
  for(const {at,restored,light,thrust} of benefits){
    const next=returns.find(r=>r.at>at)
    if(!next)continue
    next.counterHeal=(next.counterHeal||0)+restored
    if(thrust!=null)(next.thrusts??=[]).push({pass:thrust,at})
    if(light)next.counterShield={at,amount:light}
  }
  const shield=u.hero.id===538&&spearCount(u,t)===1
  const receiver=shield||u.traceUntil>t?Object.create(u):u
  if(u.traceUntil>t)breakStealth(receiver,t)
  if(shield){
    receiver.shield=Math.max(u.shield,spearShield(u))
    receiver.shieldUntil=Math.max(u.shieldUntil,advanceTime(t,spearShieldTime))
  }
  return projectedReturn(g,receiver,returns,source)
}

function projectedReturn(g,u,returns,source){
  let loss=0,lethal=false,protection
  for(const e of projectSequence(g,u,returns)){
    if(e.blocked)continue
    loss+=e.hpLoss
    if(e.hpLoss&&e.hit.source)source??=e.hit.source
    if(!e.hp){
      if(curtainReady(u,e.hit.at))protection='Destiny'
      else if(sanctuaryReady(u,e.hit.at))protection='Revive'
      else lethal=true
    }
  }
  if(loss||lethal||protection)return {loss,lethal,protection,source}
}

// Execute can hit several reflecting heroes. Each queues a return even on
// defeat. Resolve all of them against one copy of the caster's shield pools.
export function finisherRisk(g,u,hits){
  const t=g.time
  if(!hits?.some(h=>h.target.counterUntil>t)||!u.hp||g.practice?.guard.has(u)||u.teleportGuards)return
  const at=advanceTime(t,1/tickRate)
  const receiver=Object.create(u)
  receiver.recall=0
  // A queued return is bound to the attacker's life, not target selection.
  receiver.untargetableUntil=0
  let variable=false
  const low=[],high=[]
  for(const hit of hits){
    const v=hit.target
    if(!v.hero||hit.protection==='Guarded'||g.concealed(v,u.team))continue
    if(!(v.counterUntil>t))continue
    const dealt=v.hp-hit.remaining
    const maxDealt=hit.withoutIce?v.hp-hit.withoutIce.remaining:dealt
    if(maxDealt<=0)continue
    const range=dist(u,v)
    const roll=iceArmorGrant(u,at)&&canPetrify(v,u,at)
    const bolt={at,u:v,pure:true,secondary:true}
    const bonus=frozenBonus(v,u,at)
    high.push({...bolt,power:reflectedDamage(maxDealt,range)+bonus})
    if(dealt>0)low.push({...bolt,stun:!!roll,power:reflectedDamage(dealt,range)+bonus})
    if(roll||maxDealt!==dealt)variable=true
  }
  if(!high.length)return
  const worst=projectedReturn(g,receiver,high)
  if(!variable)return worst
  const best=low.length?projectedReturn(g,receiver,low):undefined
  return combinedRisk(best,worst)
}

export function finishGuide(g,hits){
  const risk=g.replay||g.botPlayer||g.settings.shotWarnings===false?null:finisherRisk(g,g.player,hits)
  return {hits,risk,warning:counterSummary(risk),danger:!!(risk?.lethal||risk?.possibleKO||risk?.protection||risk?.possibleProtection)}
}

export function unsafeFinish(g,u,hits){
  const risk=finisherRisk(g,u,hits)
  return !!(risk?.lethal||risk?.protection)
}

export function unsafeCounter(g,u,v){
  if(!u?.hero||!(v?.counterUntil>g.time)&&!canSpread(u,g.time))return false
  const risk=counterRisk(g,u,v)
  return !!(risk?.lethal||risk?.protection)
}

// Opening with Daybreak changes both range and secondary targeting.
// Evaluate a cast on a private copy before spending the shared cooldown.
export function unsafeDaybreak(g,u,v){
  if(!g.heroes.some(h=>h.team!==u.team&&h.hp&&h.counterUntil>g.time))return false
  const proposed=Object.create(u)
  startDaybreak(proposed,g.time)
  return unsafeCounter(g,proposed,v)
}

export function counterWarning(g,selected){
  if(g.replay||g.botPlayer||g.winner!=null||g.settings.shotWarnings===false||!g.player.hp||
     g.input.aiming||g.input.preview||g.input.cancel||!g.heroes.some(v=>v.counterUntil>g.time&&v.team!==g.player.team))return
  return counterSummary(counterRisk(g,g.player,selected||g.attackTarget(),true))
}

export function counterSummary(risk){
  if(!risk)return
  const suffix=risk.source?' · '+risk.source:''
  if(risk.lethal)return 'Reflect · Self KO'+suffix
  if(risk.possibleKO)return 'Reflect · KO risk'+suffix
  if(risk.protection)return 'Reflect · Uses '+risk.protection+suffix
  if(risk.possibleProtection)return 'Reflect · May use '+risk.possibleProtection+suffix
  const low=risk.loss?Math.max(1,Math.round(risk.loss)):0
  const high=Math.round(risk.maxLoss)
  return 'Reflect · ~'+(high>low?low+'–'+high:low)+' HP'+suffix
}
