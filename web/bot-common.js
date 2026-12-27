import {visibleField} from './pulse-fields.js'
import {insideFountain} from './fountain.js'
import {flashZones,unsafeWalk,walkBudget,walkLocked,warningRadius} from './ground-danger.js'
import {flashThreat} from './flash-danger.js'
import {clearLine} from './nav.js'
import {unsafeFinish} from './counter-risk.js'
import {controlTargets} from './area-control.js'
import {intimidateForecast} from './intimidate-forecast.js'
import {controlEnd,purifyBlast} from './purify.js'
import {tickRate} from './match-clock.js'
import {reactionTime} from './difficulty.js'
import {incomingHits,projectIncoming,teamAid} from './team-aid.js'
import {activateRoam} from './roaming.js'
import {basicBlocked} from './strikes.js'
import {slowed} from './traits.js'
import {riverOrder} from './river-team.js'
import {activeCall} from './signals.js'
import {hunterFinishes} from './hunt-forecast.js'
import {canUseCommon,commonSkills,disruptTarget,executeTargets,flashLanding,smitePreview,smiteThreshold} from './common.js'
import {dist,shieldTotal} from './kits.js'
import {inSight,visibleWarning} from './vision.js'
import {dangerGap,dangerSources} from './river-attacks.js'

function underFire(g,u){
  return g.defenses.some(d=>d.team!==u.team&&d.hp&&d.focus===u&&
    !(d.stun>g.time)&&dist(d,u)<=d.range)
}

// A public warning must persist through the bot's reaction window.
// Emergency shields and direct heals retain their impact deadlines.
const decisions=new WeakMap()
export function rescueTeam(g,u,dt,instantOnly=false){
  if(instantOnly&&u.beam>g.time)return false
  const aid=teamAid(g,u)
  if(!aid?.item||instantOnly)decisions.delete(u)
  if(!aid||instantOnly&&aid.skill!=='Heal'&&aid.skill!=='Rescue')return false
  if(aid.item&&dt!=null){
    const last=decisions.get(u)
    if(!last||last.life!==u.life||last.item!==aid.item||last.target!==aid.target||
        last.targetLife!==aid.target.life||last.reason!==aid.reason||g.time-last.at>dt+1e-8){
      decisions.set(u,{...aid,life:u.life,targetLife:aid.target.life,since:g.time,at:g.time})
      return false
    }
    last.at=g.time
    if(g.time-last.since+1e-8<reactionTime(g,u))return false
    decisions.delete(u)
  }
  if(aid.skill==='Time Flux')return g.cast(u,1)
  return aid.skill==='Heal'?g.useCommon(u):activateRoam(g,u)
}

// While the item is waiting on the bot's reaction delay, keep the
// selected ally in reach. Never reuse an old decision after an interruption.
export function pendingStarburst(g,u){
  const plan=decisions.get(u)
  if(plan?.at===g.time&&plan.skill==='Starburst'&&plan.life===u.life&&plan.target.life===plan.targetLife)
    return plan.target
}

function unsafeGround(g,u,p){
  return insideFountain(p,1-u.team)||
    g.defenses.some(d=>d.team!==u.team&&d.hp&&!(d.stun>g.time)&&dist(d,p)<=d.range)||
    dangerSources(g).some(b=>b.hp&&b.impact&&!b.impact.hit&&b.impact.at>=g.time&&
      dangerGap(p,b.impact)<=.3&&inSight(g,b.impact,u.team))
}

export function exposed(g,u,p,ignore){
  return unsafeGround(g,u,p)||
    g.pulseFields?.some(f=>f!==ignore&&dist(f,p)<=f.radius+.3&&visibleField(g,u,f))||
    g.warnings.some(w=>w.team!==u.team&&dist(w,p)<=w.radius+.3&&visibleWarning(g,w,u))
}

// Include earlier hits and expiring shields, but only override the health
// threshold if the visible strike we can escape delivers the lethal hit.
function lethalStrike(g,u,zone,exit){
  if(!zone.strike)return false
  const hits=incomingHits(g,u)
  const strike=hits?.find(hit=>hit.source===zone.strike)
  if(!strike)return false
  // A partial walk can still escape the higher damage at the center.
  if(exit)strike.power=zone.strike.power(Object.assign(Object.create(u),{x:u.x+exit.x*exit.d,y:u.y+exit.y*exit.d}))
  return projectIncoming(g,u,hits).some(({hit,hp})=>hit===strike&&hp===0)
}

