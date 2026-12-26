import {attackEdge,crossesRing,distanceOut} from './ground-route.js'
import {dist} from './kits.js'
import {planStops} from './map-route.js'
import {open} from './nav.js'
import {awaitingSpawn,routeOrigin} from './respawn.js'
import {enemyRanges} from './tower-route.js'
import {wouldReset} from './jungle.js'

function directEdge(from,point,radius,rings){
  const edge=attackEdge(from,point,radius)
  if(edge&&!rings.some(d=>crossesRing(from,edge,d)))return edge
}

// A rally uses the advertised site even before spawn or under fog.
// A walk never commits Smite, and a temporary attack boost can wear off.
export function objectiveRadius(g,{waiting=false,assist=false,target}={}){
  if(waiting||assist)return 2.5
  const reach=Math.min(g.player.hero.range,g.attackReach())
  if(target?.kind==='golem'&&reach>target.range&&!g.concealed(target,g.player.team)&&
    target.hp&&!target.returning&&!target.aggro){
    // A fresh pull has to let the golem strike back without leaving its
    // leash. If the near edge fails, any approach inside its reach is safe.
    const edge=directEdge(routeOrigin(g),target,reach,enemyRanges(g))
    if(!edge||wouldReset(target,edge))return target.range
  }
  return reach
}

// If the center itself is unsafe, first try the near side of the circle
// and then either flank. Reject blocked samples before doing a path search.
function safeEdge(from,point,radius,rings){
  const angle=Math.atan2(from.y-point.y,from.x-point.x)
  for(let i=0;i<32;i++){
    const a=angle+(i%2?1:-1)*Math.ceil(i/2)*Math.PI/16
    const p={x:point.x+radius*Math.cos(a),y:point.y+radius*Math.sin(a)}
    if(open(p.x,p.y)&&!rings.some(d=>dist(p,d)<=d.range))return p
  }
}

export function objectivePlan(g,point,options=point){
  if(!point||!Number.isFinite(point.x+point.y)||!g.player.hp&&!awaitingSpawn(g))return
  const from=routeOrigin(g),radius=objectiveRadius(g,options)
  if(!open(from.x,from.y))return
  const rings=enemyRanges(g)
  // Only the walking portion needs clear terrain. An attack can reach
  // across a bank without first routing all the way around it.
  const edge=directEdge(from,point,radius,rings)
  if(edge)return planStops(g,[edge],false,false,true)

  const center=open(point.x,point.y)&&!rings.some(d=>dist(point,d)<=d.range)
  const goal=center?point:safeEdge(from,point,radius-1e-6,rings)
  if(!goal)return
  const plan=planStops(g,[goal],false,false,true)
  if(!plan)return
  // Clip the first leg entering range, preserving the tower-safe bends.
  // A leg can cross the whole circle with both endpoints outside.
  const stop=plan.stops[0],{path}=stop
  const circle={x:point.x,y:point.y,range:radius}
  for(let i=path.length-1;i>=0;i--){
    const a=path[i+1]||from,b=path[i]
    if(!crossesRing(a,b,circle))continue
    const length=dist(a,b)
    if(!length||dist(a,point)<=radius)continue
    const back={x:(a.x-b.x)/length,y:(a.y-b.y)/length}
    const step=Math.max(0,distanceOut(b,back,point,radius)-1e-7)
    const end={x:b.x+back.x*step,y:b.y+back.y*step}
    if(rings.some(d=>dist(end,d)<=d.range))continue
    stop.path=path.slice(i)
    stop.goal=stop.path[0]=end
    break
  }
  return plan
}
