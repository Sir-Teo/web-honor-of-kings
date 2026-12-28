import {arrowWindow} from './garuda-motion.js'
import {advanceTime,tickRate} from './match-clock.js'
import {contactOrder} from './projectiles.js'
import {inSight} from './vision.js'
import {reacted} from './difficulty.js'
import {shroudGuardEnd} from './wukong.js'

function stationaryTick(t,e,along,open,depth,stride,ticks){
  const n=Math.max(1,Math.ceil((Math.max(open,along-depth)-1e-8)/stride),
    e.untargetableUntil>t?Math.ceil((e.untargetableUntil-t)*tickRate-1e-8):1)
  if(n<=ticks&&along>=(n-1)*stride-depth-1e-8&&!(e.untargetableUntil>advanceTime(t,n/tickRate)))return n
}

// Find the first visible interception without the observer. Reuse that
// deadline across all walking paths and keep match order on a tied hit.
function interception(g,u,p,open,close,box,stride,ticks){
  const {v}=p
  let earlier=true,stop
  for(const e of g.units){
    if(e===u){earlier=false;continue}
    if(!e.hp||e.team===p.u.team||e.kind==='tower'||e.kind==='base'||e.buff&&e.returning)continue
    const x=e.x-p.x,y=e.y-p.y,along=x*v.x+y*v.y
    if(along<open-box.depth-1e-8||along>close+box.depth+1e-8||
      Math.abs(x*v.y-y*v.x)>box.width+1e-8||g.concealed(e,u.team))continue
    const n=stationaryTick(g.time,e,along,open,box.depth,stride,ticks)
    if(!n)continue
    if(!stop||n<stop.n||n===stop.n&&contactOrder(along,stop.order)<0)
      stop={n,order:along,earlier}
  }
  return stop
}

export function arrowFlight(g,u,p,point,dt){
  if(p.u.team===u.team||p.u.retired||p.life!==p.u.life||p.release>g.time||!inSight(g,p,u.team,u))return
  // Bots already steer across the entire sustained fan. A scattered
  // arrow has a fixed bearing and needs its own reaction clock.
  if(dt!=null&&(!p.scatter||!reacted(g,u,p,dt)))return
  const {box,open,close}=arrowWindow(p)
  if(open>close+1e-8)return
  const {v}=p,{depth,width,speed}=box
  const x=point.x-p.x,y=point.y-p.y,along=x*v.x+y*v.y,side=y*v.x-x*v.y
  const stride=speed/tickRate
  // On the closing boundary a trailing corner can still touch a late
  // entrant on the next tick if the projectile has travel left.
  const ticks=Math.min(Math.ceil((p.left-1e-7)/stride),1+Math.floor((close+1e-8)/stride))
  const margin=8*ticks/tickRate
  if(Math.abs(side)>width+margin||along<open-depth-margin||along>close+depth+margin)return
  const stop=interception(g,u,p,open,close,box,stride,ticks)
  const previous=stop?.n>1?(stop.n-1)*stride:0
  const end=stop?Math.max(stop.order,previous>=open&&stop.n>1?previous+depth:open-depth):close+depth
  return {p,v,origin:p,arrow:true,kind:p.scatter?'burst':'volley',width,speed,along,side,open,
    left:close,front:depth,back:depth,stop,ticks:stop?.n??ticks,end}
}

export function arrowArrival(g,u,f){
  const {along,side,width,open,left,front,speed,ticks,stop}=f
  if(Math.abs(side)>width+1e-8||along<open-front-1e-8||along>left+front+1e-8)return
  const n=stationaryTick(g.time,u,along,open,front,speed/tickRate,ticks)
  if(!n)return
  if(n===stop?.n){
    const order=contactOrder(along,stop.order)
    if(order>0||order===0&&stop.earlier)return
  }
  return advanceTime(g.time,n/tickRate)
}

// A forward arrow can spend Shroud before Burst. A tie goes to Dread
// because queued skills run before flight on the same simulation step.
export function dreadProtected(g,u,at,point=u){
  if(u.indomitable>at)return true
  if(!(u.shroud>g.time))return false
  let first=Infinity
  for(const p of g.feathers){
    if(p.seen)continue
    const f=arrowFlight(g,u,p,point)
    const hit=f&&arrowArrival(g,u,f)
    if(hit<at&&hit<u.shroud&&hit<first&&!(u.invulnerable>hit))first=hit
  }
  return first===Infinity?u.shroud>at:shroudGuardEnd(first)>at
}

// Paint overlapping sweeps in one fill so a stack of identical Burst
// arrows never hides the player. Outline the next threatening bearing.
export function drawVolley(ctx,screen,s,aspect,shown,landing,kind){
  const group=shown.filter(hit=>hit.f.kind===kind)
  ctx.save()
  ctx.beginPath()
  for(const {f} of group){
    const {p,v,open,back,width,end}=f
    ctx.save()
    ctx.translate(...screen(p))
    ctx.scale(s,s*aspect)
    ctx.rotate(Math.atan2(v.y,v.x))
    ctx.rect(open-back,-width,end+back-open,2*width)
    ctx.restore()
  }
  ctx.fillStyle='#ff754433'
  ctx.fill()
  const {f}=group[0],{p,v,open,back,width,end,front}=f
  ctx.translate(...screen(p))
  ctx.scale(s,s*aspect)
  ctx.rotate(Math.atan2(v.y,v.x))
  ctx.lineWidth=1.5/s
  ctx.strokeStyle='#ff9274'
  ctx.strokeRect(open-back,-width,end+back-open,2*width)
  ctx.fillStyle='#ffdbac'
  ctx.fillRect(Math.min(end,open+front)-1/s,-width,2/s,2*width)
  ctx.restore()
  const count=group.length-Number(group.includes(landing))
  return (kind==='burst'?'Burst':'Volley')+(count>1?' ×'+count:'')
}
