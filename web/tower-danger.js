import {projectilePoint} from './kaizer.js'
import {takeoffTick} from './lu-bu.js'
import {steeringPath} from './ground-steering.js'
import {combatSpeed,defenseMotion} from './homing-arrival.js'
import {inSight} from './vision.js'
import {dist} from './kits.js'
import {impactTime,advanceTime,tickRate} from './match-clock.js'
import {defenseTarget,targetable} from './targeting.js'
import {coverMarch,coverHealth,defenseFlight,nextDefenseFire} from './structures.js'
import {groundExit} from './ground-danger.js'
import {skillPath} from './movement-preview.js'
import {enemyRanges} from './tower-route.js'
import {closestFraction} from './ground-route.js'

// The field already has the current volley. Standalone route previews
// need the same combat start even for a stationary hero.
function defenseFightAt(g){
  if(g.shots?.length&&combatSpeed(g.player,g.time))
    return defenseFlight(g.shots,g.player,g.time,[],g)?.fightAt
}

// Towers acquire after movement. The pre-impact path for the following
// tick includes the walk on the firing tick itself.
function acquisitionPath(g,fightAt){
  const u=g.player
  // During flight, the first targetable position is the fixed landing.
  if(u.halberd&&u.untargetableUntil>g.time)return ()=>u.halberd.to
  const fight=Number.isFinite(fightAt)?fightAt:undefined
  if(u.tempestDash){
    // Both Blade Tempest dashes move before acquisition. A held stick
    // can first walk after landing. Keep the original clock so a flick
    // consumed during the dash cannot be replayed after it.
    const dash=at=>projectilePoint(g,u,at)
    if(!g.input.move?.x&&!g.input.move?.y)return dash
    const end=u.tempestDash.end,to=dash(end)
    const runner={...u,x:to.x,y:to.y,tempestDash:null,walkFrom:to===u?u.walkFrom:end}
    const scene=Object.assign(Object.create(g),{player:runner})
    const walk=defenseMotion(scene,runner,fight)
    return at=>walk&&(to===u||at>end)?walk(advanceTime(at,1/tickRate)):dash(at)
  }
  const walk=u.nimbus?steeringPath(g,u):defenseMotion(g,u,fight)
  if(walk)return at=>walk(advanceTime(at,1/tickRate))
  return false
}

function crossingTick(g,d,ready,path){
  const u=g.player
  for(let i=ready;i<=tickRate;i++){
    const at=advanceTime(g.time,i/tickRate)
    if(u.recall&&at>=u.recall)return
    if(dist(d,path(at))<=d.range&&targetable(u,at))return i
  }
}

// A live lock can still break before the next shot. Never use this check
// to dismiss a bolt the tower has already committed.
export function leavingDefenseRange(g,d,at=nextDefenseFire(d,g.time),path=acquisitionPath(g,defenseFightAt(g))){
  if(!path||!Number.isFinite(at))return false
  if(g.player.nimbus&&at>=g.player.recall)return true
  return (!!g.player.nimbus||at<=g.time+2)&&dist(d,path(at))>d.range
}

function nextThreat(g,d,path,outside){
  const u=g.player,t=g.time
  const due=nextDefenseFire(d,t)
  if(d.stun>t+1||!Number.isFinite(due)||u.recall&&u.recall<=due)return
  if(u.halberd&&due>=takeoffTick(u,t))return
  const focus=d.focus
  if(focus===u){
    if(!targetable(u,due)||leavingDefenseRange(g,d,due,path))return
    return {d,at:due,locked:true}
  }
  // With no lock, warn only for imminent acquisition. Do not predict
  // another hero dropping focus or a defender being provoked.
  if(due>t+1+1e-8||!path&&!targetable(u,due))return
  if(focus?.hero&&targetable(focus,t)&&dist(d,focus)<=d.range)return
  // Match.defend can lock while the previous animation still blocks
  // attack(). A later wave cannot take that lock away from the hero.
  const acquire=Math.round((impactTime(t,Math.max(d.next,d.stun)-t)-t)*tickRate)
  const ready=Math.round((due-t)*tickRate)
  const ticks=path?crossingTick(g,d,ready,path):ready
  if(!ticks)return
  const march=coverMarch(g,d,g.player.team,ticks)
  const positions=march?.copies??(path?new Map():undefined)
  let lost,held=focus
  for(let i=march?1:acquire;i<=ticks;i++){
    const at=advanceTime(t,i/tickRate)
    march?.step(i,at)
    if(path)positions.set(u,path(at))
    if(held&&(!targetable(held,at)||dist(d,positions?.get(held)??held)>d.range))held=null
    if(i<acquire)continue
    // If the tower can fire at another target before the hero
    // arrives, the apparent opening is already taken.
    let next=held||defenseTarget(d,g.units,at,lost,positions)
    while(next?.kind==='minion'){
      if((march?.copies.get(next)?.hp??coverHealth(g,next,at))>0)break
      lost??=new Set()
      lost.add(next)
      held=null
      next=defenseTarget(d,g.units,at,lost,positions)
    }
    if(i<ready){held=next;continue}
    if(next===u){
      const leaving=march&&defenseTarget(d,g.units,t)?.kind==='minion'
      let route
      if(path&&(outside||u.nimbus||u.halberd)){
        const {x,y}=positions.get(u)
        route={x,y}
      }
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

export function towerDanger(g,landing,leap,fightAt=defenseFightAt(g)){
  const u=g.player
  if(g.replay||g.winner!=null||!u.hp||g.settings.shotWarnings===false)return
  const course=acquisitionPath(g,fightAt)
  let threat
  for(const d of g.defenses){
    if(!d.hp||d.team===u.team)continue
    const gap=dist(d,u)-d.range
    // Ordinary walking tops out at eight map units in the one-second
    // lookahead. The fixed Nimbus flight can cover a greater distance.
    if(gap>0&&(!course||!u.nimbus&&!u.halberd&&gap>8||!inSight(g,d,u.team,u)))continue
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
  if(exit&&g.shots?.length&&combatSpeed(u,g.time)){
    const route=Object.create(g)
    route.input={move:exit}
    const contact=defenseFightAt(route)
    if(contact<=at){
      const path=acquisitionPath(route,contact)
      if(path&&dist(d,path(at))<=d.range)return threat
    }
  }
  threat.exit=exit
  return threat
}
