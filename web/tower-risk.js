import {barrageReady,barrageRounds} from './luban.js'
import {attackHits,canSpread,contactOrigin} from './counter-contacts.js'
import {targetable} from './targeting.js'
import {dist} from './kits.js'

export function covered(g,d){
  return g.units.some(m=>m.kind==='minion'&&m.team!==d.team&&m.hp>0&&dist(d,m)<=d.range)
}

// A defense can switch off a minion, but not another hero. Use the
// attacker's position at contact, including lunges across the perimeter.
export function drawsFire(d,from,v){
  return d.hp>0&&d.team===v.team&&!d.focus?.hero&&dist(d,v)<=d.range&&dist(d,from)<=d.range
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
      const from=plan?.origin??contactOrigin(g,u,v,at)??u
      if(drawsFire(d,from,target))return target
    }
  }
}

// A green targeting line is safe only until a basic hits a defender.
// Include an incoming wave before the defense acquires its first target.
export function canLoseCover(g,u,d){
  const t=g.time
  if(!d.hp||d.team===u.team||d.focus?.hero||d.stun>t)return false
  const mobile=u.hero?.id===112&&barrageReady(u,t)&&barrageRounds(g,u)===1
  const step=u.charge>t||u.empowered>t||mobile?g.attackReach(u):0
  return Math.abs(d.x-u.x)<=d.range+step&&Math.abs(d.y-u.y)<=d.range+step&&covered(g,d)
}

export function losesCover(g,u,v){
  if(!v?.hp||!v.hero&&!canSpread(u,g.time))return
  for(const d of g.defenses)if(canLoseCover(g,u,d)&&provokesDefense(g,u,v,d))return d
}
