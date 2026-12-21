import {laneFlight} from './waves.js'
import {attackBuffer,attackDeadline,attackInterval,attackRate,basicDeadline} from './attack-speed.js'
import {criticalStep} from './attack-limits.js'
import {launches,boltDelay,rightBolt,launchDelay} from './ranged.js'
import {contactFraction} from './melee.js'
import {featherSpeed} from './garuda.js'
import {thunderTiming} from './devara.js'
import {slamContact} from './liu-shan.js'
import {spearCount,spearContact,spearHits} from './ying.js'
import {barrageReady,strafeDelay} from './luban.js'
import {icicleSpeeds} from './zhaojun.js'
import {stacks} from './hou-yi.js'
import {nextSwing,criticalClips} from './heroes.js'
import {adjustedDamage,lastHitDamage,forecastDamage} from './strikes.js'
import {defenseMultiplier} from './mitigation.js'
import {towerHitScale} from './structures.js'
import {tickRate} from './match-clock.js'
import {dist} from './kits.js'

// Project a stationary target from the APK hand position at release.
function projectileDelay(origin,duration,d,speed,id){
  const [,,forward,side]=origin
  const k=Math.min(1,d/(forward+.25))
  return launchDelay(id,origin,duration)+Math.hypot(d-forward*k,side*k)/speed
}

// Ordinary single contacts. Dashes still use the current-HP preview.
export function impactDelay(u,m,t,d){
  const id=u.hero.id
  if(u.charge>t||u.empowered>t||id===112&&barrageReady(u)||
    id===152&&(u.hits||0)%3===2||id===174&&u.nextBolt>t)return
  if(id===114&&u.slam>t)return slamContact
  const rate=attackRate(u,t),duration=.5/rate
  if(id===537)return thunderTiming(u,m,t,duration).delay
  if(id===538&&spearCount(u,t))return spearCount(u,t)===3?spearContact(3,0)/rate:undefined
  let index=nextSwing(u,t)
  if(u.hammer>t||criticalClips.has(id)&&criticalStep(u,m).critical)index=3
  if(u.hero.range<=4)return duration*contactFraction(id,index,u.armorUntil>t)
  if(id===169&&(u.multi>t||stacks(u,t)===3))index=1
  const origin=launches[id][index]
  const [frame,last,forward]=origin
  if(id===110)return duration*frame/last+Math.max(0,d-forward)/featherSpeed
  return projectileDelay(origin,duration,d,id===169?32:30,id)
}

const ticks=seconds=>Math.max(1,Math.ceil(seconds*tickRate-1e-8))

// Queued strikes and hero motion resolve before the shot list. A newly
// fired projectile joins the list behind the tower and minion shots.
export function laneContacts(g,u,m,d){
  const t=g.time,id=u.hero.id
  if(id===538&&spearCount(u,t)){
    const n=spearCount(u,t),rate=attackRate(u,t)
    return {early:true,at:Array.from({length:spearHits[n]},(_,i)=>ticks(spearContact(n,i)/rate))}
  }
  if(id===112&&barrageReady(u)){
    const due=attackDeadline(g,u,m,attackInterval(id,attackRate(u,t)))
    const duration=Math.min(.5,due-t)
    return {early:true,at:[0,1,2].map(i=>ticks(strafeDelay(duration,i)))}
  }
  if(id===152&&(u.hits||0)%3===2){
    const duration=.5/attackRate(u,t)
    return {early:false,at:icicleSpeeds.map(speed=>ticks(projectileDelay(launches[id][3],duration,d,speed)))}
  }
  if(id===174&&u.nextBolt>t){
    const duration=.5/attackRate(u,t)
    return {early:false,at:[
      ticks(projectileDelay(launches[id][3],duration,d,30)),
      ticks(boltDelay+projectileDelay(rightBolt(duration),duration,d,30))
    ]}
  }
  const delay=impactDelay(u,m,t,d)
  if(delay==null)return
  return {early:id===110||id===537||id===114&&u.slam>t,at:[ticks(delay)]}
}

// Each incoming shot affects only the first contact after it arrives.
// Keep health-dependent bonuses and critical charge local to the preview.
function project(g,u,m,at,shots,delay){
  let hp=m.hp,between
  for(const shot of shots){
    const i=at.findIndex(t=>t+delay>=shot.tick)
    if(i<0)continue
    if(!i)hp-=shot.amount
    else{
      between??=[]
      between[i]=(between[i]||0)+shot.amount
    }
  }
  return forecastDamage(g,m,u,hp,between)
}

