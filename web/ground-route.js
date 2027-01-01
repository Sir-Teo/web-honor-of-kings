import {turns} from './assets/terrain/turns.js'
import {bankEntries,clearLine,route,castPoint,nearGround,open} from './nav.js'

const length=(p,q)=>Math.hypot(p.x-q.x,p.y-q.y)
const points=turns.map(([x,y])=>({x,y}))
const links=turns.map(()=>[])
for(const [i,row] of turns.entries())for(let j=2;j<row.length;j++){
  const k=row[j],distance=length(points[i],points[k])
  links[i].push({to:k,distance})
  links[k].push({to:i,distance})
}

// The arena and optional extra obstacles share the wall graph and A*.
export function turnGraph(extra=[]){
  const nodes=points.concat(extra),n=nodes.length
  const neighbors=extra.length?new Array(n):links
  function edges(id){
    const cached=neighbors[id]
    if(cached)return cached
    // Terrain visibility is independent of which defenses are still up.
    // Connect new corners only when a search actually reaches this node.
    const result=links[id]?.slice()||[]
    for(let j=id<points.length?points.length:0;j<n;j++){
      if(id!==j&&clearLine(nodes[id],nodes[j]))result.push({to:j,distance:length(nodes[id],nodes[j])})
    }
    return neighbors[id]=result
  }
  return {nodes,edges,cost:new Float64Array(n),estimate:new Float64Array(n),
    previous:new Int16Array(n),pending:new Uint16Array(n)}
}
const walls=turnGraph()

// Solve for the far intersection of a ray with a circle containing u.
export function distanceOut(u,v,f,radius=f.radius){
  const x=u.x-f.x,y=u.y-f.y,b=x*v.x+y*v.y
  return Math.sqrt(Math.max(0,b*b+radius*radius-x*x-y*y))-b
}

// Clamp the projection so a single point and a full chord both work.
export function closestFraction(a,b,d){
  const x=b.x-a.x,y=b.y-a.y
  return Math.max(0,Math.min(1,((d.x-a.x)*x+(d.y-a.y)*y)/(x*x+y*y||1)))
}

export function crossesRing(a,b,d){
  const t=closestFraction(a,b,d)
  return (a.x+(b.x-a.x)*t-d.x)**2+(a.y+(b.y-a.y)*t-d.y)**2<=d.range*d.range
}

// Compare the ordinary triangle corridor with alternatives around the
// other ends of walls. A retreat may need a longer path if the ordinary
// corridor crosses an enemy tower. Ordinary ground orders stay unrestricted.
// Return the same stack format as route(), with the destination first.
export function groundRoute(start,end,avoid){
  const path=route(start,end)
  if(!path.length||!avoid&&path.length<2)return path
  let limit=0,from=start
  for(let i=path.length-1;i>=0;i--){
    if(avoid&&crossesRing(from,path[i],avoid)){limit=Infinity;break}
    limit+=length(from,path[i])
    from=path[i]
  }
  if(avoid&&limit!==Infinity)return path
  const blocked=avoid?(a,b)=>crossesRing(a,b,avoid):null
  return searchTurns(walls,start,path[0],blocked,limit)||(avoid?[]:path)
}

export function searchTurns(graph,start,end,blocked,limit=Infinity){
  return searchGraph(graph,start,blocked,limit,p=>length(p,end),end)
}

// For an escape, any reachable point with zero remaining distance is
// a goal. A fixed destination also permits a straight final segment.
export function searchGraph(graph,start,blocked,limit,remaining,end){
  const {nodes:points,edges,cost,estimate,previous,pending}=graph
  let count=0
  cost.fill(Infinity)
  for(let i=0;i<points.length;i++){
    const p=points[i],d=length(start,p)
    estimate[i]=remaining(p)
    // Skip visibility checks outside the ellipse of possible gains.
    if(d+estimate[i]>=limit||blocked?.(start,p)||!clearLine(start,p))continue
    cost[i]=d
    previous[i]=-1
    pending[count++]=i
  }
  while(count){
    let best=-1,score=limit
    for(let i=0;i<count;i++){
      const id=pending[i],total=cost[id]+estimate[id]
      if(total<score){best=i;score=total}
    }
    if(best===-1)break
    const id=pending[best]
    pending[best]=pending[--count]
    // A visible final leg realizes the straight-line lower bound of
    // the cheapest pending route, so no further search can improve it.
    const reached=end ? !blocked?.(points[id],end)&&clearLine(points[id],end) : !estimate[id]
    if(reached){
      const result=end?[end]:[]
      for(let i=id;i!==-1;i=previous[i])result.push(points[i])
      return result
    }
    for(const {to,distance} of edges(id)){
      const d=cost[id]+distance
      if(d>=cost[to]||d+estimate[to]>=limit)continue
      if(blocked?.(points[id],points[to]))continue
      if(cost[to]===Infinity)pending[count++]=to
      cost[to]=d
      previous[to]=id
    }
  }
}

