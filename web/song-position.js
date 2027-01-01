import {skillCost} from './skill-mana.js'
import {dist} from './kits.js'
import {clearLine} from './nav.js'
import {crossesRing} from './ground-route.js'
import {opponentLevel} from './difficulty.js'
import {exposed,pendingStarburst} from './bot-common.js'
import {canUseRoam,roamRange} from './roaming.js'
import {linked,linkWarning} from './starburst.js'
import {trackedStride} from './stride.js'
import {healingForecast} from './recovery.js'
import {insideFountain} from './fountain.js'
import {unsafeWalk,walkLocked} from './ground-danger.js'
import {hymnInterval,hymnRadius,tuneInterval,tuneRadius} from './song-timing.js'

function nearbyThreats(g,u){
  return g.heroes.filter(e=>e.team!==u.team&&e.hp&&dist(e,u)<=Math.max(12,e.range+6)&&!g.concealed(e,u.team))
}

// Stay outside visible attack ranges on the way in. If someone is
// already attacking the support, only allow steps that open the gap.
function safeApproach(g,u,point,threats){
  if(!clearLine(u,point))return false
  for(const d of g.defenses){
    if(d.team!==u.team&&d.hp&&crossesRing(u,point,d))return false
  }
  for(const e of threats){
    const range=Math.max(4,e.range)+(u.hp<u.max*.65?2:1)
    if(threats.length>1||dist(e,u)<=range){
      if((point.x-u.x)*(e.x-u.x)+(point.y-u.y)*(e.y-u.y)>0)return false
    }else if(crossesRing(u,point,{x:e.x,y:e.y,range}))return false
  }
  for(let i=1;i<=4;i++){
    if(exposed(g,u,{x:u.x+(point.x-u.x)*i/4,y:u.y+(point.y-u.y)*i/4}))return false
  }
  return true
}

// Choose a short step inside a healing circle. Pulses are sent at the
// start of each interval, so the final half-second has no heal left.
export function songPosition(g,u,target){
  const t=g.time
  if(g.practice||u.retreat||u.recall||u.hp<u.max*.45||u.bomb||opponentLevel(g,u)==='Easy')return
  const hymn=u.song?.left>0&&u.songEnd-hymnInterval>t
  const tune=u.tune?.left>0&&u.tuneEnd-tuneInterval>t
  const ready=i=>u.ranks[i]&&u.cd[i]<=t&&u.mana>=skillCost(u,i)&&
    !(u.silence>t||u.busy>t||u.shotReady>t)
  const first=!hymn&&ready(0),ultimate=!tune&&ready(2)
  if(!hymn&&!tune&&!first&&!ultimate)return
  const nearby=[]
  let speed
  let move=false,stay=false
  for(const h of g.heroes){
    if(h===u||h.team!==u.team||!h.hp||h.recall||h.teleport||h.bomb||dist(h,h.spawn)<8)continue
    const hp=h.hp/h.max
    if(hp>=.95)continue
    const gap=dist(u,h)
    if(gap>tuneRadius+3)continue
    function include(radius,end,active){
      if(gap>radius+3)return
      const missing=gap>radius+1e-8
      const edge=active&&!missing&&hp<.9&&gap>=radius-.7
      if(active&&!missing&&hp<.9&&gap>=radius-1.2)stay=true
      if(missing&&hp>=.8)return
      if(missing&&active){
        speed??=g.walkSpeed(u)
        if(gap-radius>=speed*(end-t))return
      }
      if(missing||edge)move=true
      nearby.push({h,radius,missing,edge,weight:(1-hp)*(active?2:1)})
    }
    if(hymn||first&&hp<.5)include(hymnRadius,hymn?u.songEnd-hymnInterval:Infinity,hymn)
    if((tune||ultimate&&hp<.5)&&hp<u.hp/u.max)include(tuneRadius,tune?u.tuneEnd-tuneInterval:Infinity,tune)
  }
  // Don't walk off just before a pulse. A nearby opponent still gets
  // an attack or Earworm, and higher-priority calls bypass this choice.
  if(!stay&&!move)return
  // Two visible opponents can combine spells from beyond their basic
  // attack ranges. Keep moving away from both instead of holding still.
  const threats=nearbyThreats(g,u)
  const hold=stay&&threats.length<2&&(!target||dist(u,target)>u.range&&!target.hero)&&!exposed(g,u,u)?u:null
  if(!move)return hold
  // Leave Earworm available to interrupt a visible attacker first.
  if(target?.hero&&ready(1)&&dist(u,target)<=u.range)return
  let best=0,goal
  // Rotate around the injured teammate as well as travelling straight
  // toward them. A side step can keep two allies in the same song.
  for(const {h,radius,edge,missing} of nearby){
    if(!missing&&!edge)continue
    const bearing=Math.atan2(u.y-h.y,u.x-h.x)
    for(const turn of [0,.25,-.25,.5,-.5]){
      const a=bearing+turn
      const point={x:h.x+Math.cos(a)*(radius-1),y:h.y+Math.sin(a)*(radius-1)}
      const distance=dist(point,u)
      if(distance>4)continue
      let score=-distance*.04
      for(const item of nearby){
        const d=dist(point,item.h)
        const inside=d<=item.radius+1e-8
        if(inside&&item.missing)score+=item.weight
        else if(item.edge&&d<=item.radius-.85)score+=item.weight*.25
        else if(!inside&&!item.missing)score-=item.weight
      }
      if(score<=best||!safeApproach(g,u,point,threats))continue
      best=score
      goal=point
    }
  }
  return goal||hold
}

