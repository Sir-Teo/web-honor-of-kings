import {skillCost} from './skill-mana.js'
import {lanes} from './lane-routes.js'
import {roamRange} from './roaming.js'
import {linked} from './starburst.js'
import {pursuer,projectSequence} from './team-aid.js'
import {attackHits} from './counter-contacts.js'
import {curtainReady} from './weapons.js'
import {sanctuaryReady} from './sanctuary.js'
import {hymnRadius,tuneRadius} from './song-timing.js'
import {routeLength,clearLine} from './nav.js'
import {springDistance,springWait} from './fountain.js'
import {recallDuration} from './recall.js'
import {firstWave,marchSpeed,riverArrival,vanguardSpeed,waveInterval} from './waves.js'
import {laneForecast} from './lane-impact.js'
import {speedToward} from './movement.js'
import {opponentLevel} from './difficulty.js'
import {basicReady} from './attack-speed.js'
import {dist} from './kits.js'
import {targetable} from './targeting.js'
import {focusBonus} from './score-signals.js'
import {covered,towerHitScale,defenseAttack,nextDefenseFire} from './structures.js'
import {campRadius,laneShareRadius} from './farming.js'

const laneRoles=['Clash Lane','Mid Lane','Farm Lane']
const progress=(team,p)=>team?p.y-p.x:p.x-p.y

// After a clear, stay close enough to share the next wave instead of
// pursuing a fleeing opponent through the jungle. The current target
// has already passed vision checks. Only friendly soldiers can escort.
export function laneRally(g,u,v){
  if(g.practice||g.time<firstWave||g.time>=240||!Number.isFinite(g.wave)||u.roam||
     u.hero.lane!==laneRoles[u.lane]||opponentLevel(g,u)==='Easy'||
     v?.kind==='minion'||v?.sideObjective||progress(u.team,u)<=0)return
  const center=lanes[u.lane][4]
  if(v?.hero&&(progress(u.team,v)<=progress(u.team,u)||dist(v,center)<=laneShareRadius||
     dist(u,v)<=g.attackReach(u)||focusBonus(g,u,v)))return
  if(g.units.some(m=>m.kind==='minion'&&m.team===u.team&&m.lane===u.lane&&m.hp&&
      !m.flight&&dist(u,m)<=laneShareRadius))return
  // Stop inside the collection circle with room for the rear rank.
  // Returning u means hold position until a target or escort arrives.
  if(dist(u,center)>laneShareRadius*.5)return center
  if(!v||v.hero)return u
}

// Regroup on a reinforced wave before it reaches the crystal. An idle
// laner may have a shorter walk across lanes than back to its own wave.
// Let the regular siege order take over once cover reaches the ring.
export function breachRally(g,u){
  if(g.practice||u.hero.lane==='Jungle'||u.retreat||u.recall||u.hp<u.max*.55||
    u.heroCombat>g.time-3||opponentLevel(g,u)==='Easy'||g.bases[u.team].underAttackUntil>g.time)return
  const base=g.bases[1-u.team]
  if(!base.hp||progress(u.team,u)<=0||dist(u,base)<=base.range+1||g.locked(base))return
  let goal,eta,best=Infinity
  for(const m of g.units){
    if(m.team!==u.team||m.kind!=='minion'||!m.hp||m.flight||!m.speed||!m.super&&!m.vanguard)continue
    const gap=dist(m,base)-base.range
    if(gap<0||gap>8*m.speed||dist(u,m)>36)continue
    if(g.defenses.some(d=>d.team===base.team&&d.kind==='tower'&&d.lane===m.lane&&d.hp))continue
    const escort=g.units.some(a=>a!==m&&a.team===u.team&&a.hp&&dist(a,m)<=10&&
      (a.kind==='minion'&&!a.flight&&a.lane===m.lane||a.hero&&a!==u&&!a.retreat&&!a.recall))
    if(!escort)continue
    // Compare times to the firing line. A wave moving toward a laner
    // will meet it sooner than a walk to the troop's current position.
    eta??=(routeLength(u,base)-base.range)/speedToward(g,u,base)
    const wave=gap/m.speed
    if(eta>wave+3)continue
    const score=wave+dist(u,m)/speedToward(g,u,m)
    if(score<best){best=score;goal=m}
  }
  // Meet the wave ahead of its current position without cutting
  // through terrain or crossing the crystal boundary before cover.
  if(!goal?.moving)return goal
  const ahead=Math.min(dist(goal,base)-base.range-1,goal.speed*2,dist(u,goal))
  if(ahead<=0)return goal
  const point={x:goal.x+goal.face.x*ahead,y:goal.y+goal.face.y*ahead}
  if(dist(point,base)<dist(goal,base)&&clearLine(goal,point))return point
  return goal
}

