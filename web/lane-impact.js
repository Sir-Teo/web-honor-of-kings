import {homingWait} from './projectiles.js'
import {staffWindup} from './wukong.js'
import {cleaveTime} from './dian-motion.js'
import {followContact} from './kaizer-motion.js'
import {chargeContact} from './arthur-timing.js'
import {laneFlight} from './waves.js'
import {attackBuffer,attackRate,basicDeadline,basicReady} from './attack-speed.js'
import {rangedTiming,rangedImpact,icicles,yuImpact} from './ranged.js'
import {structure} from './melee-area.js'
import {meleeTiming} from './melee.js'
import {featherImpact,featherContact,featherSpeed} from './garuda.js'
import {thunderImpact} from './devara.js'
import {slamContact} from './liu-shan.js'
import {fireDelay} from './ying-timing.js'
import {spearCount,spearContact,spearHits} from './ying.js'
import {iciclesReady} from './zhaojun.js'
import {barrageReady,barrageRounds,strafeImpact,strafeContact,strafePower} from './luban.js'
import {adjustedDamage,lastHitDamage,forecastDamage} from './strikes.js'
import {defenseMultiplier} from './mitigation.js'
import {towerHitScale} from './structures.js'
import {advanceTime,tickRate} from './match-clock.js'
import {dist} from './kits.js'

// Single contacts with a known impact time, including Valiant Charge.
export function impactDelay(u,m,t,d){
  const id=u.hero.id
  if(id===129&&u.empowered>t)return cleaveTime
  if(id===193&&u.empowered>t)return followContact
  if(id===166&&u.charge>t)return chargeContact
  if(id===167&&u.empowered>t)return staffWindup
  if(u.empowered>t||id===112&&barrageReady(u,t)||
    id===152&&iciclesReady(u)||id===174&&u.nextBolt>t&&!structure(m))return
  if(id===114&&u.slam>t)return slamContact
  const rate=attackRate(u,t)
  if(id===537)return thunderImpact(u,m,t,rate,d).delay
  if(id===538&&spearCount(u,t))return spearCount(u,t)===3?fireDelay(rate,d):undefined
  if(u.hero.range<=4)return (u.hammer>t&&!structure(m)?meleeTiming.hammer:meleeTiming[id]).contact/(1000*rate)
  if(id===174)return yuImpact('basic',rangedTiming[174].recovery/(1000*rate),d)
  if(id===110)return featherImpact(rate,d)
  return rangedImpact(id,rate,d)
}

const ticks=seconds=>Math.max(1,Math.ceil(seconds*tickRate-1e-8))

