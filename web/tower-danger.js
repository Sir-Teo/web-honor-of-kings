import {crimsonPulse} from './crimson.js'
import {stormLock} from './tower-risk.js'
import {halberdPoint,takeoffTick} from './lu-bu.js'
import {nimbusLanding} from './wukong.js'
import {projectSpellSequence,utilityThreats} from './team-aid.js'
import {steeringPath} from './ground-steering.js'
import {boltWalker,volleySpeed,homingMotion} from './homing-arrival.js'
import {inSight} from './vision.js'
import {dist} from './kits.js'
import {impactTime,advanceTime,tickRate} from './match-clock.js'
import {defenseTarget,targetable} from './targeting.js'
import {coverMarch,coverHealth,traceBolts,nextDefenseFire} from './structures.js'
import {groundExit} from './ground-danger.js'
import {skillPath} from './movement-preview.js'
import {enemyRanges} from './tower-route.js'
import {closestFraction} from './ground-route.js'

// The field already has the current volley. Standalone route previews
// need the same combat start even for a stationary hero.
function incomingVolley(g){
  if(g.shots?.length&&volleySpeed(g,g.player))
    return traceBolts(g,g.player)
}

// Control and incoming hits resolve before the movement and Recall pass.
// A grounded cloud uses the last safe position when interrupted over a wall.
function interruption(g,h){
  const first=impactTime(g.time,0)
  if(h.stun>first||h.silence>first)return first
  const stop=utilityThreats(g,h,h.recall)?.recall
  if(stop||!h.burn||h.teleportGuards||g.practice?.guard.has(h))return stop
  // Tower acquisition looks three ticks beyond the utility warning.
  return crimsonPulse(h,g.time,Math.min(h.recall,g.time+1))?.at
}

function towerRide(g,h){
  const ride=steeringPath(g,h)
  const stop=interruption(g,h)
  const landing=stop&&nimbusLanding(g,h,stop)
  return at=>landing&&at>=stop?landing:ride(advanceTime(at,1/tickRate))
}

// Towers acquire after movement. The pre-impact path for the following
// tick includes the walk on the firing tick itself.
function acquisitionPath(g,flight){
  const u=g.player
  // During flight, the first targetable position is the fixed landing.
  if(u.halberd&&u.untargetableUntil>g.time)return ()=>u.halberd.to
  return u.nimbus?towerRide(g,u):homingMotion(g,u,flight?.fightAt,true,boltWalker(flight?.slows))
}

function crossingTick(g,d,ready,path){
  const u=g.player
  for(let i=ready;i<=tickRate;i++){
    const at=advanceTime(g.time,i/tickRate)
    if(!u.nimbus&&u.recall&&at>=u.recall)return
    if(dist(d,path(at))<=d.range&&targetable(u,at))return i
  }
}

// A live lock can still break before the next shot. Never use this check
// to dismiss a bolt the tower has already committed.
export function leavingDefenseRange(g,d,at=nextDefenseFire(d,g.time),path=acquisitionPath(g,incomingVolley(g))){
  if(!path||!Number.isFinite(at))return false
  // A held reversal can bring Wuyan back before the cooldown expires.
  // Crossing the boundary for even one tick resets the tower chain.
  if(g.player.hammerDash&&at<=g.time+1+1e-8){
    for(let i=1;i<Math.round((at-g.time)*tickRate);i++)
      if(dist(d,path(advanceTime(g.time,i/tickRate)))>d.range)return true
  }
  return (!!g.player.nimbus||at<=g.time+2)&&dist(d,path(at))>d.range
}

