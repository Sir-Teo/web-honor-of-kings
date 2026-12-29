import {tickRate,advanceTime} from './match-clock.js'
import {open,travel} from './nav.js'

export const maxStrideSpeed=16

// Two consecutive steps in the same direction establish a speed. Do
// not bridge a gap in sampling, a change of life or a teleport.
export function sampleStride(g,u,dt,old){
  const continuous=old&&old.life===u.life&&old.at>=g.time-dt-1e-8
  const sample={x:u.x,y:u.y,life:u.life,at:g.time,since:continuous?old.since:g.time}
  if(!continuous||!u.moving||u.teleportedAt>old.at)return sample
  const dx=u.x-old.x,dy=u.y-old.y,d=Math.hypot(dx,dy)
  if(d<.001||d>dt*maxStrideSpeed)return sample
  sample.dx=dx/d
  sample.dy=dy/d
  if(old.dx!=null&&old.dx*sample.dx+old.dy*sample.dy>.94)sample.speed=d/dt
  // A runner sliding along a bank can resume their old heading at its
  // end. Retain that visible approach only while terrain alone explains
  // every step. An actual turn, speed change or lost sample clears it.
  if(!g.settings?.leadAim)return sample
  if(!sample.speed)sample.pace=d/dt
  const approach=old.slide??old,speed=approach.speed??approach.pace
  if(speed&&Math.abs(old.at+dt-g.time)<1e-8){
    const length=speed*dt
    if(Math.abs(dx-approach.dx*length)>1e-6||Math.abs(dy-approach.dy*length)>1e-6){
      const p={x:old.x,y:old.y}
      travel(p,{x:approach.dx,y:approach.dy},length)
      if(Math.hypot(p.x-u.x,p.y-u.y)<1e-7)
        sample.slide=old.slide??{dx:approach.dx,dy:approach.dy,speed}
    }else if(old.slide&&!sample.speed){
      // An exact return to the observed approach confirms the pace on
      // the first free step, even after a sharp change at the bank.
      sample.slide=old.slide
    }
  }
  return sample
}

// Read only the last visible steps, never movement orders or patrol goals.
// A turn or dash may already have happened earlier in this simulation tick.
export function trackedStride(g,u,v,track=v.observed,velocity=track){
  if(!velocity?.speed||!v.hp||track.life!==v.life||g.time-track.at>.15||v.stun>g.time||
    g.concealed(v,u.team))return
  const dx=v.x-track.x,dy=v.y-track.y,moved=Math.hypot(dx,dy)
  if(moved>maxStrideSpeed*(g.time-track.at)+.001||dx*track.dx+dy*track.dy<moved*.94)return
  return velocity
}

// The first step along a bank can turn more sharply than the threshold
// for a new walking speed. A verified slide still has the original pace.
export function projectileStride(g,u,e){
  const sample=e.hero?e.observed:g.projectileTracks?.get(e)
  return trackedStride(g,u,e,sample,sample?.slide??sample)
}

// Casts from the input queue resolve before any unit walks. Later in
// the same tick only runners whose turn is still ahead get that stride.
// This affects position only, never projectile speed or release time.
export const walkPending=(g,e)=>g.nextWalker!=null&&g.units.indexOf(e)>=g.nextWalker

// A projectile or chain may revisit a unit at several times. Cache
// each visible path for this draw, before the impact tick's walk.
export function stridePositions(g,u,pace){
  const routes=new Map()
  return (e,at)=>{
    if(!routes.has(e)){
      const track=projectileStride(g,u,e)
      routes.set(e,track&&{points:[e],dir:{x:track.dx,y:track.dy},speed:track.speed,pending:walkPending(g,e)?1:0})
    }
    const path=routes.get(e)
    if(!path)return e
    const {points,dir,speed,pending}=path
    const n=Math.max(0,Math.round((at-g.time)*tickRate)-1+pending)
    while(points.length<=n){
      const {x,y}=points.at(-1),p={x,y}
      const walk=pace?pace(e,advanceTime(g.time,(points.length-pending)/tickRate),dir,speed):speed
      travel(p,dir,walk/tickRate)
      points.push(p)
    }
    return points[n]
  }
}