// A breached lane needs an escort before the short-range crystal order
// can take over. Rally to a friendly wave, never to an unseen enemy.
export function jungleEscort(g,u){
  const home=g.bases[u.team],base=g.bases[1-u.team]
  if(u.hp<u.max*.65||u.retreat||u.camp?.boss||u.camp?.aggro||
     home.underAttackUntil>g.time||opponentLevel(g,u)==='Easy'||g.practice||
     !base.hp||dist(u,base)<=base.range)return
  let blocked=0
  for(const d of g.defenses)if(d.kind==='tower'&&d.team===base.team&&d.hp){
    blocked|=1<<d.lane
    if(blocked===7)return
  }
  const allies=g.heroes.filter(h=>h!==u&&h.team===u.team&&h.hp>=h.max*.3&&
    !h.retreat&&!h.recall&&dist(h,base)<=32)
  if(!allies.length)return
  let wave,best=Infinity
  for(const m of g.units){
    if(m.kind!=='minion'||!m.hp||m.flight||m.team!==u.team||
       blocked&(1<<m.lane)||dist(m,base)>32)continue
    if(!allies.some(h=>dist(h,m)<=14))continue
    const d=dist(u,m)
    if(d<best){best=d;wave=m}
  }
  return wave
}

// After lane sharing unlocks, catch an unattended wave before it dies
// to a nearby tower. Don't abandon a buff, boss or pack already in combat.
export function jungleWave(g,u){
  if(g.time<240||u.level<4||u.hp<u.max*.55||u.heroCombat>g.time-3||
    opponentLevel(g,u)==='Easy'||g.practice)return
  const c=u.camp
  if(c&&(!c.wild||c.aggro||dist(u,c)<=6))return
  let nearest,range=18
  for(const m of g.units){
    if(m.kind!=='minion'||m.team===u.team||m.flight||!targetable(m,g.time)||
      m.invulnerable>g.time||m.immune>g.time)continue
    const d=dist(u,m)
    if(d>range||g.concealed(m,u.team))continue
    if(!g.defenses.some(t=>t.hp&&t.team===u.team&&t.lane===m.lane&&dist(t,m)<=t.range+3))continue
    // Leave room for a returning laner, including one just outside XP range.
    if(g.heroes.some(h=>h!==u&&h.hp&&(h.team===u.team?
      !h.roam&&!h.recall&&dist(h,m)<=laneShareRadius+6:
      (dist(h,m)<14||dist(h,u)<12)&&!g.concealed(h,u.team))))continue
    nearest=m
    range=d
  }
  return nearest
}

function farmPartner(g,u){
  if(!u.roam||u.hero.lane!=='Roaming'||u.lane!==2||g.practice||
    opponentLevel(g,u)==='Easy'||u.retreat||u.recall)return
  const h=g.heroes.find(h=>h.team===u.team&&h.hero.lane==='Farm Lane')
  if(h?.hp&&h.lane===2&&!h.roam)return h
}

// A diver reaching the back line matters more than the closest creep.
// Even a fleeing marksman can be protected. Respect focus calls and
// require team vision before comparing enemy positions.
export function peelTarget(g,u,v){
  if(v?.hero&&focusBonus(g,u,v))return
  // Starburst can pick any role. Protect that teammate from a visible
  // pursuer even when a closer minion would win the normal target scan.
  if(u.link&&linked(u)&&!g.practice&&!u.retreat&&!u.recall&&opponentLevel(g,u)!=='Easy'){
    const attacker=pursuer(g,u.link.ally)
    if(attacker&&targetable(attacker,g.time)&&dist(u,attacker)<=14&&g.canPressure(u,attacker))return attacker
  }
  const h=farmPartner(g,u)
  if(!h||!(h.heroCombat>g.time-3)||dist(u,h)>14)return
  // Before escort duty starts, turn back only for a wounded carry
  // retreating or below the same health threshold as the speed aura.
  if(g.time<240&&(h.hp>=h.max||!h.retreat&&h.hp>=h.max*.55))return
  let closest=5,target
  for(const e of g.heroes){
    if(e.team===u.team||!targetable(e,g.time)||
      g.concealed(e,u.team)||!g.canPressure(u,e))continue
    const d=dist(e,h)
    if(d<closest&&dist(u,e)<=14){closest=d;target=e}
  }
  return target
}

// A wounded partner can be inside the equipment aura but outside
// both songs. Stay in pulse range while the heal is usable or active.
function escortRange(u,h,t){
  if(u.hero.id===184&&h.hp<h.max){
    const ready=i=>u.ranks[i]&&u.cd[i]<=t&&u.mana>=skillCost(u,i)
    if(u.songEnd>t||h.hp<h.max*.8&&ready(0))return hymnRadius
    if(u.tuneEnd>t||h.hp<h.max*.5&&ready(2))return tuneRadius
  }
  return roamRange
}

