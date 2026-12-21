import {slowed} from './traits.js'
import {activeCall} from './signals.js'
import {canUseCommon,commonSkills,disruptTarget,executeMarker,flashLanding,healTargets,smitePreview,smiteThreshold} from './common.js'
import {dist,shieldTotal} from './kits.js'
import {inSight} from './vision.js'
import {dangerGap,dangerSources} from './river-attacks.js'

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

export function exposed(g,u,p){
  return g.defenses.some(d=>d.team!==u.team&&d.hp&&!(d.stun>g.time)&&dist(d,p)<=d.range)||
    g.warnings.some(w=>w.team!==u.team&&dist(w,p)<=w.radius+.3&&inSight(g,w,u.team))||
    dangerSources(g).some(b=>b.hp&&b.impact&&!b.impact.hit&&b.impact.at>=g.time&&
      dangerGap(p,b.impact)<=.3&&inSight(g,b.impact,u.team))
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

// Purify must be considered before the ordinary stun gate prevents actions.
export function purifyBot(g,u){
  if(!canUseCommon(g,u)||u.recall)return
  const until=Math.max(u.stun,u.silence,u.fearUntil||0)
  if(until<=g.time){u.purifyAt=0;return}
  if(!u.purifyAt)u.purifyAt=g.time+.15
  if(g.time>=u.purifyAt&&until>g.time+.25&&g.useCommon(u))u.purifyAt=0
}

export function combatSpell(g,u){
  if(u.recall||!canUseCommon(g,u))return false
  const key=u.common,t=g.time
  if(key==='disrupt'){
    const d=disruptTarget(g,u)
    if(!d||d.stun>t||d.fortifiedUntil>t||!d.focus?.hp)return false
    // Only invest the cooldown when a hero is actually contesting the tower.
    const contested=g.heroes.some(v=>v.hp&&v.team!==d.team&&dist(v,d)<=d.range&&!g.concealed(v,u.team))
    return contested&&g.useCommon(u)
  }
  const enemies=g.heroes.filter(v=>v.team!==u.team&&v.hp&&!(v.invulnerable>t)&&
    dist(u,v)<=15&&!g.concealed(v,u.team))
  if(!enemies.length)return false
  const near=v=>dist(u,v)<=commonSkills[key].radius
  switch(key){
    case 'execute':
      return enemies.some(v=>executeMarker(g,v,u)?.lethal)&&g.useCommon(u)
    case 'stun':
      return enemies.some(v=>near(v)&&!(v.indomitable>t)&&v.stun<=t)&&g.useCommon(u)
    case 'intimidate':{
      const attackers=enemies.filter(v=>near(v)&&!(v.weakenedUntil>t))
      return (attackers.length>=2||attackers.length===1&&u.hp<u.max*.6)&&g.useCommon(u)
    }
    case 'frenzy':
      return !u.retreat&&u.next<=t+.3&&enemies.some(v=>dist(u,v)<=u.range)&&g.useCommon(u)
    case 'sprint':
      return (u.retreat||u.hp<u.max*.25||slowed(u,t)||
        enemies.some(v=>v.hp<v.max*.4&&dist(u,v)>u.range&&dist(u,v)<=u.range+5))&&g.useCommon(u)
  }
  return false
}

// A rally can start before a creature spawns. Keep the spell for that
// assignment even if another target enters range on the way to the pit.
export function reserveSmite(g,u){
  const order=activeCall(g,u)?.objective
  if(order?.boss||order?.sideObjective||order?.kind==='golem')return true
  return [...g.bosses,g.sprite,g.falcon].some(b=>b.hp&&dist(u,b)<=14&&
    !g.concealed(b,u.team)&&(b.aggro||b.hp<b.max||u.camp===b||
      g.call?.objective===b&&g.call.until>g.time&&u.team===g.player.team))
}

// Only slow a hero the bot is already pursuing, or the nearest recent
// threat on retreat. Lethal hits and objective steals are resolved first.
export function stealSpeed(g,u,chase=null){
  const t=g.time
  if(u.common!=='smite'||!u.jungle||u.recall||!canUseCommon(g,u)||!(u.heroCombat>t-2))return false
  if(chase&&(u.retreat||u.hp<u.max*.4||chase.hp>chase.max*.4))return false
  const range=commonSkills.smite.radius
  let target,nearest=Infinity
  for(const e of chase?[chase]:g.heroes){
    if(!e.hero||e.team===u.team||!e.hp||e.invulnerable>t||e.indomitable>t||
      e.smiteSlow>t||e.stun>t||g.concealed(e,u.team))continue
    const d=dist(u,e)
    if(d>range||d>=nearest||!chase&&d>e.range+2)continue
    target=e
    nearest=d
  }
  if(!target||reserveSmite(g,u))return false
  return g.useCommon(u,{smiteUnit:target})
}

// A camp order can be cleared by a teammate's call. Check public objectives
// independently and reserve the spell when a nearby fight is underway.
export function secureObjective(g,u){
  if(u.recall||!canUseCommon(g,u))return false
  const range=commonSkills.smite.radius
  for(const b of [...g.bosses,g.sprite,g.falcon]){
    if(!b.hp||dist(u,b)>14||g.concealed(b,u.team))continue
    if(dist(u,b)<=range&&b.hp<=smiteThreshold(u,b,g.time)&&g.useCommon(u,{smiteUnit:b}))return true
  }
  const call=activeCall(g,u),camp=call?.objective
  if(camp?.kind==='golem'&&!call.spawnAt&&dist(u,camp)<=range&&
    camp.hp<=smiteThreshold(u,camp,g.time))return g.useCommon(u,{smiteUnit:camp})
  if(!u.jungle)return false
  for(const enemy of g.heroes){
    if(enemy.team===u.team||!enemy.hp||dist(u,enemy)>range)continue
    const aim={smiteUnit:enemy}
    if(smitePreview(g,u,aim)?.lethal)return !reserveSmite(g,u)&&g.useCommon(u,aim)
  }
  return false
}