export function stridePoint(v,track,seconds,maxLead=9){
  const point={x:v.x,y:v.y}
  travel(point,{x:track.dx,y:track.dy},Math.min(maxLead,track.speed*seconds))
  return point
}

// Advance the leading edge and retain the previous rear edge. A runner
// may join the shot after its nose passes or just as the wave expires.
export function sweepFrames(t,shot){
  const {area,speed,front,release,duration}=shot
  const first=Math.max(1,Math.ceil((release-t)*tickRate-1e-8))
  const last=Math.max(first,Math.ceil((release+duration-t)*tickRate-1e-8))
  const steps=[]
  let before=0
  for(let n=first;n<=last;n++){
    const at=advanceTime(t,n/tickRate)
    const d=Math.min(area.hi-front,Math.max(0,at-release)*speed)
    steps.push({at,n,lo:area.lo+before,hi:front+d,width:area.width})
    before=d
  }
  return steps
}

export function strideSamples(e,track,steps,pending=false){
  const p={x:e.x,y:e.y},dir={x:track.dx,y:track.dy}
  const points=[]
  // Projectiles resolve before walking in Match.tick. Each sample
  // therefore uses the position at the end of the preceding tick.
  const skip=pending?0:1
  let ticks=0
  for(const step of steps){
    while(ticks<step.n-skip){
      travel(p,dir,track.speed/tickRate)
      ticks++
    }
    points.push({x:p.x,y:p.y})
  }
  return points
}

// Queued attacks resolve before the impact tick's walk. Follow the
// last visible bearing one step at a time, including a slide along a wall.
export function blastPoint(g,u,v,delay){
  const track=projectileStride(g,u,v)
  if(!track)return v
  // A runner later in the movement pass still has this tick's stride.
  // Between ticks and after that runner's turn only future walks count.
  const pending=walkPending(g,v)
  const n=Math.ceil(delay*tickRate-1e-8)+(pending?1:0)
  if(n<=1)return v
  // A displaced hero may start inside terrain, where the next small
  // walking step cannot leave the wall. Keep the last visible bearing.
  if(!open(v.x,v.y))return stridePoint(v,track,(n-1)/tickRate)
  return strideSamples(v,track,[{n}])[0]
}

// Sample once per visible body and reuse its path for every candidate
// heading, including all five lanes of a single barrage.
export function stridePaths(g,u,origin,steps,range,hidden,{dash,committed,leaps=false,lead=true}={}){
  const paths=[]
  const horizon=(steps.at(-1).n-(g.nextWalker==null?1:0))/tickRate
  let moving=false
  const candidates=g.enemies(u,range+maxStrideSpeed*horizon,origin)
  // A leaper can be untargetable now. A late dash can enter a short
  // return leg faster than the walking horizon allows.
  // Keep the original unit order when merging it back for tied contacts.
  const extra=e=>leaps&&e.halberd||committed?.(e)
  const include=(leaps||committed)&&g.heroes.some(e=>e.team!==u.team&&extra(e))
  const visible=include?g.units.filter(e=>extra(e)?e.team!==u.team&&e.hp&&!e.retired:candidates.includes(e)):candidates
  for(const e of visible){
    if(e.kind==='tower'||e.kind==='base'||hidden(e))continue
    // A committed dash has known tick positions even with walk lead off.
    if(dash&&(e.tempestDash||extra(e))){
      paths.push({e,points:steps.map(s=>dash(g,e,s.at))})
      moving=true
      continue
    }
    const track=lead&&projectileStride(g,u,e)
    if(Math.hypot(e.x-origin.x,e.y-origin.y)>range+(track?.speed||0)*horizon)continue
    const path={e,track}
    if(track){
      moving=true
      path.points=strideSamples(e,track,steps,walkPending(g,e))
    }
    paths.push(path)
  }
  if(moving)return paths
}