// Between pushes, stay a few steps ahead of the returning marksman.
// Walking alone to the next tower can clear a wave before its main
// earner arrives and leave both heroes without cover for the next fight.
export function escortCarry(g,u,v){
  if(g.time<240||u.hp<u.max*.45||u.heroCombat>g.time-3||v?.sideObjective||v?.boss)return
  const h=farmPartner(g,u)
  if(!h||h.recall||h.retreat||dist(h,h.spawn)<12)return
  const gap=dist(u,h),range=escortRange(u,h,g.time)
  if(gap>36||gap<range-2)return
  const ahead=progress(u.team,u)>progress(u.team,h)
  if(!ahead&&gap<=range)return
  if(v){
    if(dist(v,h)<=laneShareRadius)return
    if(v.hero&&(dist(u,v)<=g.attackReach(u)||focusBonus(g,u,v)||v.hp<v.max*.25))return
    if(v.kind==='minion'&&dist(u,v)<=u.range)return
    if(g.defenses.some(d=>d.hp&&d.team===u.team&&dist(d,v)<=d.range+3))return
    if(v.kind==='tower'||v.kind==='base'){
      if(dist(u,v)<=v.range||covered(g,v)&&dist(h,v)<=v.range+roamRange)return
    }
  }
  // Keep helping a nearby ally, especially a jungler contesting the river.
  if(g.heroes.some(a=>a!==u&&a!==h&&a.team===u.team&&a.hp&&!a.retreat&&!a.recall&&dist(u,a)<=roamRange))return
  // Leave a unit of slack inside the aura for turns and attack stops.
  return gap>range-1?h:u
}

// When the marksman is just about to arrive, wait to clear a safe wave.
// Use the ally's actual movement and heading, never a future path or order.
function waitForFarm(g,u,m){
  if(!u.roam||u.hero.lane!=='Roaming'||m.kind!=='minion'||m.lane!==2||u.lane!==2||m.flight||
    u.hp<u.max*.5||u.heroCombat>g.time-3||dist(u,m)>12)return
  const carry=g.heroes.find(h=>h.team===u.team&&h.hero.lane==='Farm Lane')
  if(!carry?.hp||!carry.moving||carry.recall||carry.retreat||carry.roam||carry.lane!==2)return
  const d=dist(carry,m),gap=d-laneShareRadius
  if(gap<=0||gap>10)return
  const approach=((m.x-carry.x)*carry.face.x+(m.y-carry.y)*carry.face.y)/d
  if(approach<.8||gap>2*approach*g.walkSpeed(carry))return
  if(g.defenses.some(t=>t.hp&&(dist(t,m)<=t.range||t.team!==u.team&&dist(t,u)<=t.range)))return
  for(const h of g.heroes){
    if(!h.hp||h===u)continue
    if(h.team===u.team){
      if(!h.roam&&dist(h,m)<=laneShareRadius)return
    }else if((dist(h,u)<=14||dist(h,m)<=12)&&!g.concealed(h,u.team))return
  }
  // Don't keep waiting if the ally is slowed or turns into a wall.
  m.farmWaitUntil??=g.time+2
  if(g.time<m.farmWaitUntil)return {target:m,wait:true}
}

// A shot can still be in flight when its owner leaves sharing range.
// A support finishing it there loses the carry's entire local payout.
// Yield briefly to a committed attack while the river remains clear.
function waitForFalcon(g,u,f){
  if(!u.roam||u.lane!==2||!f.hp||u.hp<u.max*.5||u.heroCombat>g.time-3)return
  const carry=g.heroes.find(h=>h.team===u.team&&h.hero.lane==='Farm Lane')
  if(!carry?.hp||carry.recall||carry.retreat||carry.roam||carry.lane!==2||f.hp>carry.atk*3)return
  const d=dist(carry,f)
  if(d<=campRadius||d>14)return
  if(g.heroes.some(h=>h.team!==u.team&&h.hp&&(dist(h,f)<16||dist(h,u)<12)&&!g.concealed(h,u.team)))return
  // A projectile may already have landed while the shooter is reloading.
  // Limit the hold to one per Falcon life. A timeout on an earlier
  // spawn must not prevent a fresh handoff at the next spawn.
  if(u.falconWaitLife!==f.life){
    const recovering=f.aggro===carry&&carry.next>g.time
    if(!recovering&&!g.shots.some(s=>s.u===carry&&s.v===f&&s.life===f.life&&!s.done))return
    u.falconWaitLife=f.life
    u.falconWaitUntil=g.time+1.5
  }
  if(u.falconWaitUntil>g.time)return {target:f,wait:true}
}

