import {canUseCommon,flashLanding,healTargets} from './common.js'
import {dist,shieldTotal} from './kits.js'
import {inSight} from './vision.js'

function underFire(g,u){
  return g.defenses.some(d=>d.team!==u.team&&d.hp&&d.focus===u&&
    !(d.stun>g.time)&&dist(d,u)<=d.range)
}

// Hold Heal for a threatened ally or several wounded teammates. Natural
// fountain healing is faster than the spell and costs no cooldown.
export function rescueTeam(g,u,home){
  if(u.recall||!canUseCommon(g,u))return false
  let wounded=0
  for(const ally of healTargets(g,u)){
    if(dist(ally,home)<8||ally.hp>=ally.max*.7)continue
    const urgent=ally.hp<ally.max*.4
    if(urgent&&ally===u)return g.useCommon(u)
    const attacked=underFire(g,ally)||ally.lastFight>g.time-2&&g.heroes.some(e=>
      e.hp&&e.team!==u.team&&dist(e,ally)<=Math.max(7,e.range+2)&&!g.concealed(e,u.team))
    if(attacked&&(urgent||++wounded>=2))return g.useCommon(u)
  }
  return false
}

function exposed(g,u,p){
  return g.defenses.some(d=>d.team!==u.team&&d.hp&&!(d.stun>g.time)&&dist(d,p)<=d.range)||
    g.warnings.some(w=>w.team!==u.team&&dist(w,p)<=w.radius+.3&&inSight(g,w,u.team))||
    g.bosses.some(b=>b.hp&&b.impact&&!b.impact.hit&&b.impact.at>=g.time&&
      dist(b.impact,p)<=b.impact.radius+.3&&inSight(g,b.impact,u.team))
}

// Evaluate the real landing cells, including jumps across narrow walls.
// Never use concealed opponents to choose an escape direction.
export function escapeFlash(g,u,home){
  if(u.recall||u.hp>u.max*.25||u.invulnerable>g.time||!canUseCommon(g,u)||
    u.hp+shieldTotal(u,g.time)>u.max*.32||dist(u,home)<8||u.flashCheck>g.time)return false
  u.flashCheck=g.time+.15
  const tower=underFire(g,u)
  const threats=g.heroes.filter(e=>e.hp&&e.team!==u.team&&!g.concealed(e,u.team))
  if(!tower&&!(u.lastFight>g.time-2&&threats.some(e=>dist(e,u)<=Math.max(5.5,e.range+1))))return false
  const clearance=p=>Math.min(8,...threats.map(e=>dist(e,p)-e.range))
  const before=clearance(u),angle=Math.atan2(home.y-u.y,home.x-u.x)
  let best=-Infinity,aim
  for(let i=0;i<16;i++){
    const a=angle+i*Math.PI/8
    const v={x:Math.cos(a),y:Math.sin(a)}
    const p=flashLanding(u,v)
    if(!p||dist(p,u)<2.5||exposed(g,u,p))continue
    const gain=clearance(p)-before
    const progress=dist(u,home)-dist(p,home)
    if(gain<(tower?-.5:2)||progress< -1)continue
    const score=gain+progress*.6
    if(score>best){best=score;aim=v}
  }
  if(!aim||!g.useCommon(u,aim))return false
  u.retreat=true
  return true
}
