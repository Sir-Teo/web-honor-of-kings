import {dist} from './kits.js'
import {basicDeadline} from './attack-speed.js'
import {impactTime,advanceTime,tickRate} from './match-clock.js'
import {defenseTarget,targetable} from './targeting.js'
import {coverHealth} from './structures.js'
import {groundExit} from './ground-danger.js'
import {skillPath} from './movement-preview.js'
import {enemyRanges} from './tower-route.js'
import {closestFraction} from './ground-route.js'

function nextThreat(g,d){
  const u=g.player,t=g.time
  const at=impactTime(t,Math.max(basicDeadline(d),d.stun)-t)
  if(d.stun>t+1||!Number.isFinite(at)||!targetable(u,at)||u.recall&&u.recall<=at)return
  const focus=d.focus
  if(focus===u)return {d,at,locked:true}
  // With no lock, warn only for imminent acquisition. Do not predict
  // another hero dropping focus or a defender being provoked.
  if(at>t+1+1e-8)return
  // Committed hits resolve before new targets are acquired. Recheck
  // the remaining candidates if another defense is hitting the wave.
  let lost
  let next=focus&&targetable(focus,t)&&dist(d,focus)<=d.range?focus:defenseTarget(d,g.units,at)
  while(next?.kind==='minion'){
    if(coverHealth(g,next,at)>0)return
    lost??=new Set()
    lost.add(next)
    next=defenseTarget(d,g.units,at,lost)
  }
  if(next===u)return {d,at,cover:!!lost}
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

export function towerDanger(g,landing){
  const u=g.player
  if(g.replay||g.winner!=null||!u.hp||g.settings.shotWarnings===false)return
  let threat
  for(const d of g.defenses){
    if(!d.hp||d.team===u.team||dist(d,u)>d.range)continue
    const next=nextThreat(g,d)
    if(next&&(!threat||next.at<threat.at))threat=next
  }
  const path=landing?{end:landing,airborne:true}:skillPath(g)
  if(path){
    const hint=rangeHint(g,path)
    if(hint){
      if(landing)return {...threat,flash:{clear:hint.clear,label:hint.label}}
      return {...threat,move:hint}
    }
  }
  if(!threat)return
  // A normal blue hero walks before the red defenses. Include that
  // final step only when the live roster actually has that order.
  const {d,at}=threat
  const first=g.units.indexOf(u)<g.units.indexOf(d)
  threat.exit=groundExit(g,u,d,first?advanceTime(at,1/tickRate):at)
  return threat
}
