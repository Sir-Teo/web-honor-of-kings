import {laneFlight} from './waves.js'
import {attackRate,basicReady} from './attack-speed.js'
import {criticalStep} from './attack-limits.js'
import {launches} from './ranged.js'
import {contactFraction} from './melee.js'
import {featherSpeed} from './garuda.js'
import {thunderTiming} from './devara.js'
import {slamContact} from './liu-shan.js'
import {spearCount,spearContact} from './ying.js'
import {barrageReady} from './luban.js'
import {stacks} from './hou-yi.js'
import {nextSwing,criticalClips} from './heroes.js'
import {adjustedDamage,lastHitDamage} from './strikes.js'
import {defenseMultiplier} from './mitigation.js'
import {towerHitScale} from './structures.js'
import {tickRate} from './match-clock.js'
import {dist} from './kits.js'

// Only forecast single-contact lane attacks. A moving dash
// or series of hits still uses the ordinary current-HP preview.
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
  const [frame,last,forward,side]=launches[id][index]
  if(id===110)return duration*frame/last+Math.max(0,d-forward)/featherSpeed
  const k=Math.min(1,d/(forward+.25))
  return duration*frame/last+Math.hypot(d-forward*k,side*k)/(id===169?32:30)
}

// Mech, thunder, spear and feather contacts run before the shot queue.
// Ordinary attacks join the queue behind existing shots on the same tick.
function beforeShots(u,t){
  const id=u.hero.id
  return id===110||id===537||id===114&&u.slam>t||id===538&&spearCount(u,t)===3
}

// No assumptions about future casts or the enemy's movement.
const ticks=seconds=>Math.max(1,Math.ceil(seconds*tickRate-1e-8))
export function laneForecast(g,u,m,d){
  let impact,hp=m.hp,later=0
  for(const s of g.shots){
    if(s.v!==m||s.done||s.life!==m.life||s.u.team!==u.team)continue
    const a=s.u,tower=a.kind==='tower'
    if(!tower&&a.kind!=='minion')continue
    if(impact==null){
      const delay=impactDelay(u,m,g.time,d)
      if(delay==null)break
      impact=ticks(delay)
    }
    let time
    if(a.windup===s){
      const gap=dist(a,m)
      if(!a.hp||a.stun>g.time||a.life!==s.sourceLife||gap>a.range+.5)continue
      time=s.release-g.time+laneFlight(s.laneType,gap)/s.speed
    }else time=dist(s,m)/s.speed
    const arrival=ticks(time)
    if(arrival>impact+6)continue
    const raw=adjustedDamage(g,a,m,s.damage)
    const amount=raw*(tower?towerHitScale(m):defenseMultiplier(a,m,g.time,false,false))
    if(arrival<impact||arrival===impact&&!beforeShots(u,g.time))hp-=amount
    else later+=amount
  }
  // Wait at most six ticks for an allied hit to open a last-hit window.
  // Re-evaluate every tick in case the windup is interrupted.
  // Siege Breaker and Wildfire depend on HP at contact.
  const damage=lastHitDamage(g,m,u,hp)
  const wait=later>0&&hp>damage&&hp>later&&hp-later<=lastHitDamage(g,m,u,hp-later)
  return {hp,damage,wait}
}

// Only project incoming damage when a swing can start from here. For a
// cooldown or approach, keep the current-HP hint until timing is known.
export function lastHitHint(g,m){
  const u=g.player
  if(!u.hp||m.kind!=='minion'||m.team===u.team||!m.hp||m.immune>g.time||m.untargetableUntil>g.time)return false
  if(g.shots.length&&basicReady(u,g.time)&&!(u.stun>g.time)){
    const d=dist(u,m)
    if(d<=g.attackReach()){
      const {hp,damage}=laneForecast(g,u,m,d)
      return hp>0&&hp<=damage
    }
  }
  return m.hp<=lastHitDamage(g,m)
}
