import {fork} from './unit.js'
import {advanceArrow,featherCovers,featherDepth,releasedArrow} from './garuda.js'
import {arrowContact} from './volley-impact.js'
import {advancing} from './river-motion.js'
import {supportDash} from './support-motion.js'
import {strikeDash,strikeDashPoint} from './strike-motion.js'
import {trackedStride} from './stride.js'
import {restedBonus} from './movement.js'
import {travel} from './nav.js'
import {combatRunner,walkStep} from './ground-steering.js'
import {marchPreview} from './march-preview.js'
import {flightSpeed} from './shadow.js'
import {maxMarchSpeed} from './waves.js'
import {arrowWindow} from './garuda-motion.js'
import {advanceTime,tickRate} from './match-clock.js'
import {contactOrder} from './projectiles.js'
import {inSight} from './vision.js'
import {reacted} from './difficulty.js'
import {advanceNimbus,copyNimbus,endRecall,recallTick,shroudGuardEnd} from './wukong.js'

function stationaryTick(t,e,along,open,depth,stride,ticks,first=1){
  const n=Math.max(first,Math.ceil((Math.max(open,along-depth)-1e-8)/stride),
    e.untargetableUntil>t?Math.ceil((e.untargetableUntil-t)*tickRate-1e-8):1)
  if(n<=ticks&&along>=(n-1)*stride-depth-1e-8&&!(e.untargetableUntil>advanceTime(t,n/tickRate)))return n
}

// Basic attacks pierce blockers. Only the rider's own crossing matters.
// Use the shifted hand origin and cap the rear edge at the release point.
function featherSweep(f,point,n,t){
  if(point.untargetableUntil>t)return false
  const {origin,v,width,back,speed,left}=f
  const x=point.x-origin.x,y=point.y-origin.y
  const start=(n-1)*speed/tickRate,end=Math.min(left,n*speed/tickRate)
  return featherCovers(x*v.x+y*v.y-start,x*v.y-y*v.x,end-start,width,Math.min(featherDepth,back+start))
}

// Consume each shot at its first crossing on this path. Keep a
// private flight copy so the next sweep uses the match's exact edge.
function sweepCrossings(frame,shots,n,e,earlier,events,branch){
  const point=frame.units[0]
  let keep=0,first
  for(const shot of shots){
    const {f,copy}=shot
    if(f.arrow?advanceArrow(frame,copy,1/tickRate):featherSweep(f,point,n,frame.time)){
      const order=(point.x-f.p.x)*f.v.x+(point.y-f.p.y)*f.v.y
      events.push({f,n,order,earlier,e,...branch})
      if(first==null||f.index<first)first=f.index
    }else if(n<f.ticks)shots[keep++]=shot
  }
  shots.length=keep
  return first
}

// Sample the rider before each movement pass. Any wave can stop the
// flight, even a ray which never reaches the observer. Cache the swept
// crossings for each possible landing once for all dodge candidates.
function riderCrossings(g,e,earlier,rays,ticks,events){
  const rider=fork(e),shots=rays.map(f=>({f,copy:{...f.p}}))
  copyNimbus(rider,e)
  const frame={units:[rider]},until=recallTick(e,g.time)
  for(let n=1;n<=ticks&&shots.length;n++){
    const at=frame.time=advanceTime(g.time,n/tickRate)
    if(at>until)break
    const first=sweepCrossings(frame,shots,n,e,earlier,events,{airborne:true,route:{x:rider.x,y:rider.y}})
    if(first!=null){
      // An interruption over terrain returns to the last open point.
      // The rest of this tick's arrows already see that landing.
      const point={x:rider.x,y:rider.y,nimbus:rider.nimbus,untargetableUntil:e.untargetableUntil}
      endRecall(point)
      for(const f of rays){
        if(f.ticks<n)continue
        if(!f.arrow){
          // A preceding shot has already passed on this tick.
          for(let k=f.index>first?n:n+1;k<=f.ticks;k++){
            if(!featherSweep(f,point,k,advanceTime(g.time,k/tickRate)))continue
            events.push({f,n:k,order:0,earlier,e,afterLanding:n,route:point})
            break
          }
          continue
        }
        const {p,v,width,front,open,speed}=f
        const x=point.x-p.x,y=point.y-p.y,order=x*v.x+y*v.y
        if(order>f.left+front+1e-8||Math.abs(x*v.y-y*v.x)>width+1e-8)continue
        const contact=stationaryTick(g.time,e,order,open,front,speed/tickRate,f.ticks,n)
        if(!contact)continue
        if(contact>n||f.index>first)events.push({f,n:contact,order,earlier,e,afterLanding:n,route:point})
        // If this arrow already swept before the interruption, it
        // can still catch the grounded rider with its trailing edge.
        if(contact===n&&stationaryTick(g.time,e,order,open,front,speed/tickRate,f.ticks,n+1))
          events.push({f,n:n+1,order,earlier,e,afterLanding:n,route:point})
      }
    }
    advanceNimbus(rider,at)
  }
}