const waitTicks=6
// Bots decide during the current tick. The HUD predicts a press sampled
// on the next tick, after any incoming shots and the remaining cooldown.
export function laneForecast(g,u,m,d,start=0){
  let windup=g
  if(start){
    windup=Object.create(g)
    windup.time=g.time+start/tickRate
    windup.tickStart=windup.time-1/tickRate
  }
  let contacts,shots,remaining=m.hp,later=0
  for(const s of g.shots){
    if(s.v!==m||s.done||s.life!==m.life||s.u.team!==u.team)continue
    const a=s.u,tower=a.kind==='tower'
    if(!tower&&a.kind!=='minion')continue
    contacts??=laneContacts(windup,u,m,d)
    if(!contacts)break
    let time
    if(a.windup===s){
      const gap=dist(a,m)
      if(!a.hp||a.stun>g.time||a.life!==s.sourceLife||gap>a.range+.5)continue
      time=s.release-g.time+laneFlight(s.laneType,gap)/s.speed
    }else time=dist(s,m)/s.speed
    const tick=ticks(time)+Number(contacts.early)-start
    if(tick>contacts.at.at(-1)+(start?0:waitTicks))continue
    const raw=adjustedDamage(g,a,m,s.damage)
    const amount=raw*(tower?towerHitScale(m):defenseMultiplier(a,m,g.time,false,false))
    // Ordinary attacks need only two totals. Do not wait for a finish
    // that requires slipping between two incoming shots within 200 ms.
    if(contacts.at.length===1){
      if(tick<=contacts.at[0])remaining-=amount
      else later+=amount
      continue
    }
    shots??=[]
    shots.push({tick,amount})
  }
  if(!shots){
    const damage=lastHitDamage(windup,m,u,remaining)
    const wait=later>0&&remaining>damage&&remaining>later&&remaining-later<=lastHitDamage(g,m,u,remaining-later)
    return {hp:remaining,damage,wait}
  }
  const {at}=contacts
  const {hp,damage}=project(windup,u,m,at,shots,0)
  if(start)return {hp,damage,wait:false}
  // A delay only changes the outcome when a shot crosses a contact.
  // Recheck on the next tick so an interrupted windup releases the wait.
  if(hp>damage||hp===0&&damage>0)for(const shot of shots)for(const hit of at){
    const delay=shot.tick-hit
    if(delay<=0||delay>waitTicks)continue
    const next=project(g,u,m,at,shots,delay)
    if(next.hp>0&&next.hp<=next.damage)return {hp,damage,wait:true}
  }
  return {hp,damage,wait:false}
}

// Predict the next tick for the HUD. An attack sampled during playerActions
// can start now. Both can reserve a swing in the final 150 ms of recovery.
function tapForecast(g,m,lead){
  const u=g.player,deadline=basicDeadline(u)
  if(deadline>g.time+lead/tickRate+attackBuffer||u.stun>g.time)return
  const d=dist(u,m)
  if(d>g.attackReach())return
  const start=deadline<=g.time+1e-8?lead:ticks(deadline-g.time)
  if(d>g.attackReach(u,g.time+start/tickRate))return {hp:m.hp,damage:0}
  return laneForecast(g,u,m,d,start)
}

export function lastHitHint(g,m){
  const u=g.player
  if(!u.hp||m.kind!=='minion'||m.team===u.team||!m.hp||m.immune>g.time||m.untargetableUntil>g.time)return false
  const hit=tapForecast(g,m,1)
  return hit?hit.hp>0&&hit.hp<=hit.damage:m.hp<=lastHitDamage(g,m)
}

// Only reconsider the usual lowest-HP choice when allied fire will
// take that minion first. Never chase a substitute or change a manual aim.
export function survivingLastHit(g,chosen,r,lead){
  const u=g.player
  if(!g.shots.some(s=>s.v===chosen&&s.u.team===u.team&&!s.done))return chosen
  const hit=tapForecast(g,chosen,lead)
  if(!hit||hit.hp>0)return chosen
  let best,distance=Infinity
  for(const m of g.units){
    if(m===chosen||m.kind!=='minion'||m.team===u.team||!m.hp||m.immune>g.time)continue
    if(best&&m.hp>best.hp)continue
    const d=dist(u,m)
    if(d>r||m.hp===best?.hp&&d>=distance||!g.canFocus(m))continue
    const next=tapForecast(g,m,lead)
    if(next&&next.hp>0&&next.hp<=next.damage){
      best=m
      distance=d
    }
  }
  return best||chosen
}
