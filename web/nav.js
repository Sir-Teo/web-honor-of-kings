import {vertices,triangles} from './assets/terrain/walk.js'

// PVP_16 uses millimetres in XZ. Positive Z points up the browser map.
// Both spring platforms extend beyond the square minimap. Keep their
// authored edges and store the overflow in the outermost spatial bins.
const points=vertices.map(([x,z])=>({x:50+x/1110,y:50-z/1110}))
const eps=1e-8
const cross=(a,b,c)=>(b.x-a.x)*(c.y-a.y)-(b.y-a.y)*(c.x-a.x)
const length=(a,b)=>Math.hypot(b.x-a.x,b.y-a.y)
const mix=(a,b,t)=>({x:a.x+(b.x-a.x)*t,y:a.y+(b.y-a.y)*t})
function clip(poly,distance){
  if(poly.every(p=>distance(p)>=0))return poly
  const result=[]
  let a=poly.at(-1)
  for(const b of poly){
    const from=distance(a),to=distance(b)
    if(from*to<0)result.push(mix(a,b,from/(from-to)))
    if(to>=0)result.push(b)
    a=b
  }
  return result
}

// Spatial buckets accelerate local steering without quantizing positions.
const side=25,scale=side/100
const bins=Array.from({length:side*side},()=>({faces:[],walls:[],x:NaN,y:NaN,face:undefined}))
const faces=[],walls=[]
const cell=x=>Math.max(0,Math.min(side-1,Math.floor(x*scale)))
function store(points,key,item){
  const left=cell(Math.min(...points.map(p=>p.x))-eps),right=cell(Math.max(...points.map(p=>p.x))+eps)
  const top=cell(Math.min(...points.map(p=>p.y))-eps),bottom=cell(Math.max(...points.map(p=>p.y))+eps)
  for(let y=top;y<=bottom;y++)for(let x=left;x<=right;x++)bins[y*side+x][key].push(item)
}

function build(){
  const edges=new Map()
  const key=p=>Math.round(p.x*1e7)+','+Math.round(p.y*1e7)
  for(const triangle of triangles){
    let poly=triangle.map(i=>points[i])
    // Nav extends past the Clash Lane bank. Its innermost terrain vertex
    // is at (5.455, 6.922). Keep movement on the rendered side of the rim.
    poly=clip(poly,p=>p.x+p.y-12.4)
    if(poly.length<3)continue
    const center={x:0,y:0}
    for(const p of poly){center.x+=p.x/poly.length;center.y+=p.y/poly.length}
    // Store each directed edge as x, y, dx, dy once. Keeping the origin
    // separate preserves the original cross product at the walkable rim.
    const bounds=[]
    const face={id:faces.length,center,bounds,links:[]}
    faces.push(face)
    store(poly,'faces',face)
    let a=poly.at(-1)
    for(const b of poly){
      bounds.push(a.x,a.y,b.x-a.x,b.y-a.y)
      const from=key(a),to=key(b)
      const opposite=to+'/'+from,neighbor=edges.get(opposite)
      if(neighbor){
        edges.delete(opposite)
        const mid=mix(a,b,.5),cost=length(center,mid)+length(neighbor.face.center,mid)
        face.links.push({to:neighbor.face,a,b,cost})
        neighbor.face.links.push({to:face,a:b,b:a,cost})
      }else edges.set(from+'/'+to,{face,a,b})
      a=b
    }
  }
  for(const {a,b} of edges.values()){
    const dx=b.x-a.x,dy=b.y-a.y
    const wall={a,b,dx,dy,len2:dx*dx+dy*dy}
    walls.push(wall)
    store([a,b],'walls',wall)
  }
}
build()

// Directed edges of the clipped APK mesh, with walkable ground on
// the same side of each edge. Used by the offline route indexer.
export function boundaryEdges(){
  return walls.map(({a,b})=>[a,b])
}

function locate(x,y){
  if(!Number.isFinite(x+y))return
  const bin=bins[cell(y)*side+cell(x)]
  // Steering checks several segments from the same start. Keep one
  // exact lookup per bucket, including misses on the far side of a wall.
  if(bin.x===x&&bin.y===y)return bin.face
  bin.x=x
  bin.y=y
  const list=bin.faces
  outer:for(let f=0;f<list.length;f++){
    const face=list[f],edge=face.bounds
    for(let i=0;i<edge.length;i+=4){
      if(edge[i+2]*(y-edge[i+1])-edge[i+3]*(x-edge[i]) < -eps)continue outer
    }
    bin.face=face
    return face
  }
  bin.face=undefined
}
export function open(x,y){return !!locate(x,y)}