// Project only the last observed heading, never a teammate's destination.
// A hit changes Sprint or rested speed before that tick's movement pass.
// Branch once per possible first hit, sharing those paths across dodges.
function runnerCrossings(g,e,earlier,track,shots,ticks,events){
  const dir={x:track.dx,y:track.dy},dt=1/tickRate
  const slows=e.sprintUntil>g.time||restedBonus(e)
  function trace(runner,active,start,afterHit){
    const frame={units:[runner]},branch={slows,afterHit}
    for(let n=start;n<=ticks&&active.length;n++){
      const at=frame.time=advanceTime(g.time,n*dt)
      const contact=sweepCrossings(frame,active,n,e,earlier,events,branch)
      if(!active.length)break
      if(contact!=null&&slows&&!afterHit){
        const slower=combatRunner(runner,at)
        travel(slower,dir,walkStep(g,slower,dir,at,dt))
        trace(slower,active.map(({f,copy})=>({f,copy:{...copy}})),n+1,n)
      }
      travel(runner,dir,walkStep(g,runner,dir,at,dt))
    }
  }
  trace({...e},shots,1)
}

// A soldier can step across a ray or fall to an earlier arrow. Collect
// the first crossing of each visible body with each released arrow once,
// then reuse that order for every candidate dodge.
function crossings(g,u,rays,ticks,ride,basics){
  const events=[],troops=[]
  let earlier=true
  for(const e of rays.length?g.units:[u]){
    if(e===u){
      earlier=false
      if(ride){
        const shots=basics.length?rays.concat(basics):rays
        const count=basics.reduce((n,f)=>Math.max(n,f.ticks),ticks)
        riderCrossings(g,u,false,shots,count,events)
      }
      continue
    }
    if(!e.hp||e.team===1-u.team||e.kind==='tower'||e.kind==='base'||e.buff&&e.returning)continue
    if(e.nimbus){
      if(!g.concealed(e,u.team))riderCrossings(g,e,earlier,rays,ticks,events)
      continue
    }
    if(strikeDash(e)||e.halberd||advancing(e)){
      if(g.concealed(e,u.team))continue
      // A committed move can cross outside the walking margin. Advance
      // the rays even during a leap, when the body cannot intercept.
      const shots=rays.map(f=>({f,copy:{...f.p}}))
      const body=fork(e),frame={units:[]}
      const route=advancing(e)&&supportDash(g,e,u.team)
      for(let n=1;n<=ticks&&shots.length;n++){
        frame.time=advanceTime(g.time,n/tickRate)
        const point=route?route(frame.time):strikeDashPoint(g,e,frame.time)
        if(point){
          body.x=point.x
          body.y=point.y
          frame.units[0]=body
        }else frame.units.length=0
        sweepCrossings(frame,shots,n,e,earlier,events)
      }
      continue
    }
    const moving=e.kind==='minion'&&e.lane!=null&&(e.speed||e.squad||e.flight)
    const sample=e.hero&&!e.recall&&g.coverTracks?.get(e)
    const track=sample&&trackedStride(g,u,e,sample,sample.slide??sample.turn??sample)
    const maxSpeed=track?8:moving?(e.flight?flightSpeed:Math.max(e.speed||0,maxMarchSpeed)):0
    const margin=maxSpeed*ticks/tickRate
    let troop,shots
    for(const f of rays){
      const {p,v,width,front,open,left,speed}=f
      const x=e.x-p.x,y=e.y-p.y,order=x*v.x+y*v.y
      if(order<open-front-margin-1e-8||order>left+front+margin+1e-8||
        Math.abs(x*v.y-y*v.x)>width+margin+1e-8)continue
      if(g.concealed(e,u.team))break
      if(track){
        shots??=[]
        shots.push({f,copy:{...p}})
      }else if(moving){
        if(!troop)troops.push(troop={e,earlier,shots:[]})
        troop.shots.push({f,copy:{...p}})
      }else{
        const n=stationaryTick(g.time,e,order,open,front,speed/tickRate,f.ticks)
        if(n)events.push({f,n,order,earlier,e})
      }
    }
    if(shots)runnerCrossings(g,e,earlier,track,shots,ticks,events)
  }
  if(troops.length){
    const march=marchPreview(g,troops.map(t=>t.e),u.team,ticks)
    const frame={units:[]}
    for(let n=1;n<=ticks;n++){
      if(n>1)march.step(n-1)
      frame.time=advanceTime(g.time,n/tickRate)
      for(const {e,earlier,shots} of troops){
        if(!shots.length)continue
        const m=march.copies.get(e)??e
        frame.units[0]=m
        sweepCrossings(frame,shots,n,e,earlier,events)
      }
    }
  }
  return events.sort((a,b)=>a.n-b.n||a.f.index-b.f.index||contactOrder(a.order,b.order))
}