// If the Falcon or the shooter moves beyond payout range, close
// the gap between attacks when an ally might finish it. Preserve release,
// lane income and the option to back off from a visible contest.
function collectFalcon(g,u,f){
  if(u.hero.lane!=='Farm Lane'||u.lane!==2||u.hp<u.max*.5||u.heroCombat>g.time-3||
     u.retreat||u.recall||!u.action?.startsWith('Atk')||u.swingMotion?.strafe!=null||
     u.swingMotion?.contact>g.time||!f.hp||g.concealed(f,u.team))return
  const gap=dist(u,f)
  if(gap<=campRadius||gap>14||f.impact&&!f.impact.hit)return
  if(!g.heroes.some(h=>h!==u&&h.hp&&h.team===u.team&&!h.retreat&&!h.recall&&
    dist(h,f)<=Math.max(campRadius,h.range)+.5))return
  if(g.heroes.some(h=>h.hp&&h.team!==u.team&&(dist(h,f)<16||dist(h,u)<12)&&!g.concealed(h,u.team)))return
  if(g.defenses.some(d=>d.team!==u.team&&d.hp&&dist(u,d)<=d.range+gap-campRadius+.5&&!covered(g,d)))return
  return {target:f,collect:f}
}

// An allied hit can draw the Falcon away from a marksman waiting at
// tower range. Approach before spending a long cast outside XP range.
// Siege still checks the new target before the bot can take a step.
function joinFalcon(g,u,defender){
  const f=g.falcon
  if(u.hero.lane!=='Farm Lane'||u.lane!==2||u.roam||u.hp<u.max*.55||u.retreat||u.recall||
    dist(u,f)>14||g.concealed(f,u.team))return
  if(defender&&dist(u,defender)<=g.attackReach(u))return
  const ally=f.aggro
  if(!ally?.hp||ally===u||ally.team!==u.team||ally.retreat||ally.recall||
    dist(ally,f)>Math.max(ally.range,campRadius)+.5||f.impact&&!f.impact.hit)return
  if(defender&&!g.defenses.some(d=>d.team!==u.team&&d.kind==='tower'&&d.hp&&!(d.stun>g.time)&&
    dist(d,defender)<=d.range&&!covered(g,d)))return
  if(g.heroes.some(h=>h.hp&&h.team!==u.team&&(dist(h,f)<14||dist(h,u)<=Math.max(8,h.range+1))&&
    !g.concealed(h,u.team)))return
  if(g.units.some(m=>m.kind==='minion'&&m.lane===2&&m.team!==u.team&&m.hp&&!m.flight&&
    dist(m,u)<=16&&!g.concealed(m,u.team)))return
  if(dist(u,f)>campRadius&&f.hp>u.atk*3)return {target:f,collect:f}
  return {target:f}
}

// A nearer soldier can win the ordinary target scan even when a fleeing
// hero is one shot away. Don't leave the wave or spend a skill to chase.
function finishRival(g,u,reach){
  for(const v of g.heroes){
    if(v.team===u.team||v.hp>=v.max*.25||!targetable(v,g.time))continue
    const d=dist(u,v)
    if(d>reach||g.concealed(v,u.team,null,u)||!g.canAutoAttack(u,v))continue
    const hits=attackHits(g,u,v,d,h=>h===v).targets.get(v)
    if(!hits)continue
    const end=projectSequence(g,v,hits,v,u.team).at(-1)
    if(end?.hp===0&&!curtainReady(v,end.hit.at)&&!sanctuaryReady(v,end.hit.at))return v
  }
}