// Return the first outward crossing of the segment, even if the far end
// would already be back on walkable ground. Shared triangle edges are free.
function crossing(p,q,any=false){
  const px=p.x,py=p.y,qx=q.x,qy=q.y
  const left=cell(px<qx?px:qx),right=cell(px>qx?px:qx)
  const top=cell(py<qy?py:qy),bottom=cell(py>qy?py:qy)
  const sdx=qx-px,sdy=qy-py
  let hit,first=1
  for(let row=top;row<=bottom;row++)for(let col=left;col<=right;col++){
    const binWalls=bins[row*side+col].walls
    for(let i=0;i<binWalls.length;i++){
      const wall=binWalls[i],a=wall.a,dx=wall.dx,dy=wall.dy
      const end=dx*(qy-a.y)-dy*(qx-a.x)
      if(end>=-eps)continue
      const start=dx*(py-a.y)-dy*(px-a.x)
      if(start < -eps||end>=start)continue
      const t=start>0?start/(start-end):0
      if(t>=first)continue
      const x=px+t*sdx-a.x,y=py+t*sdy-a.y
      const s=x*dx+y*dy
      if(s< -eps||s>wall.len2+eps)continue
      if(any)return wall
      first=t
      hit=wall
    }
  }
  return hit&&{a:hit.a,b:hit.b,t:first}
}

// Global skills must span the spring platforms, including any launch
// or target outside the 100 by 100 minimap.
const xs=points.map(p=>p.x),ys=points.map(p=>p.y)
export const fieldDiagonal=Math.ceil(Math.hypot(Math.max(...xs)-Math.min(...xs),Math.max(...ys)-Math.min(...ys)))
const square=(x,y)=>x>=0&&x<=100&&y>=0&&y<=100
export const inField=({x,y})=>square(x,y)||open(x,y)

// A flying spell ignores interior walls. Clip to the square edge unless
// the ray continues onto a platform. For an outside launch, the first
// segment must reach the square before leaving the platform.
const edge=(x,d)=>d>0?(100-x)/d:d<0?-x/d:Infinity
export function flightRange(start,dx,dy,reach){
  const end={x:start.x+reach*dx,y:start.y+reach*dy}
  if(!square(start.x,start.y)){
    const wall=crossing(start,end)
    if(wall){
      const at=wall.t*reach
      if(!square(start.x+at*dx,start.y+at*dy))return at
    }
  }
  if(square(end.x,end.y))return reach
  const exit=Math.min(edge(start.x,dx),edge(start.y,dy))
  const offset=Math.max(0,Math.min(reach,exit))
  const from={x:start.x+offset*dx,y:start.y+offset*dy}
  if(!open(from.x,from.y))return offset
  const wall=crossing(from,end)
  return wall?offset+(reach-offset)*wall.t:reach
}

// Keep a legal endpoint on the platform. A per-axis clamp would turn
// even a stationary area cast or a sideways dash toward the crystal.
export function castPoint(start,v,distance){
  const x=start.x+v.x*distance,y=start.y+v.y*distance
  if(x>=2&&x<=98&&y>=2&&y<=98||open(x,y))return {x,y}
  if(start.x<2||start.y<2||start.x>98||start.y>98){
    const sign=Math.sign(distance)
    const d=sign*flightRange(start,v.x*sign,v.y*sign,Math.abs(distance))
    return {x:start.x+v.x*d,y:start.y+v.y*d}
  }
  return {x:Math.min(98,Math.max(2,x)),y:Math.min(98,Math.max(2,y))}
}

export function clearLine(a,b){
  return open(a.x,a.y)&&open(b.x,b.y)&&!crossing(a,b,true)
}

// Slide the unused part of the step along the sloping bank. A second
// crossing can stop a slide in an inside corner, never carry it through.
export function travel(u,v,distance){
  if(!(distance>0))return
  let dx=v.x*distance,dy=v.y*distance
  for(let i=0;i<3&&dx*dx+dy*dy>1e-16;i++){
    const end={x:u.x+dx,y:u.y+dy}
    const wall=crossing(u,end)
    if(!wall){
      if(open(end.x,end.y)){u.x=end.x;u.y=end.y}
      break
    }
    const {a,b,t}=wall
    const f=Math.max(0,t-1e-10/Math.hypot(dx,dy))
    u.x+=f*dx;u.y+=f*dy
    const x=b.x-a.x,y=b.y-a.y
    const slide=(1-t)*(x*dx+y*dy)/(x*x+y*y)
    dx=x*slide;dy=y*slide
  }
}

// A narrow strip of walkable ground can cross an attack circle without
// a single turn vertex inside. Find its ends on the actual terrain edges.
export function bankEntries(center,reach,visit){
  const r=reach-1e-6
  for(const {a,b} of walls){
    const x=a.x-center.x,y=a.y-center.y,dx=b.x-a.x,dy=b.y-a.y
    const n=dx*dx+dy*dy
    if(!n)continue
    const along=-(x*dx+y*dy)/n
    const square=(r*r-(x+along*dx)**2-(y+along*dy)**2)/n
    if(square<0)continue
    const half=Math.sqrt(square)
    for(const t of [along-half,along+half]){
      if(t>=0&&t<=1)visit(mix(a,b,t))
    }
  }
}