// If the observer intercepted an earlier shot, the body behind them
// may survive to block the next one. Recompute damage only when a walk
// changes which crossings precede the observer.
function coverFor(g,events,viewer){
  let blocked,ends
  return (hits,plan)=>{
    let changed=false
    const arrivals=new Map()
    for(const {at,f,route} of hits){
      if(!f.arrow)continue
      const n=Math.round((at-g.time)*tickRate)
      let order=f.along
      if(route)order=(route.x-f.p.x)*f.v.x+(route.y-f.p.y)*f.v.y
      else if(plan?.v)order+=Math.min(plan.limit,plan.travel[n])*(plan.v.x*f.v.x+plan.v.y*f.v.y)
      arrivals.set(f,{n,order})
    }
    for(const event of events){
      const hit=arrivals.get(event.f)
      const delta=hit&&contactOrder(event.order,hit.order)
      const before=!hit||event.n<hit.n||event.n===hit.n&&(delta<0||delta===0&&event.earlier)
      if(event.before!==before){event.before=before;changed=true}
    }
    if(changed)({blocked,ends}=resolveCrossings(g,events,viewer))
    for(const hit of hits)if(ends.has(hit.f))hit.end=ends.get(hit.f)
    return blocked
  }
}

function resolveCrossings(g,events,viewer,rider){
  const blocked=new Set(),ends=new Map()
  const bodies=new Map()
  for(const {f,e,n,order,before,airborne,afterLanding,route,slows,afterHit} of events){
    if(blocked.has(f)||ends.has(f))continue
    let body=bodies.get(e)
    if(!body)bodies.set(e,body={target:e,x:e.x,y:e.y,hp:e.hp,recall:recallTick(e,g.time)})
    // A rider follows exactly one branch. Only a confirmed hit
    // selects the grounded crossings for this and later sweeps.
    if(!body.hp||body.landingTick!==afterLanding)continue
    // Unlike a Nimbus landing, the slower walk first changes position
    // on the following sweep. Simultaneous rays see the same runner.
    if(slows&&(body.hitTick<n?body.hitTick:undefined)!==afterHit)continue
    // Flight resolves before Recall on a tie. A damaging contact
    // cancels the return on this copy, even through a shield.
    const at=advanceTime(g.time,n/tickRate)
    if(body.recall>g.time&&body.recall<at-1e-8)continue
    if(before===false){
      // Clip the painted lane behind the observer at surviving cover,
      // keeping the full reach of any preceding sweep.
      const previous=(n-1)*f.speed/tickRate
      ends.set(f,Math.max(order,n>1&&previous>=f.open?previous+f.front:f.open-f.front))
      continue
    }
    if(e===rider)f.ride={at,route}
    blocked.add(f)
    const {p}=f
    if(arrowContact(g,p.u,body,at,p.u,p.damage,p.scatter,viewer,!f.arrow)){
      if(airborne)body.landingTick=n
      if(slows)body.hitTick??=n
    }
  }
  return {blocked,ends}
}

