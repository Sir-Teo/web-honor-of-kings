import {rows} from './assets/terrain/walk.js'

const side=rows.length,scale=side/100
const index=(x,y)=>Math.floor(y*scale)*side+Math.floor(x*scale)
const world=i=>({x:(i%side+.5)/scale,y:(Math.floor(i/side)+.5)/scale})
const free=Uint8Array.from(rows.join(''),c=>Number(c==='.'))
export function open(x,y){
  return x>=0&&y>=0&&x<100&&y<100&&free[index(x,y)]===1
}

// Advance in sub-cell increments. Diagonal movement slides along a blocked edge.
export function travel(u,v,distance){
  const count=Math.ceil(distance*scale*2)
  for(let i=0;i<count;i++){
    const x=u.x+v.x*distance/count,y=u.y+v.y*distance/count
    const horizontal=open(x,u.y),vertical=open(u.x,y)
    if(horizontal&&vertical&&open(x,y)){u.x=x;u.y=y}
    else if(horizontal&&(!vertical||Math.abs(v.x)>Math.abs(v.y)))u.x=x
    else if(vertical)u.y=y
    else break
  }
}

// Small map targets often straddle walls. Keep exact hits on open ground,
// otherwise snap to the nearest walkable cell within the requested radius.
export function nearGround(x,y,radius){
  if(!Number.isFinite(x+y)||x<0||x>=100||y<0||y>=100)return null
  if(open(x,y))return {x,y}
  let best=null,limit=radius*radius
  const min=n=>Math.max(0,Math.floor((n-radius)*scale))
  const max=n=>Math.min(side-1,Math.floor((n+radius)*scale))
  for(let row=min(y);row<=max(y);row++)for(let col=min(x);col<=max(x);col++){
    const cell=row*side+col
    if(!free[cell])continue
    const point=world(cell),d=(point.x-x)**2+(point.y-y)**2
    if(d<=limit){best=point;limit=d}
  }
  return best
}

// Traverse every grid boundary. Sampling at fixed intervals can jump
// between two diagonally touching cells separated by blocked corners.
export function clearLine(a,b){
  if(!Number.isFinite(a.x+a.y+b.x+b.y)||!open(b.x,b.y))return false
  const x=a.x*scale,y=a.y*scale
  let col=Math.floor(x),row=Math.floor(y)
  const endX=Math.floor(b.x*scale),endY=Math.floor(b.y*scale)
  const sx=Math.sign(endX-col),sy=Math.sign(endY-row)
  const dx=Math.abs(b.x*scale-x),dy=Math.abs(b.y*scale-y)
  let tx=sx>0?col+1-x:x-col,ty=sy>0?row+1-y:y-row
  while(col!==endX||row!==endY){
    const crossX=col!==endX&&(row===endY||tx*dy<=ty*dx)
    const crossY=row!==endY&&(col===endX||ty*dx<=tx*dy)
    const cell=row*side+col
    if(crossX&&!free[cell+sx]||crossY&&!free[cell+sy*side])return false
    if(crossX){col+=sx;tx++}
    if(crossY){row+=sy;ty++}
    if(crossX&&crossY&&!free[row*side+col])return false
  }
  return true
}

// A* with octile distance. Reuse an indexed min-heap so a cheaper approach
// to an open cell updates its priority without allocating duplicate entries.
const heap=new Uint16Array(free.length),slot=new Int32Array(free.length)
const previous=new Int32Array(free.length),cost=new Float64Array(free.length),score=new Float64Array(free.length)
const offsets=[1,-1,side,-side,side+1,side-1,-side+1,-side-1]
const earlier=(a,b)=>score[a]<score[b]||score[a]===score[b]&&cost[a]>cost[b]
function put(i,cell){heap[i]=cell;slot[cell]=i}

export function route(a,b){
  if(!(a.x>=0&&a.x<100&&a.y>=0&&a.y<100)||!open(b.x,b.y))return []
  const start=index(a.x,a.y),goal=index(b.x,b.y)
  if(start===goal)return []
  if(clearLine(a,b))return [{x:b.x,y:b.y}]
  const gx=goal%side,gy=Math.floor(goal/side)
  slot.fill(-1)
  put(0,start)
  cost[start]=0
  let count=1
  while(count){
    const cell=heap[0]
    if(cell===goal)break
    slot[cell]=-2
    const last=heap[--count]
    if(count){
      let i=0
      while(2*i+1<count){
        let child=2*i+1
        if(child+1<count&&earlier(heap[child+1],heap[child]))child++
        if(!earlier(heap[child],last))break
        put(i,heap[child])
        i=child
      }
      put(i,last)
    }
    for(const step of offsets){
      const next=cell+step
      if(!free[next]||slot[next]===-2)continue
      const diagonal=Math.abs(step)!==1&&Math.abs(step)!==side
      if(diagonal){
        const row=Math.sign(step)*side
        if(!free[cell+row]||!free[next-row])continue
      }
      const distance=cost[cell]+(diagonal?Math.SQRT2:1)
      if(slot[next]>=0&&distance>=cost[next])continue
      previous[next]=cell
      cost[next]=distance
      const dx=Math.abs(next%side-gx),dy=Math.abs(Math.floor(next/side)-gy)
      score[next]=distance+Math.max(dx,dy)+(Math.SQRT2-1)*Math.min(dx,dy)
      let i=slot[next]<0?count++:slot[next]
      while(i>0){
        const parent=(i-1)>>1
        if(!earlier(next,heap[parent]))break
        put(i,heap[parent])
        i=parent
      }
      put(i,next)
    }
  }
  if(!count)return []
  // Turn the cell chain into straight, walkable legs. The minimap draws
  // these same bends, with the nearest waypoint at the end of the array.
  let n=0
  for(let c=goal;c!==start;c=previous[c])heap[n++]=c
  const path=[]
  let anchor=a,last=a
  for(let i=n-1;i>=0;i--){
    const point=i?world(heap[i]):{x:b.x,y:b.y}
    if(!clearLine(anchor,point)){
      path.push(last)
      anchor=last
    }
    last=point
  }
  path.push(last)
  return path.reverse()
}
export function waypoint(u,goal){
  if(u.skyLanding)return goal
  if(clearLine(u,goal)){u.route=null;return goal}
  let path=u.route
  // The target may have moved around a corner or a knockback may have
  // put a wall between this unit and the next bend.
  if(!path||path.length<2||Math.hypot(path[0].x-goal.x,path[0].y-goal.y)>2||!clearLine(u,path.at(-1))){
    path=u.route=route(u,goal)
  }
  while(path.length>1&&clearLine(u,path[path.length-2]))path.pop()
  return path.at(-1)||goal
}

// Instant dashes can cross a wall if their endpoint is open. Otherwise
// use the same edge sliding as walking, without moving the preview actor.
export function dashLanding(start,v,distance){
  const axis=k=>Math.min(98,Math.max(2,start[k]+v[k]*distance))
  const end={x:axis('x'),y:axis('y')}
  if(open(end.x,end.y))return end
  const pos={x:start.x,y:start.y}
  travel(pos,distance<0?{x:-v.x,y:-v.y}:v,Math.abs(distance))
  return pos
}