// Pick from visible lane units only. A team order, a nearby dive or a
// vulnerable opponent can take precedence over a routine farm decision.
export function lanePlan(g,u,current){
  if(g.practice||u.hero.lane==='Jungle'||opponentLevel(g,u)==='Easy'||!current)return
  if(current===g.falcon){
    if(u.roam)return waitForFalcon(g,u,current)
    if(!basicReady(u,g.time))return collectFalcon(g,u,current)
    if(current.hp&&current.aggro&&dist(u,current)>campRadius)return joinFalcon(g,u)
    return
  }
  if(u.hero.lane==='Roaming'||u.roam)return waitForFarm(g,u,current)
  if(current.kind==='tower'||current.kind==='base'||current.boss)return
  if(current.hero&&(focusBonus(g,u,current)||current.hp<current.max*.25||
    u.range>5&&dist(u,current)<=Math.min(4,current.range)))return
  if(current.hero&&g.falcon?.hp){
    const assist=joinFalcon(g,u,current)
    if(assist)return assist
  }
  const reach=g.attackReach(u),ready=basicReady(u,g.time)
  if(ready&&current.kind==='minion'){
    const rival=finishRival(g,u,reach)
    if(rival)return {target:rival,finish:true}
  }
  const opening=g.time<240
  // Keep the back rank in reward range between shots after laning ends
  // only when the marksman is already clearing an uncontested wave.
  const collecting=!opening&&!ready&&u.hero.lane==='Farm Lane'&&u.lane===2&&
    current.kind==='minion'&&current.lane===2&&dist(u,current)<=reach&&
    u.hp>=u.max*.55&&u.range>5&&!(u.heroCombat>g.time-3)&&
    !g.heroes.some(h=>h.hp&&h.team!==u.team&&dist(u,h)<=18&&!g.concealed(h,u.team))
  if(!ready&&!opening&&!collecting)return
  const limit=opening||collecting?Math.max(14,reach):reach
  let best,finish,back,wait,doomed
  let lowest=Infinity
  let cost=Infinity,backRange=laneShareRadius-.5
  for(const m of g.units){
    if(m.kind!=='minion'||m.team===u.team||m.lane!==u.lane||m.flight||
      !targetable(m,g.time)||g.damageBlocked(m))continue
    const d=dist(u,m)
    if(d>limit||g.concealed(m,u.team))continue
    if(ready&&d<=reach){
      const forecast=laneForecast(g,u,m,d)
      if(forecast.wait)wait=m
      if(forecast.hp<=0){
        if(m===current)doomed=m
        continue
      }
      if(forecast.hp<=forecast.damage&&forecast.hp<lowest){
        finish=m
        lowest=forecast.hp
      }
    }
    if(!opening&&!collecting)continue
    if(d>backRange){back=m;backRange=d}
    const priority=Math.max(0,d-reach)+m.hp/m.max
    if(priority<cost){best=m;cost=priority}
  }
  if(finish)return {target:finish,finish:true}
  if(wait&&!current.hero)return {target:wait,wait:true}
  if(!best)return doomed?{target:doomed,wait:true}:undefined
  // Don't chase a laner past a wave while the first ultimate is at stake.
  // A ranged hero can step up between attacks to share both back ranks.
  if(back&&u.range>5&&u.hp>=u.max*.55&&!ready&&
    !g.defenses.some(d=>d.hp&&d.team!==u.team&&dist(d,back)<=d.range&&!covered(g,d))){
    if(collecting)return {target:current,collect:back}
    if(dist(u,best)<=reach)return {target:best,collect:back}
    // When only the enemy hero is in range, keep attacking that hero
    // and use the gap between shots to get inside the reward radius.
    if(current.hero&&dist(u,current)<=reach&&
       (canCollectUnderTower(g,u,backRange)||canCollectBehindSupport(g,u,back,backRange)))
      return {target:current,collect:back}
  }
  if(opening&&(!current.hero||dist(u,best)<=reach||dist(u,current)>reach))return {target:best}
}

// An escort can cover a small step toward a dying caster even at the
// river. Allow space for melee engages and stay outside ranged attacks.
function canCollectBehindSupport(g,u,back,distance){
  if(u.hero.lane!=='Farm Lane'||u.lane!==2||u.roam||u.hp<u.max*.75||
     distance<=laneShareRadius-.15||distance>laneShareRadius+1||
     !u.action?.startsWith('Atk')||u.swingMotion?.contact>g.time||u.swingMotion?.strafe!=null)return false
  const travel=distance-(laneShareRadius-.15)
  if(!g.heroes.some(h=>h.team===u.team&&h.roam&&h.hp>=h.max*.5&&!h.recall&&!h.retreat&&
     !(h.stun>g.time)&&dist(u,h)<=7&&dist(h,back)+2<distance))return false
  return !g.heroes.some(h=>h.team!==u.team&&h.hp&&!g.concealed(h,u.team)&&
    dist(u,h)<travel+Math.max(5,g.attackReach(h)+1))
}

function canCollectUnderTower(g,u,distance){
  const travel=distance-(laneShareRadius-.5)
  const protectedStep=g.defenses.some(d=>d.hp&&d.kind==='tower'&&d.team===u.team&&d.lane===u.lane&&
    !(d.stun>g.time)&&dist(u,d)+travel<=d.range)
  if(!protectedStep)return false
  return !g.heroes.some(h=>h.hp&&h.team!==u.team&&dist(u,h)<travel+Math.max(4,u.range*.55)&&!g.concealed(h,u.team))
}

// A laner can recover enough during Recall to reach an imminent Dew
// safely. Recheck the route and visible threats every step of the return.
export function laneDew(g,u){
  if(g.practice||g.time>=240||u.nimbus||u.hero.lane==='Jungle'||u.hero.lane==='Roaming'||
    u.roam||opponentLevel(g,u)==='Easy'||u.hp<u.max*.35||u.mana<u.maxMana*.25||
    u.lastFight>g.time-3)return
  const drop=g.dew.find(d=>d.tower.team===u.team&&d.tower.lane===u.lane)
  if(!drop?.tower.hp||drop.tower.stun>g.time)return
  const d=dist(u,drop)
  if(d>18||d>dist(u,drop.tower))return
  // Leave an ongoing Recall alone once the pickup has been spent.
  // resumeLaneTime handles an urgent defense during a healing pulse.
  if(u.dewUntil>g.time&&d<=2){
    if(u.recall)return
  }else{
    if(drop.ready-g.time>6)return
    const travel=routeLength(u,drop)
    if(travel>18)return
    const arrival=g.time+travel/speedToward(g,u,drop)
    // Channel safely behind the tower until departure. If Recall would
    // finish first, allow up to one second of waiting at the pickup.
    const wait=drop.ready-arrival
    if(wait>1||wait>0&&u.recall>g.time+wait)return
    const pickup=Math.max(arrival,drop.ready)
    // Leave time for three pulses before the next clash. Predict it from
    // the public wave clock without consulting any minions under fog.
    const wave=g.wave-waveInterval
    if(wave>=firstWave&&Number.isFinite(wave)){
      const clash=riverArrival(1-u.team,u.lane,wave)
      if(clash>=g.time-5&&clash<pickup+2)return
    }
  }
  if(g.heroes.some(h=>h.hp&&h.team!==u.team&&!g.concealed(h,u.team)&&
    (dist(h,drop.tower)<=drop.tower.range||Math.min(dist(h,u),dist(h,drop))<=Math.max(8,h.range+2))))return
  return drop
}