// Basic attacks can cross a bank. Only the walking portion needs open ground.
function rangeEdge(from,to,reach,d){
  const step=d-reach+1e-7
  return {x:from.x+(to.x-from.x)/d*step,y:from.y+(to.y-from.y)/d*step}
}

export function attackEdge(from,to,reach,d=length(from,to)){
  if(d<=reach)return from
  const edge=rangeEdge(from,to,reach,d)
  if(clearLine(from,edge))return edge
}

// Estimate a pursuit using the same turns and range check as walkTo.
// Recheck at each bend because the remaining walk may now be clear.
// A caller that needs timing can consume the path in walking order.
export function approachLength(from,to,reach,visit,path){
  let d=length(from,to)
  let edge=attackEdge(from,to,reach,d)
  if(edge){visit?.(edge);return Math.max(0,d-reach)}
  path??=groundRoute(from,to)
  let walked=0
  for(let i=path.length-1;i>=0;i--){
    const next=path[i],leg=length(from,next)
    if(!leg)continue
    // A bend can take us through the attack circle even when both
    // endpoints are outside. Stop at the first intersection.
    const along=((to.x-from.x)*(next.x-from.x)+(to.y-from.y)*(next.y-from.y))/leg
    const square=reach*reach-d*d+along*along
    if(along>0&&square>=0){
      const entry=along-Math.sqrt(square)
      if(entry<=leg+1e-8){
        const step=Math.min(leg,entry+1e-7)
        visit?.({x:from.x+(next.x-from.x)*step/leg,y:from.y+(next.y-from.y)*step/leg})
        return walked+entry
      }
    }
    visit?.(next)
    walked+=leg
    from=next
    d=length(from,to)
    edge=attackEdge(from,to,reach,d)
    if(edge){visit?.(edge);return walked+Math.max(0,d-reach)}
  }
  return Infinity
}

// A direct order ends on the near side of the attack circle. Compare
// routes to that edge and to the victim, which can be on another bank.
// The lock circle is convex, so checking each turn covers the whole leg.
// A held attack retries every tick. Cache an empty path for a blocked
// hold until either endpoint, the attack reach or the chase setting changes.
export function pursuitPath(from,to,reach,limit=Infinity,prior,held=false){
  const d=length(from,to)
  if(d<=reach||d>limit)return
  if(prior&&prior.x===to.x&&prior.y===to.y&&prior.reach===reach&&prior.limit===limit&&(prior.path.length||held)&&
     prior.fromX===from.x&&prior.fromY===from.y)return prior
  const edge=rangeEdge(from,to,reach,d)
  const plan=path=>({x:to.x,y:to.y,fromX:from.x,fromY:from.y,reach,limit,path})
  if(clearLine(from,edge))return plan([edge])
  let best,cost=Infinity
  function tryPath(path){
    if(!path?.length)return
    const points=[]
    const distance=approachLength(from,to,reach,p=>points.push(p),path)
    if(distance>=cost||points.some(p=>length(p,to)>limit))return
    best=plan(points.reverse())
    cost=distance
  }
  if(open(edge.x,edge.y))tryPath(groundRoute(from,edge))
  tryPath(groundRoute(from,to))
  // An ordinary shortest route can start with a step away from the
  // enemy. Look for an alternate bend that keeps the skill in range.
  if(!best&&limit<Infinity){
    const outside=(_,p)=>length(p,to)>limit
    const remaining=p=>{
      const d=length(p,to)
      return d>limit?Infinity:attackEdge(p,to,reach,d)?0:d-reach
    }
    tryPath(searchGraph(walls,from,outside,Infinity,remaining))
    // A corner can see the side of the circle even if the direct line
    // to its center is blocked. Keep the same chase limit on every bend.
    if(!best)bankEntries(to,reach,p=>{
      if(length(from,p)<cost&&open(p.x,p.y))tryPath(groundRoute(from,p))
    })
  }
  return best??(held?plan([]):undefined)
}

// Map previews and committed orders must snap to the same bank. A point
// just inside a wall favors the nearest edge. For a deeper press, search
// back towards the previous stop, including when it is still in the queue.
const clamp=n=>Math.min(98,Math.max(2,n))
export function groundStop(from,point,attackMove=false){
  if(!Number.isFinite(point.x+point.y))return
  let goal=nearGround(point.x,point.y,.5)||{x:clamp(point.x),y:clamp(point.y)}
  const d=length(from,goal)||1
  const back={x:(from.x-goal.x)/d,y:(from.y-goal.y)/d}
  for(let i=0;i<20&&!open(goal.x,goal.y);i++)goal=castPoint(goal,back,.25)
  if(!open(goal.x,goal.y))return
  const path=groundRoute(from,goal)
  if(!path.length&&length(from,goal)>1)return
  return {goal,path,attackMove}
}