export function nearGround(x,y,radius){
  if(!Number.isFinite(x+y))return null
  if(open(x,y))return {x,y}
  if(x<0||x>=100||y<0||y>=100)return null
  let best=null,limit=radius*radius
  for(const {a,b} of walls){
    const dx=b.x-a.x,dy=b.y-a.y
    const t=Math.max(0,Math.min(1,((x-a.x)*dx+(y-a.y)*dy)/(dx*dx+dy*dy)))
    const px=a.x+t*dx,py=a.y+t*dy,d=(px-x)**2+(py-y)**2
    if(d<=limit){best={x:px,y:py};limit=d}
  }
  return best
}

// A* over adjacent ground faces. Charge the walk through each shared edge
// and use straight-line distance to the destination face as the lower bound.
const heap=new Uint16Array(faces.length),slot=new Int32Array(faces.length)
const previous=new Int32Array(faces.length),via=new Array(faces.length)
const cost=new Float64Array(faces.length),score=new Float64Array(faces.length)
const earlier=(a,b)=>score[a]<score[b]||score[a]===score[b]&&cost[a]>cost[b]
function put(i,id){heap[i]=id;slot[id]=i}

function corridor(from,to){
  slot.fill(-1)
  put(0,from.id)
  cost[from.id]=0
  let count=1
  while(count){
    const id=heap[0]
    if(id===to.id){
      const path=[]
      for(let i=id;i!==from.id;i=previous[i])path.push(via[i])
      return path.reverse()
    }
    slot[id]=-2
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
    for(const link of faces[id].links){
      const next=link.to.id
      if(slot[next]===-2)continue
      const distance=cost[id]+link.cost
      if(slot[next]>=0&&distance>=cost[next])continue
      previous[next]=id
      via[next]=link
      cost[next]=distance
      score[next]=distance+length(link.to.center,to.center)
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
}

// Pull a taut route through the shared edges. Narrow the funnel until
// one side crosses the other, then turn at the last visible corner.
function pull(start,goal,path){
  const portals=path.map(({a,b})=>{
    const inset=Math.min(.25,.025/length(a,b))
    return [mix(a,b,inset),mix(b,a,inset)]
  })
  portals.push([goal,goal])
  const result=[]
  let apex=start,left=start,right=start,li=-1,ri=-1
  for(let i=0;i<portals.length;i++){
    const [r,l]=portals[i]
    if(cross(apex,right,r)>=0){
      if(apex===right||cross(apex,left,r)<0){
        right=r;ri=i
      }else{
        result.push(left)
        apex=right=left;i=li
        continue
      }
    }
    if(cross(apex,left,l)<=0){
      if(apex===left||cross(apex,right,l)>0){
        left=l;li=i
      }else{
        result.push(right)
        apex=left=right;i=ri
      }
    }
  }
  if(result.at(-1)!==goal)result.push(goal)
  return result.reverse()
}

export function route(a,b){
  const from=locate(a.x,a.y),to=locate(b.x,b.y)
  if(!from||!to)return []
  const goal={x:b.x,y:b.y}
  if(from===to||!crossing(a,b,true))return [goal]
  const path=corridor(from,to)
  return path?pull(a,goal,path):[]
}

// Routes are stacks: the final goal is first and the next bend is last.
export function routeLength(from,to){
  const path=route(from,to)
  if(!path.length)return Infinity
  let sum=0
  for(let i=path.length-1;i>=0;i--){
    sum+=length(from,path[i])
    from=path[i]
  }
  return sum
}

export function waypoint(u,goal,plan=route){
  if(u.skyLanding)return goal
  if(clearLine(u,goal)){u.route=null;return goal}
  let path=u.route
  // The target may have moved around a corner or a knockback may have
  // put a wall between this unit and the next bend.
  if(!path||path.length<2||Math.hypot(path[0].x-goal.x,path[0].y-goal.y)>2||!clearLine(u,path.at(-1))){
    path=u.route=plan(u,goal)
  }
  while(path.length>1&&clearLine(u,path[path.length-2]))path.pop()
  return path.at(-1)||goal
}

// Instant dashes can cross a wall if their endpoint is open. Otherwise
// use the same edge sliding as walking, without moving the preview actor.
export function dashLanding(start,v,distance){
  const end=castPoint(start,v,distance)
  if(open(end.x,end.y))return end
  const pos={x:start.x,y:start.y}
  travel(pos,distance<0?{x:-v.x,y:-v.y}:v,Math.abs(distance))
  return pos
}