// A retreating laner can hold the edge of reward range for an incoming
// tower kill. Keep the usual Recall timer and leave as soon as it is safe.
export function holdTowerShare(g,u){
  if(g.practice||g.time>=240||u.lastFight>g.time-.5||u.roam||u.hero.lane==='Jungle'||
    u.hero.lane==='Roaming'||opponentLevel(g,u)==='Easy')return false
  const d=g.defenses.find(d=>d.team===u.team&&d.lane===u.lane&&d.tier===3&&d.hp)
  if(!d||d.stun>g.time||dist(u,d)>6||dist(u,u.spawn)>dist(d,u.spawn)-2)return false
  const m=d.focus
  if(m?.kind!=='minion'||m.flight||!targetable(m,g.time)||dist(m,d)>d.range)return false
  const gap=laneShareRadius-dist(m,u)
  if(gap<0||gap>.3||g.concealed(m,u.team))return false
  const bolt=g.shots.find(s=>!s.done&&s.u===d&&s.v===m&&s.life===m.life)
  if(!bolt&&d.next>g.time+.5||m.hp>(bolt?.damage??defenseAttack(d,nextDefenseFire(d,g.time)))*towerHitScale(m))return false
  if(g.shots.some(s=>!s.done&&s.v===u&&s.life===u.life))return false
  return !g.heroes.some(h=>h.hp&&h.team!==u.team&&
    (dist(h,d)<=d.range||dist(h,u)<=Math.max(12,h.range+3))&&!g.concealed(h,u.team))
}

// While healing at the outer tower, the last friendly soldier can die and
// take team vision with it. Remember only an arrival estimate for that
// healing window. Never follow a minion's coordinates under fog.
const incoming=new WeakMap()
export function resumeLaneTime(g,u){
  if(g.practice||g.time>=240||u.nimbus||u.hero.lane!==laneRoles[u.lane]||
    u.roam||opponentLevel(g,u)==='Easy')return 0
  const healing=Math.max(u.dewUntil||0,u.sharedDewUntil||0,u.recoverUntil||0)
  if(healing<=g.time)return 0
  const tower=g.defenses.find(d=>d.team===u.team&&d.tier===3&&d.lane===u.lane&&d.hp)
  if(!tower||tower.stun>g.time||dist(u,tower)>6)return 0
  let nearest=Infinity
  for(const m of g.units){
    if(m.kind!=='minion'||m.team===u.team||m.lane!==u.lane||m.flight||
      !targetable(m,g.time)||g.concealed(m,u.team))continue
    nearest=Math.min(nearest,dist(tower,m))
  }
  const close=nearest<=tower.range+2
  if(Number.isFinite(nearest)){
    const travel=(nearest-tower.range)/marchSpeed(u.lane,g.time)
    if(!close&&travel<=recallDuration){
      incoming.set(u,{life:u.life,tower,healing,arrival:g.time+travel})
    }else incoming.delete(u)
  }
  // Stay back only for a wave that could arrive during a normal Recall.
  // Require more health when the tower isn't already about to fire.
  if(u.hp<u.max*(close?.45:.55)||u.mana<u.maxMana*.25)return 0
  if(g.heroes.some(h=>h.team!==u.team&&h.hp&&(dist(h,tower)<=tower.range||
    dist(h,u)<=Math.max(8,h.range+1))&&!g.concealed(h,u.team)))return 0
  if(close)return 3
  const last=incoming.get(u)
  if(!last||last.life!==u.life||last.tower!==tower||last.healing!==healing||last.arrival<g.time)return 0
  return Math.max(3,last.arrival-g.time+1)
}

// Two laners backing off at once can leave the opening wave fighting
// unattended. Pause at the edge of XP range while recovering, without
// following the minions back into the fight.
export function holdWaveShare(g,u,d){
  if(g.time>=240||u.roam||u.hero.lane==='Roaming'||u.hp<u.max*.45||
    u.lastFight>g.time-1||dist(u,d)>d.range||d.stun>g.time)return false
  if(!g.units.some(m=>m.kind==='minion'&&m.team!==u.team&&m.lane===u.lane&&!m.flight&&
    targetable(m,g.time)&&dist(m,u)<=laneShareRadius&&dist(m,u)>=laneShareRadius-.5&&
    dist(m,d)>d.range&&!g.concealed(m,u.team)))return false
  if(g.shots.some(s=>!s.done&&s.v===u&&s.life===u.life))return false
  return !g.heroes.some(h=>h.hp&&h.team!==u.team&&dist(u,h)<=Math.max(12,h.range+3)&&!g.concealed(h,u.team))
}