export function arrowFlights(g,u,point,dt,hidden,ride=false,basics=[]){
  const rays=[],near=[]
  const landing=point===u&&(u.halberd?.to||u.tempestDash?.to||u.lightningDash?.end||u.staffDash?.to||u.chargeDash?.to)
  // A vault can continue beyond the approach endpoint. Keep the fan
  // intact until the contact scan has decided which rays can reach it.
  const extra=point===u&&advancing(u)?Infinity:landing?Math.hypot(landing.x-u.x,landing.y-u.y):0
  let ticks=0
  for(const [index,p] of g.feathers.entries()){
    if(!releasedArrow(p,1-u.team,g.time)||!inSight(g,p,u.team,u)||hidden?.has(p.u))continue
    // Bots steer across the whole sustained fan. Detached Burst shots
    // have their own reaction delay.
    if(dt!=null&&(!p.scatter||!reacted(g,u,p,dt)))continue
    const {box,open,close}=arrowWindow(p)
    if(open>close+1e-8)continue
    const {v}=p,{depth,width,speed}=box
    const x=point.x-p.x,y=point.y-p.y,along=x*v.x+y*v.y,side=y*v.x-x*v.y
    const stride=speed/tickRate
    const count=Math.min(Math.ceil((p.left-1e-7)/stride),1+Math.floor((close+1e-8)/stride))
    const f={p,v,origin:p,arrow:true,kind:p.scatter?'burst':'volley',width,speed,along,side,open,
      left:close,front:depth,back:depth,ticks:count,end:close+depth,index}
    rays.push(f)
    ticks=Math.max(ticks,count)
    // A shot outside the walking margin can still remove cover.
    const margin=extra+8*count/tickRate
    if(Math.abs(side)<=width+margin&&along>=open-depth-margin&&along<=close+depth+margin)near.push(f)
  }
  if(near.length||ride&&(rays.length||basics.length)){
    let events=crossings(g,u,rays,ticks,ride,basics)
    if(ride){
      // The rider can cross beyond the walking margin. Resolve all
      // released rays together, then omit the rider from the separate
      // check for cancelling the flight or walking out of the path.
      resolveCrossings(g,events,u.team,u)
      events=events.filter(event=>event.e!==u)
    }
    if(events.length){
      const cover=coverFor(g,events,u.team)
      for(const f of near)f.cover=cover
    }
  }
  if(!ride)return near
  const walking=new Set(near)
  return rays.filter(f=>f.ride||walking.has(f))
}

export function blockedArrows(hits,plan){
  for(const hit of hits)if(hit.f.cover)return hit.f.cover(hits,plan)
}

export function arrowArrival(g,u,f){
  const {along,side,width,open,left,front,speed,ticks}=f
  if(Math.abs(side)>width+1e-8||along<open-front-1e-8||along>left+front+1e-8)return
  const n=stationaryTick(g.time,u,along,open,front,speed/tickRate,ticks)
  if(!n)return
  return advanceTime(g.time,n/tickRate)
}

// A forward arrow can spend Shroud before Burst. A tie goes to Dread
// because queued skills run before flight on the same simulation step.
export function dreadProtected(g,u,at,point=u){
  if(u.indomitable>at)return true
  if(!(u.shroud>g.time))return false
  const hits=[]
  for(const f of arrowFlights(g,u,point)){
    const time=arrowArrival(g,u,f)
    if(time!=null)hits.push({f,at:time})
  }
  const blocked=blockedArrows(hits)
  let first=Infinity
  for(const {at:hit,f} of hits){
    if(blocked?.has(f))continue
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
  for(const {f,end=f.end} of group){
    const {p,v,open,back,width}=f
    ctx.save()
    ctx.translate(...screen(p))
    ctx.scale(s,s*aspect)
    ctx.rotate(Math.atan2(v.y,v.x))
    ctx.rect(open-back,-width,end+back-open,2*width)
    ctx.restore()
  }
  ctx.fillStyle='#ff754433'
  ctx.fill()
  const {f,end=f.end}=group[0],{p,v,open,back,width,front}=f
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
