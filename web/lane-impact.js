import {laneFlight} from './waves.js'
import {attackRate} from './attack-speed.js'
import {criticalStep} from './attack-limits.js'
import {launches} from './ranged.js'
import {contactFraction} from './melee.js'
import {barrageReady} from './luban.js'
import {stacks} from './hou-yi.js'
import {nextSwing,criticalClips} from './heroes.js'
import {adjustedDamage,lastHitDamage} from './strikes.js'
import {defenseMultiplier} from './mitigation.js'
import {towerHitScale} from './structures.js'
import {tickRate} from './match-clock.js'
import {dist} from './kits.js'

// Only forecast single-contact lane attacks. A moving dash, piercing line
// or series of hits still uses the ordinary current-HP preview.
export function impactDelay(u,m,t,d){
  const id=u.hero.id
  if(id===537||id===110||u.charge>t||u.empowered>t||id===112&&barrageReady(u)||
    id===152&&(u.hits||0)%3===2||id===174&&u.nextBolt>t)return
  let index=nextSwing(u,t)
  if(u.hammer>t||criticalClips.has(id)&&criticalStep(u,m).critical)index=3
  const duration=.5/attackRate(u,t)
  if(u.hero.range<=4)return duration*contactFraction(id,index,u.armorUntil>t)
  if(id===169&&(u.multi>t||stacks(u,t)===3))index=1
  const [frame,last,forward,side]=launches[id][index]
  const k=Math.min(1,d/(forward+.25))
  return duration*frame/last+Math.hypot(d-forward*k,side*k)/(id===169?32:30)
}

// Shots already in the queue resolve before a new attack on the same tick.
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
    if(arrival<=impact)hp-=amount
    else later+=amount
  }
  // Wait at most six ticks for an allied hit to open a last-hit window.
  // Re-evaluate every tick in case the windup is interrupted.
  // Siege Breaker and Wildfire depend on HP at contact.
  const damage=lastHitDamage(g,m,u,hp)
  const wait=later>0&&hp>damage&&hp>later&&hp-later<=lastHitDamage(g,m,u,hp-later)
  return {hp,damage,wait}
}