// Queued strikes and hero motion resolve before the shot list. A newly
// fired projectile joins the list behind the tower and minion shots.
export function laneContacts(g,u,m,d,t=g.time){
  const id=u.hero.id
  if(id===537){
    const {melee,delay}=thunderImpact(u,m,t,attackRate(u,t),d)
    return {early:melee,at:[ticks(delay)]}
  }
  if(id===538&&spearCount(u,t)){
    const n=spearCount(u,t),rate=attackRate(u,t)
    if(n===3)return {early:true,at:[ticks(fireDelay(rate,d))]}
    return {early:true,at:Array.from({length:spearHits[n]},(_,i)=>ticks(spearContact(n,i)/rate))}
  }
  if(id===112&&barrageReady(u,t)){
    const rate=attackRate(u,t)
    return {early:true,at:Array.from({length:barrageRounds(g,u)},(_,i)=>ticks(strafeImpact(rate,i,d)))}
  }
  if(id===152&&iciclesReady(u)){
    const rate=attackRate(u,t)
    return {early:false,at:icicles.map(at=>ticks(rangedImpact(id,rate,d,at)))}
  }
  if(id===174&&u.nextBolt>t&&!structure(m)){
    const duration=rangedTiming[id].recovery/(1000*attackRate(u,t))
    return {early:false,at:[
      ticks(yuImpact('left',duration,d)),
      ticks(yuImpact('right',duration,d))
    ]}
  }
  const delay=impactDelay(u,m,t,d)
  if(delay==null)return
  return {early:id===110||id===114&&u.slam>t,at:[ticks(delay)]}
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
  function record(tick,amount){
    // Ordinary attacks need only two totals. Do not wait for a finish
    // that requires slipping between two incoming shots within 200 ms.
    if(contacts.at.length===1){
      if(tick<=contacts.at[0])remaining-=amount
      else later+=amount
    }else{
      shots??=[]
      shots.push({tick,amount})
    }
  }
  for(const s of g.shots){
    if(s.v!==m||s.done||s.life!==m.life||s.u.team!==u.team)continue
    const a=s.u,defense=a.kind==='tower'||a.kind==='base'
    // Count basic projectiles that have already left a hero's hand,
    // including our own. A pending cast can still lose its target.
    if(!defense&&a.kind!=='minion'&&!(a.hero&&s.handX!=null&&!s.launch))continue
    contacts??=laneContacts(windup,u,m,d)
    if(!contacts)break
    let time
    if(a.windup===s){
      const gap=dist(a,m)
      if(!a.hp||a.stun>g.time||a.life!==s.sourceLife||gap>a.range+.5)continue
      time=s.release-g.time+laneFlight(s.laneType,gap)/s.speed
    }else time=homingWait(s,g.time)
    const tick=ticks(time)+Number(contacts.early)-start
    if(tick>contacts.at.at(-1)+(start?0:waitTicks))continue
    // Both defenses bypass armor. Only towers lose damage against siege units.
    let amount=adjustedDamage(g,a,m,s.damage)
    if(a.kind==='tower')amount*=towerHitScale(m)
    else if(!defense)amount*=defenseMultiplier(a,m,g.time,!!s.ice,!!s.secondary)
    if(s.thunder&&s.bonus)amount+=adjustedDamage(g,a,m,s.bonus)*defenseMultiplier(a,m,g.time,true,true)
    record(tick,amount)
  }
  // Match.tick resolves queued strikes, feathers, Strafe, then homing
  // shots. Within a flight list the older projectile wins a tied tick.
  function pierce(p,wait,power,feather){
    contacts??=laneContacts(windup,u,m,d)
    if(!contacts)return
    const n=ticks(wait)
    const first=!contacts.early||u.hero.id===112||feather&&u.hero.id===110
    const tick=n+Number(!first)-start
    if(tick>contacts.at.at(-1)+(start?0:waitTicks))return
    const at=advanceTime(g.time,n/tickRate)
    if(m.invulnerable>at||m.untargetableUntil>at||!feather&&m.immune>at)return
    record(tick,adjustedDamage(g,p.u,m,power)*defenseMultiplier(p.u,m,at,feather))
  }
  // Only released basic attacks. A hand can still be interrupted, a
  // future muzzle pulse can be canceled, and Wings arrows stop on impact.
  for(const p of g.feathers){
    if(!p.seen||p.hand||p.u.team!==u.team||p.u.retired)continue
    const along=featherContact(p,m)
    if(along!=null)pierce(p,(along-1e-7)/featherSpeed,p.damage,true)
  }
  for(const p of g.strafes){
    if(p.u.team!==u.team||p.u.retired)continue
    const at=strafeContact(p,m)
    if(at!=null)pierce(p,at-g.time,strafePower(p,m),false)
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
  if(!basicReady(u,g.time+lead/tickRate+attackBuffer)||u.stun>g.time)return
  const d=dist(u,m)
  if(d>g.attackReach())return
  const start=deadline<=g.time+1e-8?lead:ticks(deadline-g.time)
  if(d>g.attackReach(u,g.time+start/tickRate))return {hp:m.hp,damage:0}
  return laneForecast(g,u,m,d,start)
}

// Both the health bar and the auxiliary button ask about a tap on the
// next tick. Reuse the answer only within a single draw. Actual attacks
// and bots run against the live shot list without a presentation cache.
function forecast(g,m,lead,previews){
  if(!previews)return tapForecast(g,m,lead)
  if(previews.has(m))return previews.get(m)
  const hit=tapForecast(g,m,lead)
  previews.set(m,hit)
  return hit
}

export function lastHitHint(g,m,previews){
  const u=g.player
  if(!u.hp||m.kind!=='minion'||m.team===u.team||!m.hp||m.teleportGuards||m.immune>g.time||m.untargetableUntil>g.time)return false
  const hit=forecast(g,m,1,previews)
  return hit?hit.hp>0&&hit.hp<=hit.damage:m.hp<=lastHitDamage(g,m)
}

// Reconsider the lowest-HP minion when allied fire will take it first
// or a Teleport protects it. Never chase a substitute or change manual aim.
export function survivingLastHit(g,chosen,r,lead,previews){
  const u=g.player
  if(!chosen.teleportGuards){
    if(!g.shots.some(s=>s.v===chosen&&s.u.team===u.team&&!s.done)&&
       !g.feathers.some(p=>p.seen&&!p.hand&&p.u.team===u.team)&&
       !g.strafes.some(p=>p.u.team===u.team))return chosen
    const hit=forecast(g,chosen,lead,previews)
    if(!hit||hit.hp>0)return chosen
  }
  let best,distance=Infinity
  for(const m of g.units){
    if(m===chosen||m.kind!=='minion'||m.team===u.team||!m.hp||m.teleportGuards||m.immune>g.time)continue
    if(best&&m.hp>best.hp)continue
    const d=dist(u,m)
    if(d>r||m.hp===best?.hp&&d>=distance||!g.canFocus(m))continue
    const next=forecast(g,m,lead,previews)
    if(next&&next.hp>0&&next.hp<=next.damage){
      best=m
      distance=d
    }
  }
  return best||chosen
}