// A short approach can bring a wounded teammate into casting range.
// Only approach someone who would win the item's HP percentage check.
// The ordinary aid decision still checks the actual forecast before firing.
function approachPatient(g,u){
  if(u.roam?.skill?.name!=='Starburst'||!canUseRoam(g,u)||u.heroCombat>g.time-3)return
  let patient,lowest=.5
  for(const h of g.heroes){
    if(h===u||h.team!==u.team||!h.hp||h.hp>=h.max*lowest||dist(u,h)>roamRange+3)continue
    lowest=h.hp/h.max
    patient=h
  }
  if(!patient)return
  const gap=dist(u,patient)
  if(gap<=roamRange)return
  // Don't trail a faster runner across the map. Only use observed
  // allied movement, never a player's destination or control inputs.
  const stride=trackedStride(g,u,patient,g.healingTracks?.get(patient)??null)
  if(stride){
    const away=((patient.x-u.x)*stride.dx+(patient.y-u.y)*stride.dy)/gap
    if(g.walkSpeed(u)-away*stride.speed<gap-roamRange)return
  }
  const hp=patient.hp+(healingForecast(patient,g.time,g)?.hp??0)
  if(hp<patient.max*.55)return patient
}

// Follow the live partner even after a change of gear. Stop just inside
// the eight-unit aura to leave room for a sprint or an attack windup.
export function starburstPosition(g,u,target){
  if(g.practice||opponentLevel(g,u)==='Easy'||u.retreat||u.recall||u.bomb||
    walkLocked(g,u)||insideFountain(u,u.team)||target?.boss||target?.sideObjective)return
  const active=u.link
  const h=active?linked(u)&&active.ally:pendingStarburst(g,u)||approachPatient(g,u)
  if(!h?.hp||h.recall||h.teleport||h.bomb||g.portal.channel?.u===h||insideFountain(h,h.team))return
  // A self-heal linked to a healthy partner isn't a reason to walk
  // away from the fight. Release the escort when the ally recovers.
  if(h.hp>=h.max*.75&&h.mana>=h.maxMana*.2)return
  const wounded=u.hp<u.max*.45
  if(wounded&&(!active||dist(h,u.spawn)>=dist(u,u.spawn)))return
  const urgent=h.hp<h.max*.35
  const gap=dist(u,h),radius=roamRange-(urgent?2:1)
  if(gap<radius-.5)return
  const close=target&&dist(u,target)<=g.attackReach(u)
  if(close&&(!active||gap<(urgent?roamRange:linkWarning)))return
  const threats=nearbyThreats(g,u)
  if(gap<=radius+1e-8){
    if(!threats.length&&!exposed(g,u,u))return u
    return
  }
  // Try an oblique step around a bank or danger circle only if the
  // step can still close the gap. Never route through an unseen bend.
  const bearing=Math.atan2(h.y-u.y,h.x-u.x),step=Math.min(3,gap-radius)
  for(const turn of [0,.45,-.45,.9,-.9]){
    const v={x:Math.cos(bearing+turn),y:Math.sin(bearing+turn)}
    const p={x:u.x+v.x*step,y:u.y+v.y*step}
    if(wounded&&dist(p,u.spawn)>=dist(u,u.spawn))continue
    if(safeApproach(g,u,p,threats)&&!unsafeWalk(g,u,null,v,p,true))return p
  }
}
