import {steeringPath} from './ground-steering.js'
import {defenseMotion} from './homing-arrival.js'
import {inSight} from './vision.js'
import {dist} from './kits.js'
import {basicDeadline} from './attack-speed.js'
import {impactTime,advanceTime,tickRate} from './match-clock.js'
import {defenseTarget,targetable} from './targeting.js'
import {coverBolt,coverDamage,coverHealth} from './structures.js'
import {homingStep} from './ranged.js'
import {groundExit} from './ground-danger.js'
import {skillPath} from './movement-preview.js'
import {enemyRanges} from './tower-route.js'
import {closestFraction} from './ground-route.js'
import {marchPreview} from './march-preview.js'
import {vanguardSpeed} from './waves.js'
import {flightSpeed} from './shadow.js'

// A soldier can cross the perimeter or outrun a lethal bolt before
// acquisition. Use visible opposition and keep live shots untouched.
function coverMarch(g,d,ticks){
  const wait=ticks/tickRate
  let troops
  for(const m of g.units){
    if(m.kind!=='minion'||m.team!==g.player.team||!m.hp||m.lane==null)continue
    const reach=wait*(m.flight?flightSpeed:vanguardSpeed)+1e-8
    const gap=dist(m,d)-d.range
    if(gap>reach)continue
    if(gap>=-reach||g.shots.some(s=>s.v===m&&coverBolt(s)))(troops??=[]).push(m)
  }
  if(!troops)return
  const {copies,step}=marchPreview(g,troops,g.player.team,ticks)
  const bolts=[]
  for(const s of g.shots){
    if(coverBolt(s)&&copies.has(s.v))bolts.push({...s})
  }
  function advance(i,at){
    // A bolt hits before this tick's walk, even on the firing tick.
    for(const s of bolts){
      if(s.done)continue
      const b=copies.get(s.v)
      if(!targetable(b,at,s.life)||s.expires!=null&&s.expires+1e-8<at){s.done=true;continue}
      if(!homingStep(s,b,at))continue
      s.done=true
      b.hp=Math.max(0,b.hp-coverDamage(g,s.u,s.v,at,s.damage,b))
    }
    step(i)
  }
  return {copies,step:advance}
}

// Towers acquire after movement. The pre-impact path for the following
// tick includes the walk on the firing tick itself.
function acquisitionPath(g){
  const u=g.player
  const walk=u.nimbus?steeringPath(g,u):defenseMotion(g,u)
  if(walk)return at=>walk(advanceTime(at,1/tickRate))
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
export function leavingDefenseRange(g,d,at=impactTime(g.time,Math.max(basicDeadline(d),d.stun)-g.time),path=acquisitionPath(g)){
  if(!path||!Number.isFinite(at))return false
  if(g.player.nimbus&&at>=g.player.recall)return true
  return (!!g.player.nimbus||at<=g.time+2)&&dist(d,path(at))>d.range
}

function nextThreat(g,d,path,outside){
  const u=g.player,t=g.time
  const due=impactTime(t,Math.max(basicDeadline(d),d.stun)-t)
  if(d.stun>t+1||!Number.isFinite(due)||u.recall&&u.recall<=due)return
  const focus=d.focus
  if(focus===u){
    if(!targetable(u,due)||leavingDefenseRange(g,d,due,path))return
    return {d,at:due,locked:true}
  }
  // With no lock, warn only for imminent acquisition. Do not predict
  // another hero dropping focus or a defender being provoked.
  if(due>t+1+1e-8||!path&&!targetable(u,due))return
  if(focus?.hero&&targetable(focus,t)&&dist(d,focus)<=d.range)return
  const ready=Math.round((due-t)*tickRate)
  const ticks=path?crossingTick(g,d,ready,path):ready
  if(!ticks)return
  const march=coverMarch(g,d,ticks)
  const positions=march?.copies??(path?new Map():undefined)
  let lost,held=focus
  for(let i=march?1:ready;i<=ticks;i++){
    const at=advanceTime(t,i/tickRate)
    march?.step(i,at)
    if(held&&(!targetable(held,at)||dist(d,positions?.get(held)??held)>d.range))held=null
    if(i<ready)continue
    if(path)positions.set(u,path(at))
    // If the tower can fire at another target before the hero
    // arrives, the apparent opening is already taken.
    let next=held||defenseTarget(d,g.units,at,lost,positions)
    while(next?.kind==='minion'){
      if((march?.copies.get(next)?.hp??coverHealth(g,next,at))>0)return
      lost??=new Set()
      lost.add(next)
      held=null
      next=defenseTarget(d,g.units,at,lost,positions)
    }
    if(next===u){
      const leaving=march&&defenseTarget(d,g.units,t)?.kind==='minion'
      let route
      if(path&&(outside||u.nimbus)){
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

export function towerDanger(g,landing,leap){
  const u=g.player
  if(g.replay||g.winner!=null||!u.hp||g.settings.shotWarnings===false)return
  const course=acquisitionPath(g)
  let threat
  for(const d of g.defenses){
    if(!d.hp||d.team===u.team)continue
    const gap=dist(d,u)-d.range
    // Ordinary walking tops out at eight map units in the one-second
    // lookahead. The fixed Nimbus flight can cover a greater distance.
    if(gap>0&&(!course||!u.nimbus&&gap>8||!inSight(g,d,u.team,u)))continue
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
  threat.exit=groundExit(g,u,d,advanceTime(at,1/tickRate))
  return threat
}