// A tower checks its lock after traveling shots and Recall. A hit
// absorbed by shields still stops Recall, physical immunity does not.
function coverEnd(g,h){
  const t=g.time
  let exit
  if(!h.nimbus&&h.recall>t&&h.recall<=t+1+1e-8&&!interruption(g,h))exit=h.recall
  if(g.practice?.guard.has(h)||h.teleportGuards)return exit
  const pulse=crimsonPulse(h,t,t+1)
  const bolts=g.shots.length?traceBolts(g,h)?.hits:undefined
  if(!bolts&&!pulse)return exit
  const takeoff=takeoffTick(h,t)
  const hits=bolts?.filter(({at,power,magic,source})=>!(source.expires<at-1e-8)&&at<=t+1+1e-8&&at<takeoff&&power>0&&(magic||!(h.immune>at)))??[]
  // Burn ticks follow projectile impacts and precede tower acquisition.
  if(pulse)hits.push(pulse)
  if(!hits.length)return exit
  // Spend Destiny on a private copy. Revive removes the current life
  // from the tower's candidates even though the hero will return.
  const {events}=projectSpellSequence(g,h,hits,h.team)
  for(const {hit,hp,blocked} of events){
    if(blocked)continue
    if(!hp)return hit.at
    exit=undefined
  }
  return exit
}

// Teammates can leave a live lock or arrive before acquisition. Only
// use visible, committed moves. Never extrapolate a teammate's walk.
function allyRoutes(g){
  let routes
  for(const h of g.heroes){
    if(h===g.player||h.team!==g.player.team||!h.hp)continue
    let path
    if(h.halberd)path=at=>halberdPoint(h,at)
    else if(h.nimbus)path=towerRide(g,h)
    else path=homingMotion(g,h,undefined,true)
    const exit=coverEnd(g,h)
    if(path||exit)(routes??=new Map()).set(h,{path,exit})
  }
  return routes
}

function nextThreat(g,d,path,outside){
  const u=g.player,t=g.time
  const due=nextDefenseFire(d,t)
  if(d.stun>t+1||!Number.isFinite(due))return
  if(!u.nimbus&&u.recall&&u.recall<=due&&!interruption(g,u))return
  if(u.halberd&&due>=takeoffTick(u,t))return
  const focus=d.focus
  if(focus===u){
    if(!targetable(u,due))return
    if(!leavingDefenseRange(g,d,due,path))return {d,at:due,locked:true}
    if(!u.hammerDash)return
  }
  // Only warn for imminent acquisition. A timed automatic discharge
  // is independent of a possible future manual attack.
  if(due>t+1+1e-8||!path&&!targetable(u,due))return
  const routes=allyRoutes(g)
  const switching=focus!==u&&focus?.hero&&targetable(focus,t)&&dist(d,focus)<=d.range
  if(switching&&!routes?.has(focus))return
  // Match.defend can lock while the previous animation still blocks
  // attack(). A later wave cannot take that lock away from the hero.
  const acquire=Math.round((impactTime(t,Math.max(d.next,d.stun)-t)-t)*tickRate)
  const ready=Math.round((due-t)*tickRate)
  const ticks=path?crossingTick(g,d,ready,path):ready
  if(!ticks)return
  const stormAt=stormLock(g,u,d,ticks)
  const march=coverMarch(g,d,g.player.team,ticks)
  const positions=march?.copies??(path||routes?new Map():undefined)
  let lost,lostMinion=false,held=focus,storm=false
  for(let i=march||routes||stormAt||focus===u?1:acquire;i<=ticks;i++){
    const at=advanceTime(t,i/tickRate)
    march?.step(i,at)
    if(path)positions.set(u,path(at))
    if(routes)for(const [h,{path,exit}] of routes){
      const p=exit&&at>=exit?null:path?path(at):h
      if(p){
        positions.set(h,p)
        lost?.delete(h)
      }else (lost??=new Set()).add(h)
    }
    if(at===stormAt&&!held?.hero){held=u;storm=true}
    if(held&&(lost?.has(held)||!targetable(held,at)||dist(d,positions?.get(held)??held)>d.range)){
      held=null
      storm=false
    }
    if(i<acquire)continue
    // If the tower can fire at another target before the hero
    // arrives, the apparent opening is already taken.
    let next=held||defenseTarget(d,g.units,at,lost,positions)
    while(next?.kind==='minion'){
      if((march?.copies.get(next)?.hp??coverHealth(g,next,at))>0)break
      lost??=new Set()
      lost.add(next)
      lostMinion=true
      held=null
      next=defenseTarget(d,g.units,at,lost,positions)
    }
    if(i<ready){held=next;continue}
    if(next===u){
      if(focus===u)return {d,at,locked:true,reset:true}
      const leaving=march&&defenseTarget(d,g.units,t)?.kind==='minion'
      let route
      if(path&&(outside||u.nimbus||u.halberd)){
        const {x,y}=positions.get(u)
        route={x,y}
      }
      if(storm)return {d,at,stormAt,route}
      return {d,at,cover:lostMinion||!!leaving,switching,route}
    }
    if(next)return
  }
}

