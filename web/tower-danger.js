import {nimbusPoint} from './wukong.js'
import {inSight} from './vision.js'
import {dist} from './kits.js'
import {basicDeadline} from './attack-speed.js'
import {impactTime,advanceTime,tickRate} from './match-clock.js'
import {defenseTarget,targetable} from './targeting.js'
import {coverHealth} from './structures.js'
import {groundExit} from './ground-danger.js'
import {skillPath} from './movement-preview.js'
import {enemyRanges} from './tower-route.js'
import {closestFraction} from './ground-route.js'
import {marchPreview} from './march-preview.js'
import {vanguardSpeed} from './waves.js'
import {flightSpeed} from './shadow.js'

// Only project a march if a troop could cross the perimeter before
// acquisition. The forecast uses visible opposition and private copies.
function coverMarch(g,d,ticks){
  const wait=ticks/tickRate
  let edge
  for(const m of g.units){
    if(m.kind!=='minion'||m.team!==g.player.team||!m.hp||m.lane==null)continue
    const reach=wait*(m.flight?flightSpeed:vanguardSpeed)
    if(Math.abs(dist(m,d)-d.range)<=reach+1e-8)(edge??=[]).push(m)
  }
  if(!edge)return
  return marchPreview(g,edge,g.player.team,ticks)
}

// Towers acquire after movement, including the step on the firing
// tick. A rider can cross the entire ring during one cooldown.
function crossingTick(g,d,ready){
  const u=g.player,p={}
  for(let i=ready;i<=tickRate;i++){
    const at=advanceTime(g.time,i/tickRate)
    if(at>=u.recall)return
    nimbusPoint(u,at,p)
    if(dist(d,p)<=d.range&&targetable(u,at))return i
  }
}

// The current lock can still be visible while the rider is already
// on course to break it before the next shot.
export function leavingDefenseRange(g,d,at=impactTime(g.time,Math.max(basicDeadline(d),d.stun)-g.time)){
  const u=g.player
  if(!u.nimbus)return false
  if(at>=u.recall)return true
  const p={}
  nimbusPoint(u,at,p)
  return dist(d,p)>d.range
}

function nextThreat(g,d){
  const u=g.player,t=g.time,ride=u.nimbus
  const due=impactTime(t,Math.max(basicDeadline(d),d.stun)-t)
  if(d.stun>t+1||!Number.isFinite(due)||u.recall&&u.recall<=due)return
  const focus=d.focus
  if(focus===u){
    if(!targetable(u,due)||leavingDefenseRange(g,d,due))return
    return {d,at:due,locked:true}
  }
  // With no lock, warn only for imminent acquisition. Do not predict
  // another hero dropping focus or a defender being provoked.
  if(due>t+1+1e-8||!ride&&!targetable(u,due))return
  if(focus?.hero&&targetable(focus,t)&&dist(d,focus)<=d.range)return
  const ready=Math.round((due-t)*tickRate)
  const ticks=ride?crossingTick(g,d,ready):ready
  if(!ticks)return
  const march=coverMarch(g,d,ticks)
  const positions=march?.copies??(ride?new Map():undefined)
  const route=ride&&{}
  if(ride)positions.set(u,route)
  let lost,held=focus
  for(let i=march?1:ready;i<=ticks;i++){
    march?.step(i)
    const at=advanceTime(t,i/tickRate)
    if(held&&(!targetable(held,at)||dist(d,positions?.get(held)??held)>d.range))held=null
    if(i<ready)continue
    if(ride)nimbusPoint(u,at,route)
    // If the tower can fire at another target before the rider
    // arrives, the apparent opening is already taken.
    let next=held||defenseTarget(d,g.units,at,lost,positions)
    while(next?.kind==='minion'){
      if(coverHealth(g,next,at)>0)return
      lost??=new Set()
      lost.add(next)
      held=null
      next=defenseTarget(d,g.units,at,lost,positions)
    }
    if(next===u){
      const leaving=march&&defenseTarget(d,g.units,t)?.kind==='minion'
      return {d,at,cover:!!(lost||leaving),route}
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
  const {end,returns,airborne,via=[]}=path,u=g.player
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

export function towerDanger(g,landing,leap){
  const u=g.player
  if(g.replay||g.winner!=null||!u.hp||g.settings.shotWarnings===false)return
  let threat
  for(const d of g.defenses){
    if(!d.hp||d.team===u.team)continue
    if(dist(d,u)>d.range&&(!u.nimbus||!inSight(g,d,u.team,u)))continue
    const next=nextThreat(g,d)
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
  if(!threat||u.nimbus)return threat
  // Both defenses acquire after movement. The hero can still take the
  // step on the firing tick, unlike a bolt that is already in flight.
  const {d,at}=threat
  threat.exit=groundExit(g,u,d,advanceTime(at,1/tickRate))
  return threat
}
