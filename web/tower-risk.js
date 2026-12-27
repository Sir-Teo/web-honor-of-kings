import {barrageReady,barrageRounds} from './luban.js'
import {attackHits,canSpread,contactOrigin} from './counter-contacts.js'
import {targetable} from './targeting.js'
import {dist} from './kits.js'
import {steerBefore} from './ground-danger.js'
import {attackRate} from './attack-speed.js'
import {boltDelay,rangedTiming} from './ranged.js'
import {structure} from './melee-area.js'
import {thunderImpact} from './devara.js'

export function covered(g,d){
  return g.units.some(m=>m.kind==='minion'&&m.team!==d.team&&m.hp>0&&dist(d,m)<=d.range)
}

// A defense can switch off a minion, but not another hero. Use the
// attacker's position at contact, including lunges across the perimeter.
export function drawsFire(d,from,v){
  return d.hp>0&&d.team===v.team&&!d.focus?.hero&&dist(d,v)<=d.range&&dist(d,from)<=d.range
}

// The tower checks the attacker at damage time. Walking resumes after
// the last hand release, even when the projectile is still in flight.
function positionAtHit(g,u,v,at){
  const {time:t,input}=g,id=u.hero.id
  if(g.player!==u||g.botPlayer||g.replay||!(input.move.x||input.move.y)||
     id===112&&barrageReady(u,t))return contactOrigin(g,u,v,at)
  if(id===538)return steerBefore(g,u,at)
  if(!rangedTiming[id]&&id!==537)return contactOrigin(g,u,v,at)
  const rate=attackRate(u,t)
  const delay=id===537?thunderImpact(u,v,t,rate,0).delay:
    id===174&&u.nextBolt>t&&!structure(v)?boltDelay:rangedTiming[id].release/(1000*rate)
  return steerBefore(g,u,at,t+delay)
}

// Forecast one basic against stationary, visible targets. Both the
// siege decision and manual controls use the same contact footprints.
export function provokesDefense(g,u,v,d){
  const t=g.time
  if(!v?.hp||!u.hp||v.team===u.team||!d.hp||d.team===u.team||d.focus?.hero||
     !v.hero&&!canSpread(u,t)||!targetable(v,t))return
  const gap=dist(u,v)
  if(gap>g.attackReach(u)||g.concealed(v,u.team))return
  const nearby=h=>h.hp&&h.team===d.team&&dist(d,h)<=d.range&&!g.concealed(h,u.team)
  if(!g.heroes.some(nearby))return
  const {targets,plan}=attackHits(g,u,v,gap,nearby)
  for(const [target,hits] of targets){
    if(!target.hero||!nearby(target))continue
    for(const hit of hits){
      const at=hit.at
      if(!targetable(u,at)||!targetable(target,at)||target.invulnerable>at||
        target.immune>at&&!hit.magic&&!hit.pure)continue
      const from=plan?.origin??positionAtHit(g,u,v,at)??u
      if(drawsFire(d,from,target))return target
    }
  }
}

// An unprimed Dryad bolt can still trigger at random. Check both
// release schedules for the warning without sampling the combat RNG.
export function tapProvokesDefense(g,u,v,d){
  if(provokesDefense(g,u,v,d))return true
  if(u.hero.id!==174||u.nextBolt>g.time||structure(v))return false
  const scene=Object.create(g)
  scene.player=Object.assign(Object.create(u),{nextBolt:Infinity})
  return !!provokesDefense(scene,scene.player,v,d)
}

// A green targeting line is safe only until a basic hits a defender.
// Include an incoming wave before the defense acquires its first target.
export function canLoseCover(g,u,d,steering=false){
  const t=g.time
  if(!d.hp||d.team===u.team||d.focus?.hero||d.stun>t)return false
  const mobile=u.hero?.id===112&&barrageReady(u,t)&&barrageRounds(g,u)===1
  const step=steering||u.charge>t||u.empowered>t||mobile?g.attackReach(u):0
  return Math.abs(d.x-u.x)<=d.range+step&&Math.abs(d.y-u.y)<=d.range+step&&covered(g,d)
}

export function losesCover(g,u,v){
  if(!v?.hp||!v.hero&&!canSpread(u,g.time))return
  for(const d of g.defenses)if(canLoseCover(g,u,d)&&provokesDefense(g,u,v,d))return d
}