// Save Flash for the last five ticks of a hit that walking cannot avoid.
// Recheck every visible circle, even if the first warning was the only
// one that had been visible long enough to trigger the dodge.
export function dodgeFlash(g,u,zone,at,dt,exit){
  const t=g.time
  if(u.common!=='flash'||at>t+.6+1e-8||u.recall||u.shroud>at&&zone.kind!=='impact'&&zone.kind!=='phantom'&&zone.kind!=='afterglow'||!canUseCommon(g,u))return false
  if(u.immune>at&&['slam','grenade','air'].includes(zone.kind))return false
  const urgent=at<=t+5/tickRate+1e-8
  const wide=dt&&zone.radius+.3>=commonSkills.flash.reach
  if(!urgent&&!wide)return false
  const control=zone.strike?.stun||zone.kind==='judgment'||zone.kind==='impact'
  const low=u.hp+shieldTotal(u,t)<=u.max*.35&&(u.hp<=u.max*.2||control&&!(u.indomitable>at))
  if(!low&&!lethalStrike(g,u,zone,exit))return false
  const zones=flashZones(g,u)
  if(!zones.some(entry=>entry.zone===zone))return false
  const threats=visibleThreats(g,u)
  if(urgent&&blinkAway(g,u,u.spawn,threats,-.5,zones,zone))return true
  if(!wide||walkLocked(g,u)||at<=t+1/tickRate+1e-8)return false
  return blinkAway(g,u,u.spawn,threats,-.5,zones,zone,{at,dt})
}

const visibleThreats=(g,u)=>g.heroes.filter(e=>e.hp&&e.team!==u.team&&!g.concealed(e,u.team))

export function escapeFlash(g,u,home){
  if(u.recall||u.hp>u.max*.25||u.invulnerable>g.time||!canUseCommon(g,u)||
    u.hp+shieldTotal(u,g.time)>u.max*.32||dist(u,home)<8||u.flashCheck>g.time)return false
  u.flashCheck=g.time+.15
  const tower=underFire(g,u),threats=visibleThreats(g,u)
  if(!tower&&!(u.lastFight>g.time-2&&threats.some(e=>dist(e,u)<=Math.max(5.5,e.range+1))))return false
  return blinkAway(g,u,home,threats,tower?-.5:2,flashZones(g,u))
}

// An urgent spell dodge can go sideways or across a bank. A normal
// retreat needs progress toward home as well as distance from pursuers.
function blinkAway(g,u,home,threats,minGain,zones,escape,approach){
  const samples=escape?24:16
  const clearance=p=>Math.min(8,...threats.map(e=>dist(e,p)-e.range))
  const before=clearance(u),angle=Math.atan2(home.y-u.y,home.x-u.x)
  let best=-Infinity,aim
  for(let i=0;i<samples;i++){
    const a=angle+i*2*Math.PI/samples
    const v={x:Math.cos(a),y:Math.sin(a)}
    let from=u
    if(approach){
      // Reserve the final tick for Flash. Walk one step toward a
      // reachable launch point and check again on the next decision.
      if(v.x*(u.x-escape.x)+v.y*(u.y-escape.y)<0)continue
      const d=walkBudget(g,u,v,approach.at-1/tickRate,approach.dt,escape)
      from={x:u.x+v.x*d,y:u.y+v.y*d}
      if(!d||!clearLine(u,from)||unsafeWalk(g,u,escape,v,from,true))continue
    }
    const p=flashLanding(from,v)
    if(!p||dist(p,from)<2.5||unsafeGround(g,u,p)||zones.some(({zone})=>dist(p,zone)<=warningRadius(zone)+.3))continue
    const gain=clearance(p)-before
    const progress=dist(u,home)-dist(p,home)
    if(gain<minGain||!escape&&progress< -1)continue
    const score=gain+progress*.6+(escape ? .25*(dist(p,escape)-escape.radius) : 0)
    // During the approach the projectile is still moving. Check the
    // actual landing again on the tick when Flash can be spent.
    if(score>best&&(approach||flashThreat(g,p,u)?.clear!==false)){best=score;aim=v}
  }
  if(!aim)return false
  if(approach){
    g.walk(u,aim,approach.dt)
    return true
  }
  if(!g.useCommon(u,aim))return false
  u.retreat=true
  return true
}

// Purify must be considered before the ordinary stun gate prevents actions.
export function purifyBot(g,u){
  const t=g.time,until=controlEnd(u)
  if(until<=t||u.recall||g.portal.channel?.u===u||u.beam>t||!canUseCommon(g,u)){
    u.purifyAt=0
    return
  }
  if(!u.purifyAt)u.purifyAt=t+reactionTime(g,u)
  if(t+1e-8<u.purifyAt||until<=t+.25)return
  const blast=purifyBlast(g,u)
  if(blast&&(blast.risk||blast.allies.length))return
  if(g.useCommon(u))u.purifyAt=0
}