// A ranged opponent can poke a recovering hero who stops two units in
// front of a tower without ever entering its ring. Use the APK healing
// flower behind it for cover between waves, even before the flower opens.
export function regroupShelter(g,u,tower){
  if(g.time>=240||u.hp>=u.max*.55||tower.tier!==3||dist(u,tower)>tower.range||
    u.hero.lane!==laneRoles[u.lane])return
  const drop=g.dew.find(d=>d.tower===tower)
  if(!drop||dist(tower,drop)>tower.range||!g.heroes.some(h=>h.hp&&h.team!==u.team&&h.range>5&&
    dist(h,tower)<=tower.range+h.range&&!g.concealed(h,u.team)&&dist(h,drop)>dist(h,tower)))return
  // Stay in collection range if backing off would sacrifice a visible
  // minion. Stop moving toward the opponent once behind the tower.
  if(g.units.some(m=>m.kind==='minion'&&m.team!==u.team&&m.lane===u.lane&&!m.flight&&
    targetable(m,g.time)&&dist(u,m)<=laneShareRadius&&dist(drop,m)>laneShareRadius&&
    !g.concealed(m,u.team)))return
  return drop
}

// A tower can finish a minion just beyond XP range while its laner
// heals behind it. Stay under cover, and never step up into a dive.
export function towerFarm(g,u,d){
  if(u.hp<u.max*.3||!(u.dewUntil>g.time||u.sharedDewUntil>g.time||u.recoverUntil>g.time))return
  const m=d.focus
  if(m?.kind!=='minion'||m.flight||!targetable(m,g.time)||dist(u,d)>6||
    dist(d,m)>d.range||g.concealed(m,u.team))return
  if(g.heroes.some(h=>h.team!==u.team&&h.hp&&dist(h,d)<=d.range&&!g.concealed(h,u.team)))return
  return m
}

// Use the surviving lane defenses after the opening. A hero who is already
// behind the front tower should not run through the enemy to reach it.
export function laneCover(g,u){
  let cover
  for(const d of g.defenses){
    if(d.team!==u.team||d.lane!==u.lane||!d.hp||d.stun>g.time)continue
    if(d.tier!==3&&g.time<240)continue
    if(dist(u,u.spawn)+d.range<dist(d,u.spawn))continue
    if(!cover||d.tier>cover.tier)cover=d
  }
  return cover
}

// In a solo opening trade, two or more minions turning on one hero can
// force a recall before the wave pays out. Count only visible attackers
// already in range, and never use a previous life's retaliation.
function underWaveFire(g,u){
  let count=0
  for(const m of g.units){
    const r=m.retaliation
    if(r?.attacker!==u||r.life!==u.life||r.until<=g.time||!m.hp||m.stun>g.time||
      dist(m,u)>m.range||g.concealed(m,u.team))continue
    if(++count===2)return true
  }
  return false
}

// Hold briefly for Recovery on arrival. Keep distant retreats on the
// side lanes from sending a rotating hero back across the whole map.
export function regroup(g,u,current){
  const mid=u.hero.lane==='Mid Lane'&&u.lane===1
  if(g.practice||u.hero.lane==='Jungle'||opponentLevel(g,u)==='Easy')return
  if(current?.hero&&focusBonus(g,u,current))return
  const active=u.regroupUntil>g.time
  if(!active){
    // Leave an extra health margin when several enemies can hit us
    // together. In a fair trade, keep farming down to the usual threshold.
    if(u.hp>=u.max*.7)return
    // A closer minion or tower can win target selection during a trade.
    // Check for a visible opponent still in reach before staying to farm.
    if(!current?.hero){
      if(!(u.heroCombat>g.time-3)&&!(mid&&u.hp<u.max*.45))return
      current=g.target(u,12,false,true)
      if(!current||focusBonus(g,u,current))return
    }
    let allies=0,enemies=0
    for(const h of g.heroes){
      if(!h.hp||dist(h,u)>12)continue
      if(h.team===u.team)allies++
      else if(!g.concealed(h,u.team))enemies++
    }
    if(enemies<=allies){
      if(u.hp>=u.max*.55)return
      const health=u.hp/u.max,opponent=current.hp/current.max
      if(opponent<health+.2){
        if(allies!==1||enemies!==1)return
        // Break off an even melee trade before a forced trip home
        // costs the next wave. Keep fighting a finishable opponent.
        const costly=g.time<240&&u.lane===0&&u.hero.lane==='Clash Lane'&&
          health<.4&&opponent>=.25&&opponent>=health
        if(!costly&&(u.level!==1||opponent<=health||!underWaveFire(g,u)))return
      }
    }
  }
  const tower=laneCover(g,u)
  if(!tower)return
  // On PVP_16 the opposing Clash outer towers are 39 units apart.
  // A melee hero at the enemy ring is already beyond the usual cutoff.
  if(dist(u,tower)>30&&!g.defenses.some(d=>d.team!==u.team&&d.lane===u.lane&&
    d.tier===3&&d.hp&&dist(u,d)<=d.range+u.range+1.2))return
  // Defend a dive or collect a safe wave. During an active trade a
  // closer minion can hide a pursuer still outside the tower ring.
  if(current&&dist(tower,current)<=tower.range){
    if(current.kind!=='minion'||!(u.heroCombat>g.time-3)||dist(u,tower)<=tower.range)return
    const pursuer=g.target(u,12,false,true)
    if(!pursuer||dist(tower,pursuer)<=tower.range)return
  }
  if(!active)u.regroupUntil=g.time+Math.min(7,dist(u,tower)/speedToward(g,u,tower)+2)
  return tower
}

