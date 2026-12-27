import {barrageShape,canStrafe,strafePath,strafeDistance,strafeCovers} from './luban.js'
import {advanceTime,tickRate} from './match-clock.js'
import {inSight} from './vision.js'
import {reacted} from './difficulty.js'

const {travelLimit,velocity,front,back}=strafePath
const {reach,width}=barrageShape

// The windup is visible as a fixed firing lane. Once launched, the
// round itself can be visible even if the shooter disappears.
export function strafeFlights(g,u,point,dt,flights){
  for(const p of g.strafes)add(p)
  for(const job of g.queue){
    const p=job.fn.strafe
    if(p&&job.life===p.u.life&&p.u.swingMotion?.lane===p.lane&&canStrafe(p.u,g.time)&&
      !g.concealed(p.u,u.team))add(p)
  }
  function add(p){
    const f=strafeFlight(g,u,p,point,dt)
    if(f)flights.push(f)
  }
}

export function strafeFlight(g,u,p,point,dt){
  if(p.u.team===u.team||p.u.retired||p.seen.has(u))return
  const {start,v,distance}=p
  const origin={x:start.x+distance*v.x,y:start.y+distance*v.y}
  if(!inSight(g,origin,u.team,u)||dt!=null&&!reacted(g,u,p.lane,dt))return
  const x=point.x-origin.x,y=point.y-origin.y
  const along=x*v.x+y*v.y,side=y*v.x-x*v.y
  const startTick=Math.max(1,Math.ceil((p.release-g.time-1e-8)*tickRate))
  const ticks=Math.max(startTick,Math.ceil((p.release+travelLimit/velocity-g.time)*tickRate-1e-8))
  return {p,v,origin,kind:'strafe',along,side,width,front,back:-back,end:reach-distance,
    ticks,startTick}
}
// At higher attack speeds release often falls between ticks. The first
// sweep includes exactly that fraction of flight, even on the last round.
export function strafeAt(g,u,f,v,travel,limit,pad=0){
  const {along,side,p,ticks,startTick}=f
  const forward=v?v.x*p.v.x+v.y*p.v.y:0,lateral=v?v.y*p.v.x-v.x*p.v.y:0
  let from=p.distance
  for(let i=startTick;i<=ticks;i++){
    const at=advanceTime(g.time,i/tickRate)
    const to=strafeDistance(p,at),d=v?Math.min(limit,travel[i]):0
    const x=along+p.distance+d*forward
    if(strafeCovers(x,side+d*lateral,from,to,pad)&&!(u.untargetableUntil>at))return at
    from=to
  }
}
