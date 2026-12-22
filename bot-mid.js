import {laneCover} from './bot-lane.js'
import {dist} from './kits.js'
import {focusBonus} from './score-signals.js'
import {opponentLevel} from './difficulty.js'
import {lanes} from './lane-routes.js'
import {routeLength} from './nav.js'
import {speedToward} from './movement.js'
import {riverArrival,waveInterval} from './waves.js'
import {targetable} from './targeting.js'

const center=lanes[1][4]
const side=p=>Math.abs(p.x+p.y-100)>22

function threatened(g,u){
  return g.defenses.some(d=>d.team===u.team&&d.lane===1&&d.hp&&d.underAttackUntil>g.time)||
    g.units.some(m=>m.team!==u.team&&m.kind==='minion'&&m.hp&&!m.flight&&m.lane===1&&
      (dist(m,center)<17||dist(m,u)<14)&&!g.concealed(m,u.team))
}

function exposed(g,u,v){
  return targetable(v,g.time)&&!g.concealed(v,u.team)&&!(v.invulnerable>g.time)&&
    !g.defenses.some(d=>d.hp&&d.team===v.team&&dist(v,d)<=d.range)
}

function partner(g,u,v){
  return g.heroes.find(h=>h.team===u.team&&h!==u&&h.hp&&!h.recall&&!h.retreat&&dist(h,v)<16)
}

// Spell range saves part of each leg. Reserve two seconds on arrival
// to actually cast, and bound both journeys using the APK navmesh.
function pickFight(g,u,until){
  const speed=speedToward(g,u,center),budget=(until-g.time-2)*speed
  let best,cost=Infinity
  for(const v of g.heroes){
    if(v.team===u.team||!exposed(g,u,v)||!side(v)||!partner(g,u,v))continue
    const reach=10
    if(dist(u,v)+dist(v,center)>budget+2*reach)continue
    const travel=routeLength(u,v)+routeLength(v,center)-2*reach
    if(travel>budget)continue
    const score=travel+(v.heroCombat>g.time-3?-8:0)+v.hp/v.max*8
    if(score<cost){best=v;cost=score}
  }
  return best
}

// A trip consumes one clear. A lost target, an allied retreat or a
// short clock sends us back to mid, never after an enemy through fog.
export function midOrder(g,u,overridden){
  if(u.hero.lane!=='Mid Lane'||u.lane!==1||g.practice||opponentLevel(g,u)==='Easy')return
  let trip=u.midTrip
  if(overridden||trip&&(trip.life!==u.life||trip.last<g.time-2)){
    u.midTrip=null
    return
  }
  if(!trip){
    if(!(u.midFarmAt>g.time-9)||u.midCheck>g.time||u.hp<u.max*.55||u.mana<u.maxMana*.3||
      u.regroupUntil>g.time||dist(u,center)>16||!Number.isFinite(g.wave))return
    u.midCheck=g.time+.5
    const last=riverArrival(1-u.team,1,g.wave-waveInterval)
    const until=last>g.time?last:riverArrival(1-u.team,1,g.wave)
    // A clear can land in the middle of a duel. Keep lane spacing and
    // retreat decisions until the nearby opponent breaks contact.
    const duel=u.heroCombat>g.time-3?12:6
    if(until<g.time+7||threatened(g,u)||g.target(u,duel,false,true))return
    const enemy=pickFight(g,u,until)
    if(!enemy)return
    u.midFarmAt=null
    trip=u.midTrip={life:u.life,until,enemy}
  }
  trip.last=g.time
  const v=trip.enemy
  if(!trip.back){
    if(u.hp<u.max*.4||!exposed(g,u,v)||!partner(g,u,v))trip.back=true
    else if(!(trip.check>g.time)){
      trip.check=g.time+.4
      const left=trip.until-g.time
      trip.back=threatened(g,u)||routeLength(u,center)>left*speedToward(g,u,center)
    }
  }
  if(trip.back){
    if(dist(u,center)<=10||!side(u)&&threatened(g,u)){
      u.midTrip=null
      return
    }
    return {goal:center}
  }
  return {goal:v,target:g.target(u,12,false,true)}
}

// Between spell rotations, a lone mage should not close into a healthy
// opponent's basic attacks. Keep the next cast in reach and let a nearby
// front line, a focus call or a low target justify committing instead.
export function midSpacing(g,u,v,d,dt){
  if(u.hero.lane!=='Mid Lane'||u.lane!==1||g.practice||opponentLevel(g,u)==='Easy'||
    v.hp<v.max*.35||d>12||u.busy>g.time||u.volley||u.beam>g.time||u.moonUntil>g.time||
    focusBonus(g,u,v)||!u.ranks.some(Boolean)||u.ranks.some((rank,i)=>rank&&u.cd[i]<=g.time))return false
  if(g.heroes.some(a=>a.team===u.team&&a!==u&&a.hp&&!a.retreat&&!a.recall&&dist(a,v)<=d))return false
  const tower=laneCover(g,u)
  if(!tower||dist(u,tower)>28||dist(v,tower)<=dist(u,tower))return false
  if(dist(u,tower)<=tower.range&&d<=u.range)return false
  const gap=Math.min(10,Math.max(u.range,v.range)+2)
  if(d<gap&&dist(u,tower)>2)g.walkTo(u,tower,dt)
  return true
}