// A dash can pass through a firing circle even with both ends clear.
// Anchor the warning at the closest point along the exposed segment.
function crossing(start,points,d,sampled){
  let best=d.range*d.range,point
  for(const next of points){
    const t=sampled?1:closestFraction(start,next,d)
    const px=start.x+(next.x-start.x)*t,py=start.y+(next.y-start.y)*t
    const gap=(px-d.x)**2+(py-d.y)**2
    if(gap<=best){point={x:px,y:py};best=gap}
    start=next
  }
  return point
}

const defenseName=d=>d.kind==='base'?'crystal':d.kind==='fountain'?'fountain':'tower'
export function rangeHint(g,path){
  // A queued vault returns to the takeoff point after steering.
  const {end,returns,airborne,via=[]}=path,u=path.returnPoint??g.player
  const points=path.steps||!airborne&&[...via,end]
  let from,to,pass
  for(const d of enemyRanges(g)){
    const inside=dist(u,d)<=d.range
    if(inside)from=d
    if(dist(end,d)<=d.range){
      if(d.kind==='fountain')return {point:end,clear:false,label:'Enemy fountain'}
      to=d
    }else if(points&&!inside){
      const point=crossing(u,points,d,!!path.steps)
      if(point)pass={point,clear:false,crossing:true,label:'Crosses '+defenseName(d)+' range'}
    }
  }
  if(to)return {point:end,clear:false,label:(returns&&from!==to?'Enters ':'In ')+defenseName(to)+' range'}
  if(pass)return pass
  if(from){
    if(returns)return {point:u,clear:false,label:'Returns to '+defenseName(from)+' range'}
    return {point:end,clear:true,label:'Leaves '+defenseName(from)+' range'}
  }
}

export function towerDanger(g,landing,leap,flight=incomingVolley(g)){
  const u=g.player
  if(g.replay||g.winner!=null||!u.hp||g.settings.shotWarnings===false)return
  const course=acquisitionPath(g,flight)
  // The approach, vault and boosted steps after contact can carry
  // Wukong farther than an ordinary walk in the next second.
  const longRoute=u.nimbus||u.halberd||u.leap||u.sweepDash?.kind==='advance'
  let threat
  for(const d of g.defenses){
    if(!d.hp||d.team===u.team)continue
    const gap=dist(d,u)-d.range
    if(gap>0&&(!course||!longRoute&&gap>8||!inSight(g,d,u.team,u)))continue
    const next=nextThreat(g,d,course,gap>0)
    if(next&&(!threat||next.at<threat.at))threat=next
  }
  const path=landing?{end:landing,airborne:true}:skillPath(g,leap)
  if(path){
    const hint=rangeHint(g,path)
    // A Flash off the approaching route cancels the ride. Keep any
    // already committed bolts in their independent incoming alert.
    if(landing&&u.nimbus&&threat&&!hint)
      return {flash:{clear:true,label:'Avoids '+defenseName(threat.d)+' lock'}}
    if(hint){
      if(landing)return {...threat,flash:{clear:hint.clear,label:hint.label}}
      return {...threat,move:hint}
    }
  }
  if(!threat||u.nimbus||threat.route)return threat
  // Both defenses acquire after movement. The hero can still take the
  // step on the firing tick, unlike a bolt that is already in flight.
  const {d,at}=threat
  const exit=groundExit(g,u,d,advanceTime(at,1/tickRate))
  // Turning onto the suggested heading can delay a bolt until immunity
  // expires. Check just the chosen route before promising a safe exit.
  if(exit&&g.shots?.length&&volleySpeed(g,u)){
    const route=Object.create(g)
    route.input={move:exit}
    const contact=incomingVolley(route)
    if(contact?.fightAt<=at){
      const path=acquisitionPath(route,contact)
      if(path&&dist(d,path(at))<=d.range)return threat
    }
  }
  threat.exit=exit
  return threat
}
