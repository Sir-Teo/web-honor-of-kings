import {turns} from './assets/terrain/turns.js'
import {clearLine,route} from './nav.js'

const length=(p,q)=>Math.hypot(p.x-q.x,p.y-q.y)
const points=turns.map(([x,y])=>({x,y}))
const links=turns.map(()=>[])
for(const [i,row] of turns.entries())for(let j=2;j<row.length;j++){
  const k=row[j],distance=length(points[i],points[k])
  links[i].push({to:k,distance})
  links[k].push({to:i,distance})
}

const cost=new Float64Array(points.length),estimate=new Float64Array(points.length)
const previous=new Int16Array(points.length),pending=new Uint16Array(points.length)

// Test the whole segment, including a chord with both ends outside.
export function crossesRing(a,b,d){
  const x=b.x-a.x,y=b.y-a.y
  const t=Math.max(0,Math.min(1,((d.x-a.x)*x+(d.y-a.y)*y)/(x*x+y*y||1)))
  return (a.x+x*t-d.x)**2+(a.y+y*t-d.y)**2<=d.range*d.range
}

// Compare the ordinary triangle corridor with alternatives around the
// other ends of walls. A retreat may need a longer path if the ordinary
// corridor crosses an enemy tower. Player ground orders stay unrestricted.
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
  let count=0
  cost.fill(Infinity)
  for(let i=0;i<points.length;i++){
    const p=points[i],d=length(start,p)
    estimate[i]=length(p,end)
    // Skip visibility checks outside the ellipse of possible gains.
    if(d+estimate[i]>=limit||avoid&&crossesRing(start,p,avoid)||!clearLine(start,p))continue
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
    if((!avoid||!crossesRing(points[id],end,avoid))&&clearLine(points[id],end)){
      const result=[path[0]]
      for(let i=id;i!==-1;i=previous[i])result.push(points[i])
      return result
    }
    for(const {to,distance} of links[id]){
      const d=cost[id]+distance
      if(d>=cost[to]||d+estimate[to]>=limit)continue
      if(avoid&&crossesRing(points[id],points[to],avoid))continue
      if(cost[to]===Infinity)pending[count++]=to
      cost[to]=d
      previous[to]=id
    }
  }
  return avoid?[]:path
}