export function combatSpell(g,u,dt=1/tickRate){
  if(u.recall||!canUseCommon(g,u))return false
  const key=u.common,t=g.time
  if(key==='disrupt'){
    const d=disruptTarget(g,u)
    if(!d||d.stun>t||d.fortifiedUntil>t||!d.focus?.hp)return false
    // Only invest the cooldown when a hero is actually contesting the tower.
    const contested=g.heroes.some(v=>v.hp&&v.team!==d.team&&dist(v,d)<=d.range&&!g.concealed(v,u.team))
    return contested&&g.useCommon(u)
  }
  if(key==='stun'||key==='intimidate'){
    const hits=controlTargets(g,u).filter(h=>!h.immune)
    if(key==='stun'){
      // Chain on the final tick so a target cannot act between stuns.
      return hits.some(h=>h.channel||!h.held||h.target.stun<=t+1/tickRate+1e-8)&&g.useCommon(u)
    }
    // A repeat cast can replace an ally's 25% penalty with 12.5%.
    // Save the stronger effect unless the caster needs the guard now.
    const emergency=u.hp<u.max*.25
    if(!hits.length)return emergency&&!!intimidateForecast(g,u,dt)&&g.useCommon(u)
    if(!emergency&&hits.some(h=>h.replace))return false
    const fresh=hits.filter(h=>!h.repeat).length
    return (fresh>=2||fresh>0&&u.hp<u.max*.6||emergency)&&g.useCommon(u)
  }
  const enemies=g.heroes.filter(v=>v.team!==u.team&&v.hp&&!(v.invulnerable>t)&&
    dist(u,v)<=15&&!g.concealed(v,u.team))
  if(!enemies.length)return false
  switch(key){
    case 'execute':{
      const hits=executeTargets(g,u)
      return hits.some(hit=>hit.lethal)&&!unsafeFinish(g,u,hits)&&g.useCommon(u)
    }
    case 'frenzy':
      return !u.retreat&&u.next<=t+.3&&enemies.some(v=>dist(u,v)<=u.range&&!basicBlocked(u,v,t))&&g.useCommon(u)
    case 'sprint':
      return (u.retreat||u.hp<u.max*.25||slowed(u,t)||
        enemies.some(v=>v.hp<v.max*.4&&dist(u,v)>u.range&&dist(u,v)<=u.range+5))&&g.useCommon(u)
  }
  return false
}

// A rally can start before a creature spawns. Keep the spell for that
// assignment even if another target enters range on the way to the pit.
export function reserveSmite(g,u){
  const order=activeCall(g,u)?.objective??riverOrder(g,u)?.objective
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
  const aim={smiteUnit:target},hit=smitePreview(g,u,aim)
  return !!hit&&!unsafeFinish(g,u,[hit])&&g.useCommon(u,aim)
}

// A camp order can be cleared by a teammate's call. Check public objectives
// independently and reserve the spell when a nearby fight is underway.
export function secureObjective(g,u,monstersOnly=false){
  if(u.common!=='smite'||u.recall||u.teleport||g.portal.channel?.u===u||!canUseCommon(g,u))return false
  const range=commonSkills.smite.radius
  for(const b of [...g.bosses,g.sprite,g.falcon]){
    if(!b.hp||dist(u,b)>14||g.concealed(b,u.team))continue
    if(dist(u,b)<=range&&b.hp<=smiteThreshold(u,b,g.time)&&g.useCommon(u,{smiteUnit:b}))return true
  }
  // A shot windup skips the normal jungle turn, but can still allow an
  // instant secure. A new team order supersedes the previous camp.
  const call=activeCall(g,u)
  const camp=call?call.objective:monstersOnly?u.camp:null
  if(camp?.kind==='golem'&&!call?.spawnAt&&camp.hp&&!camp.returning&&dist(u,camp)<=range&&
    !g.concealed(camp,u.team)&&camp.hp<=smiteThreshold(u,camp,g.time)&&
    (call||!reserveSmite(g,u))&&!hunterFinishes(g,u,camp))return g.useCommon(u,{smiteUnit:camp})
  if(monstersOnly||!u.jungle)return false
  for(const enemy of g.heroes){
    if(enemy.team===u.team||!enemy.hp||dist(u,enemy)>range)continue
    const aim={smiteUnit:enemy}
    const hit=smitePreview(g,u,aim)
    if(hit?.lethal&&!unsafeFinish(g,u,[hit]))return !reserveSmite(g,u)&&g.useCommon(u,aim)
  }
  return false
}
