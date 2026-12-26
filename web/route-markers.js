import {crossesRing} from './ground-route.js'

// Expanded map only. Keep the actual stop visible beneath the badge, even
// when a route doubles back or several taps land at the edge of the map.
const offsets=[]
for(const radius of [34,66,104]){
  const count=radius===34?8:12
  for(let i=0;i<count;i++){
    const angle=i*2*Math.PI/count-Math.PI/4
    offsets.push([Math.round(radius*Math.cos(angle)),Math.round(radius*Math.sin(angle))])
  }
}
const distance=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y)

export function routeMarkers(order,plan,append){
  const active=order?.goal&&(!plan||append)
  const count=active?1+order.queue.length:0
  const total=count+(plan?.stops.length||0)
  const marks=[]
  if(total<2)return marks
  // Bound label work on a long queue. Keep the final destination and
  // its real number, including the end of a multi-stop preview.
  const limit=Math.min(12,total)
  for(let slot=0;slot<limit;slot++){
    const i=slot===limit-1?total-1:slot
    const preview=i>=count
    const stop=preview?plan.stops[i-count]:i?order.queue[i-1]:order
    const {x,y}=stop.goal
    marks.push({x:x*4.8,y:y*4.8,number:i+1,attack:!!stop.attackMove,preview})
  }
  // The next stop and the destination take priority if too many stops
  // share one corner. Prefer a clear line from the number to its dot.
  const placed=[]
  for(const mark of [marks[0],marks.at(-1),...marks.slice(1,-1)]){
    for(const [dx,dy] of offsets){
      const pos={x:mark.x+dx,y:mark.y+dy,range:18}
      if(pos.x<19||pos.y<19||pos.x>461||pos.y>461)continue
      if(placed.some(p=>distance(pos,p.label)<36)||marks.some(m=>distance(pos,m)<24))continue
      if(placed.some(p=>crossesRing(mark,pos,p.label)||crossesRing(p,p.label,pos))){
        mark.label??=pos
        continue
      }
      mark.label=pos
      break
    }
    if(mark.label)placed.push(mark)
  }
  return placed.sort((a,b)=>a.number-b.number)
}

export function paintRouteMarkers(ctx,markers){
  if(!markers.length)return
  ctx.save()
  ctx.scale(ctx.canvas.width/480,ctx.canvas.height/480)
  ctx.lineCap='round'
  const ink='#03172b'
  const color=m=>m.attack?'#ffc46d':'#89fff1'
  for(const m of markers){
    ctx.beginPath()
    ctx.moveTo(m.x,m.y)
    ctx.lineTo(m.label.x,m.label.y)
    ctx.strokeStyle=ink;ctx.lineWidth=6;ctx.stroke()
    ctx.strokeStyle=color(m);ctx.lineWidth=2.5;ctx.stroke()
    ctx.beginPath()
    ctx.arc(m.x,m.y,4,0,Math.PI*2)
    ctx.fillStyle=ink;ctx.fill();ctx.stroke()
  }
  ctx.textAlign='center'
  ctx.textBaseline='middle'
  for(const m of markers){
    const {x,y}=m.label
    const first=m.number===1&&!m.preview
    ctx.beginPath()
    ctx.arc(x,y,14.5,0,Math.PI*2)
    ctx.fillStyle=first?color(m):ink;ctx.fill()
    ctx.strokeStyle=ink;ctx.lineWidth=6;ctx.stroke()
    if(m.preview)ctx.setLineDash([5,5])
    ctx.strokeStyle=color(m);ctx.lineWidth=3;ctx.stroke()
    if(m.preview)ctx.setLineDash([])
    ctx.fillStyle=first?ink:color(m)
    ctx.font='bold '+(m.number<10?21:17)+'px sans-serif'
    ctx.fillText(String(m.number),x,y+1,24)
  }
  ctx.restore()
}
