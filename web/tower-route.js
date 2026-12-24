import {clearLine,open} from './nav.js'
import {groundStop,crossesRing,searchTurns,searchGraph,turnGraph} from './ground-route.js'
import {fountains,fountainRadius} from './assets/terrain/fountain.js'

const lengthBetween=(p,q)=>Math.hypot(p.x-q.x,p.y-q.y)
const springs=fountains.map(({x,y})=>({x,y,range:fountainRadius,kind:'fountain'}))
export function enemyRanges(g,u=g.player){
  const team=1-u.team
  return [...g.defenses.filter(d=>d.team===team&&d.hp),springs[team]]
}

function inside(p,d){
  return (p.x-d.x)**2+(p.y-d.y)**2<=d.range*d.range
}

// A hero already inside a circle may move outward, never deeper into it.
// Apply this separately to each overlapping circle.
function blocked(a,b,rings){
  for(const d of rings){
    if(inside(a,d)){
      if((a.x-d.x)*(b.x-a.x)+(a.y-d.y)*(b.y-a.y)<-1e-8)return true
    }else if(crossesRing(a,b,d))return true
  }
  return false
}

const graphs=[new WeakMap(),new WeakMap()]
function defenseGraph(g,team){
  let graph=graphs[team].get(g)
  if(graph)return graph
  // Circumscribe each circle so even the middle of a chord clears it.
  // Keep the corners after a tower falls. Only the edge tests below
  // depend on live structures, so we can reuse terrain visibility.
  const extra=[],n=32
  const defenses=[...g.defenses.filter(d=>d.team===team),springs[team]]
  for(const d of defenses){
    const r=(d.range+.04)/Math.cos(Math.PI/n)
    for(let i=0;i<n;i++){
      const a=i*2*Math.PI/n,x=d.x+r*Math.cos(a),y=d.y+r*Math.sin(a)
      if(open(x,y))extra.push({x,y})
    }
  }
  // At high ground only a sliver of the crystal perimeter can be
  // clear of the adjacent towers and the outer map wall. Sample these
  // openings more finely, keeping one point per short stretch.
  const base=defenses.find(d=>d.kind==='base')
  if(base){
    let last
    for(let i=0;i<720;i++){
      const a=i*Math.PI/360
      const p={x:base.x+(base.range+.05)*Math.cos(a),y:base.y+(base.range+.05)*Math.sin(a)}
      if(last&&lengthBetween(p,last)<.2||!open(p.x,p.y))continue
      if(defenses.some(d=>d!==base&&lengthBetween(p,d)<d.range+.02))continue
      extra.push(p)
      last=p
    }
  }
  graph=turnGraph(extra)
  graphs[team].set(g,graph)
  return graph
}

// Inside a banked firing circle it may be necessary to move toward
// its center to get around a wall. Once clear, never re-enter it.
export function escapeRoute(g,u,rings,limit){
  const hazards=enemyRanges(g,u)
  const remaining=p=>{
    let depth=0
    for(const d of rings)depth=Math.max(depth,d.range+.02-lengthBetween(p,d))
    return depth
  }
  const graph=defenseGraph(g,1-u.team)
  const enters=(a,b)=>hazards.some(d=>!inside(a,d)&&crossesRing(a,b,d))
  return searchGraph(graph,u,enters,limit,remaining)
}

export function detour(g,start,goal,rings,team=g.player.team){
  if(!blocked(start,goal,rings)&&clearLine(start,goal))return [goal]
  return searchTurns(defenseGraph(g,1-team),start,goal,(a,b)=>blocked(a,b,rings))
}

export function mapStop(g,start,point,attackMove,avoid){
  const stop=groundStop(start,point,attackMove)
  if(!avoid||!stop)return stop
  const rings=enemyRanges(g),{goal,path}=stop
  if(rings.some(d=>inside(goal,d)))return
  if(!path.length||path.some((p,i)=>blocked(path[i+1]||start,p,rings))){
    stop.path=detour(g,start,goal,rings)
    if(!stop.path)return
  }
  stop.avoid=true
  return stop
}

// Ordinary terrain shortcuts can cut straight through the firing circle.
// Keep the planned bends unless displacement invalidates the next step.
export function towerWaypoint(g,u,goal,rings){
  let path=u.route
  while(path?.length>1&&Math.hypot(path.at(-1).x-u.x,path.at(-1).y-u.y)<1e-7)path.pop()
  if(!path?.length||path[0].x!==goal.x||path[0].y!==goal.y||
      blocked(u,path.at(-1),rings)||!clearLine(u,path.at(-1))){
    if(rings.some(d=>inside(goal,d)))return
    path=u.route=detour(g,u,goal,rings)
  }
  return path?.at(-1)
}
