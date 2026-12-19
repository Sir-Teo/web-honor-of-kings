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

// Traverse every grid boundary. Sampling at fixed intervals can jump
// between two diagonally touching cells separated by blocked corners.
function clearLine(a,b){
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

const queue=new Uint16Array(free.length),previous=new Int32Array(free.length)
const offsets=[1,-1,side,-side,side+1,side-1,-side+1,-side-1]
export function route(a,b){
  const start=index(a.x,a.y),goal=index(b.x,b.y)
  if(!free[goal])return []
  previous.fill(-1);previous[start]=start
  queue[0]=start
  let count=1
  for(let i=0;i<count&&previous[goal]<0;i++){
    const cell=queue[i]
    for(const step of offsets){
      const next=cell+step
      if(!free[next]||previous[next]>=0)continue
      if(Math.abs(step)!==1&&Math.abs(step)!==side){
        const row=Math.sign(step)*side
        if(!free[cell+row]||!free[next-row])continue
      }
      previous[next]=cell
      queue[count++]=next
    }
  }
  const path=[]
  if(previous[goal]>=0)for(let c=goal;c!==start;c=previous[c])path.push(world(c))
  return path
}
export function waypoint(u,goal){
  if(u.skyLanding)return goal
  if(clearLine(u,goal)){u.route=null;return goal}
  let path=u.route
  if(!path?.length||Math.hypot(path[0].x-goal.x,path[0].y-goal.y)>2){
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