// A wounded laner can get stuck trading at the high-ground tower
// while Recovery is down. Walk back between waves if a round trip
// fits before the next visible minion reaches firing range.
export function canHealBetweenWaves(g,u){
  const t=g.time
  if(g.practice||u.hero.lane!==laneRoles[u.lane]||u.roam||u.portalRotation||
     u.hp>=u.max*.45||u.lastFight>t-3||u.dewUntil>t||u.sharedDewUntil>t||
     u.recoverUntil>t||u.recoveryReady<=t||opponentLevel(g,u)==='Easy')return false
  const tower=g.defenses.find(d=>d.team===u.team&&d.lane===u.lane&&d.tier===1)
  if(!tower?.hp||tower.stun>t||tower.underAttackUntil>t||dist(u,tower)>tower.range||
     g.bases[u.team].underAttackUntil>t)return false
  if(g.heroes.some(e=>e.team!==u.team&&e.hp&&dist(e,u)<=Math.max(8,e.range+1)&&!g.concealed(e,u.team))||
     g.shots.some(s=>s.v===u&&s.life===u.life&&!s.done))return false
  const speed=speedToward(g,u,u.spawn)
  const walk=springDistance(u,speed*recallDuration)/speed
  if(walk>recallDuration)return false
  // Estimate the return at ordinary speed, without counting the
  // temporary platform bonus or waiting for natural regeneration.
  const trip=walk+springWait(u)+routeLength(u.spawn,tower)/speed
  if(t+trip>=u.recoveryReady)return false
  for(const m of g.units){
    if(m.kind!=='minion'||m.team===u.team||!m.hp||m.flight||m.lane!==u.lane||g.concealed(m,u.team))continue
    const pace=m.vanguard?m.speed??vanguardSpeed:marchSpeed(m.lane,t+trip,m.marchBase)
    if(dist(m,u)<=laneShareRadius||dist(m,tower)<=tower.range+pace*trip)return false
  }
  return true
}

// The small home camp behind the Farm outer tower is Fire Beak for blue
// and Spiketail for red on PVP_16. Leave the first circuit to the jungler.
export function farmCamp(g,u){
  if(u.hero.lane!=='Farm Lane'||g.practice||g.time<240||u.lane!==2||u.roam||
     u.range<=5||u.retreat||u.hp<u.max*.55||u.heroCombat>g.time-3||
     opponentLevel(g,u)==='Easy')return
  const kind=u.team?'spiketail':'firebeak'
  const camp=g.camps.find(c=>c.side===u.team&&c.buff===kind)
  if(!camp?.hp||camp.returning||dist(u,camp)>16||g.concealed(camp,u.team)||
     camp.aggro&&camp.aggro!==u)return
  for(const h of g.heroes){
    if(!h.hp)continue
    if(h.team===u.team){
      if(h.hero.lane==='Jungle'&&(h.camp===camp||dist(h,camp)<24))return
    }else if((dist(h,u)<16||dist(h,camp)<16)&&!g.concealed(h,u.team))return
  }
  // A visible wave approaching the outer tower always takes priority.
  const tower=g.defenses.find(d=>d.team===u.team&&d.lane===2&&d.tier===3)
  if(g.units.some(m=>m.kind==='minion'&&m.team!==u.team&&m.hp&&m.lane===2&&
    (dist(m,u)<20||tower&&dist(m,tower)<22)&&!g.concealed(m,u.team)))return
  if(camp.aggro===u)return camp
  const wave=g.wave-waveInterval
  if(wave>=firstWave&&Number.isFinite(wave)){
    const clash=riverArrival(1-u.team,2,wave)
    if(clash>g.time-2&&clash<g.time+10)return
  }
  return camp
}
