import {flameMotion,flameIntercept,flameLead,flameOrigin,flameRelease} from './flame-motion.js'
import {controlDuration} from './boots.js'
import {movementPoints,movementScale} from './movement.js'
import {travel} from './nav.js'
import {flameTargets,cinderPulses,cinderInterval,cinderSlow,cinderStun,cinderSlowTime} from './angela.js'
import {cinderPath,cinderPoint} from './angela-path.js'
import {advanceTime,impactTime,tickRate} from './match-clock.js'
import {dist} from './kits.js'
import {strikeDash,strikeDashPoint} from './strike-motion.js'

// Aiming, projectile flight and the released vortex share a timeline.
// A visible blocker stops the front of the orb, not its center.
export function cinderContact(g,p,hidden){
  if(p.launched){
    const motion=flameMotion(g,p.u,1,hidden,p,p)
    if(motion)return sweptCinders(p,motion)
  }
  const first=flameTargets(g,p,p.left).find(e=>!hidden(e))
  const {x,y,v}=p
  const along=first?(first.x-x)*v.x+(first.y-y)*v.y:0
  const d=first?Math.max(0,along-p.front):p.left
  const origin={x:x+v.x*d,y:y+v.y*d}
  const wait=Math.max(0,p.release-g.time)+d/cinderPath.speed
  return {origin,v,first,reach:d+p.front,start:impactTime(g.time,wait),ticks:0,radius:cinderPath.radius}
}

export function cinderAim(g,u,v,hidden,motion,draw,from=motion?.origin??flameOrigin(g,u,1)){
  const {distance,width,front}=cinderPath
  const p=draw??{u,x:from.x,y:from.y,v,width,front,left:distance,release:flameRelease(g,u,1)}
  return motion?sweptCinders(p,motion):cinderContact(g,p,hidden)
}

function sweptCinders(p,motion){
  const {v,front}=p
  const hit=flameIntercept(motion,p)
  // A body stepping sideways into the nose can't move the orb back.
  const d=hit?Math.max(hit.lo,hit.reach-front):p.left
  const origin={x:p.x+v.x*d,y:p.y+v.y*d}
  const start=hit?.at??motion.steps.at(-1).at
  const index=hit?.index??motion.steps.length-1
  return {origin,v,first:hit?.target,reach:d+front,start,ticks:0,radius:cinderPath.radius,motion,index,slow:p.slow??cinderSlow(p.u)}
}

export function cinderFrames(g,c,horizon=Infinity,h){
  const frames=[]
  let stopped
  for(let i=c.ticks;i<cinderPulses;i++){
    const time=c.start+i*cinderInterval
    if(time>g.time+horizon+1e-8)break
    // The vortex samples its own clock even if the match tick is late.
    const at=impactTime(g.time,time-g.time)
    const f={at,center:cinderPoint(c,time),radius:c.radius,direct:i===0?c.first:null}
    // A direct stun interrupts the dash at contact. Splash only slows
    // the next walk. Remaining dash steps can change later pulses.
    if(h&&strikeDash(h)){
      f.point=stopped??strikeDashPoint(g,h,at)
      if(f.direct===h&&inCinders(f,f.point)&&!(h.indomitable>at||h.shroud>at||h.invulnerable>at||h.untargetableUntil>at))
        stopped=f.point
    }
    frames.push(f)
  }
  return frames
}

export const inCinders=(f,h)=>dist(f.center,h)<=f.radius

// Follow a visible stride from detonation onward. A successful direct
// hit holds the runner in the vortex. Splash only slows their next steps.
// Defensive frames carry a dash point where control allows it.
export function cinderHits(frames,h,zone){
  const path=zone?.motion?.paths.find(p=>p.e===h)
  const track=path?.track
  let point=track?{...path.points[zone.index]}:h
  const dir=track&&{x:track.dx,y:track.dy}
  const slowed=track&&movementPoints(track.speed*movementScale*(1-zone.slow))/movementScale
  let first,count=0,stun=false,shroud=h.shroud,position,hold=0,slow=0
  const times=zone?[]:null
  let t=zone?.start
  for(const f of frames){
    if(path?.dash&&!stun)point=path.dash(f.at)
    if(track)while(t<f.at-1e-8){
      const dt=Math.min(1/tickRate,t-hold)
      if(dt>0)travel(point,dir,dt*(t<slow?slowed:track.speed))
      t=advanceTime(t,1/tickRate)
    }
    if(!inCinders(f,f.point??point)||h.untargetableUntil>f.at||h.invulnerable>f.at)continue
    times?.push(f.at)
    if(shroud>f.at){shroud=0;continue}
    if(!first){
      first=f
      if(track||path?.dash)position={...point}
    }
    if(!(h.indomitable>f.at)){
      const duration=controlDuration(h,f.at)
      if(f.direct===h){
        stun=true
        hold=advanceTime(f.at,cinderStun*duration)
      }
      slow=advanceTime(f.at,cinderSlowTime*duration)
    }
    count++
  }
  if(first)return times?{first,stun,count,times,position}:{first,stun,count}
}

// A runner can outrange the orb but still be inside the opening
// vortex. Check actual interceptors before turning toward that point.
export function leadCinders(g,u,target,direct,motion){
  const aim=flameLead(motion,u,target,direct)
  if(aim!==direct)return aim
  const end=motion?.paths.find(path=>path.e===target)?.points?.at(-1)
  if(!end)return direct
  const origin=motion.origin??u,distance=dist(origin,end)
  if(distance<=cinderPath.distance+cinderPath.front||distance>cinderPath.distance+cinderPath.radius)return direct
  const lead={x:(end.x-origin.x)/distance,y:(end.y-origin.y)/distance,distance}
  function score(v){
    const zone=cinderAim(g,u,v,null,motion)
    const hit=cinderHits(cinderFrames(g,zone),target,zone)
    return hit?(hit.stun?cinderPulses:0)+hit.count:0
  }
  return score(lead)>score(direct)?lead:direct
}

// Check nearby rays within the selected hero's collision width. Keep a
// direct stun ahead of splash, then maximize hits on the selected hero.
// Never spend a primary hit just to catch more bystanders.
export function assistedCinders(g,u,primary,original,motion,origin){
  const d=original.distance
  if(!(d>cinderPath.width)||g.concealed(primary,u.team))return original
  const sight=new Map()
  function hidden(e){
    if(!sight.has(e))sight.set(e,g.concealed(e,u.team))
    return sight.get(e)
  }
  const others=g.heroes.filter(e=>e!==primary&&e.hp&&e.team!==u.team&&!hidden(e))
  let best,choice=original
  function consider(aim){
    const zone=cinderAim(g,u,aim,hidden,motion,null,origin)
    const frames=cinderFrames(g,zone)
    const hits=cinderHits(frames,primary,zone)
    if(!hits)return
    const {stun,count}=hits
    if(best&&(best.stun&&!stun||stun===best.stun&&best.count>count))return
    let extra=0
    for(const e of others)extra+=cinderHits(frames,e,zone)?.count||0
    if(best&&best.stun===stun&&best.count===count&&extra<=best.extra)return
    best={stun,count,extra}
    choice=aim
  }
  consider(original)
  if(best?.stun&&!others.length)return original
  for(const side of [.5,-.5,1,-1]){
    const sin=side*(cinderPath.width-.12)/d,cos=Math.sqrt(1-sin*sin)
    consider({x:original.x*cos-original.y*sin,y:original.y*cos+original.x*sin,distance:d})
  }
  return choice
}
