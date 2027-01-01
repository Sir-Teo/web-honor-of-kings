import {instantBomb} from './bomb-safety.js'
import {arenaRadius,halberdInterrupt,halberdPoint,halberdLandingPoint} from './lu-bu.js'
import {strikeDash,strikeDashPoint} from './strike-motion.js'
import {blastOrigin} from './area-aim.js'
import {previewWait} from './skill-buffer.js'
import {shape} from './aim.js'
import {dist} from './kits.js'
import {flightRange} from './nav.js'
import {intercept,timeBomb,timeLapse} from './projectiles.js'
import {projectileStride,strideSamples,sweepFrames,maxStrideSpeed} from './stride.js'
import {advanceTime,tickRate} from './match-clock.js'
import {turn,sweepWindows,windows,margin,facing} from './aim-windows.js'
import {coversStrike} from './strike-shapes.js'

export const lapseReach=timeLapse.distance+timeLapse.spawn+timeLapse.blast

export function timeRange(start,dx,dy,path){
  const end=flightRange(start,dx,dy,path.distance+path.spawn)
  const spawn=Math.min(path.spawn,end)
  return {left:end-spawn,spawn,reach:end}
}

export function trajectory(u,start,v,path){
  const length=Math.hypot(v.x,v.y)
  const dx=length?v.x/length:1,dy=length?v.y/length:0
  return {x:start.x,y:start.y,u,dx,dy,...timeRange(start,dx,dy,path),
    width:path.radius,front:path.front,speed:path.speed}
}

// Only the release origin can move during the throw. Reuse the actual
// remaining distance once the bomb has left Sun Bin's hands.
function prepare(g,u,ultimate,hidden,shot,origin=u,queued=false){
  const path=ultimate?timeLapse:timeBomb
  const flying=shot&&!shot.drawing
  if(flying)origin=shot
  const wait=!shot&&u===g.player?previewWait(g,ultimate?2:0):0
  const release=flying?g.time:shot?.release??advanceTime(g.time,wait+path.release)
  const left=flying?shot.left:path.distance
  const {speed,front,radius:width}=path
  const area={lo:0,hi:left+front,width}
  const steps=sweepFrames(g.time,{area,release,front,speed,duration:left/speed})
  // A queued smart tap chooses its bearing before this tick's walk.
  // Include that stride without moving the projectile's contact clock.
  if(queued)for(const step of steps)step.n++
  const horizon=(steps.at(-1).n-1)/tickRate
  const range=Math.hypot(area.hi,width)+path.blast+1e-8
  const paths=[]
  for(const e of g.units){
    if(!e.hp||e.team===u.team||e.kind==='tower'||e.kind==='base'||e.buff&&e.returning)continue
    const dash=strikeDash(e)
    const d=e.halberd?Math.min(dist(origin,e),dist(origin,e.halberd.to)):dist(origin,e)
    // A scripted dash can cross the entire strip faster than walking.
    if(!dash&&d>range+maxStrideSpeed*horizon||hidden(e))continue
    if(e.halberd&&!flying){
      const interrupted=halberdInterrupt(g,u,e,steps[0].at)
      if(interrupted&&dist(origin,interrupted.center)<=arenaRadius+1e-8)
        return {interrupted,paths:[],ultimate,path,origin}
    }
    if(dash){
      const points=steps.map(s=>strikeDashPoint(g,e,s.at))
      if(d<=range||points.some(p=>dist(origin,p)<=range))paths.push({e,points})
      continue
    }
    const track=!e.halberd&&(u!==g.player||g.settings.leadAim)&&projectileStride(g,u,e)
    if(d>range+(track?.speed||0)*horizon)continue
    const points=track&&strideSamples(e,track,steps)
    paths.push({e,points})
  }
  // Preserve unit order for ties at the front of each sweep. An untargetable
  // unit can reappear during flight and intercept a later frame.
  for(const [i,frame] of steps.entries()){
    frame.time=frame.at
    frame.elapsed=i?1/tickRate:Math.min(1/tickRate,Math.max(0,frame.at-release))
    frame.targets=[]
    frame.stopped=[]
    for(const {e,points} of paths){
      if(e.untargetableUntil>frame.at||e.invulnerable>frame.at)continue
      const p=points?points[i]:halberdPoint(e,frame.at)
      if(!p)continue
      const body={x:p.x,y:p.y,hp:e.hp,team:e.team,target:e}
      frame.targets.push(body)
      // Stopping a walk does not cancel a committed leap or dash.
      frame.stopped.push(points&&!strikeDash(e)?{x:e.x,y:e.y,hp:e.hp,team:e.team,target:e}:body)
    }
  }
  return {g,u,ultimate,origin,path,steps,paths,area,flying,shot,release}
}

function trace(plan,v,stopped=false){
  const {u,ultimate,origin,path,steps,flying,shot}=plan
  const b=flying?{...shot}:trajectory(u,origin,v,path)
  const {dx,dy}=b
  const width={radius:path.radius,front:path.front}
  for(const frame of steps){
    // Accumulate the same fractions as advanceTimeFlight. Recomputing
    // from total distance can flip a crossing at the strict rear edge.
    const step=Math.min(b.left,frame.elapsed*path.speed)
    const targets=stopped?frame.stopped:frame.targets
    const contact=intercept(frame,b,step,width,targets)?.first
    if(!contact&&b.left>step+1e-8){
      b.x+=dx*step
      b.y+=dy*step
      b.left-=step
      continue
    }
    const start=flying?shot.origin:origin
    const center=contact?{x:contact.x,y:contact.y}:ultimate?
      {x:start.x+dx*b.reach,y:start.y+dy*b.reach}:null
    const target=contact?.target
    // Several smart-aim bearings can stop on the same carrier in
    // this frame. Cache the result only on its private sampled pose.
    const instant=!!target&&!ultimate&&(contact.instant??=instantBomb(plan.g,u,target,frame.at,center,shot))
    const victims=[]
    if(center)for(const p of targets){
      const e=p.target
      if(e.hero&&(e===target||(ultimate||instant)&&dist(p,center)<=path.blast+(ultimate?1e-8:0)))
        victims.push({target:e,p})
    }
    const reach=contact?(contact.x-origin.x)*dx+(contact.y-origin.y)*dy:
      ultimate?b.reach:b.reach-b.spawn+path.front
    return {center,target,at:frame.at,radius:path.blast,victims,reach,instant}
  }
}

export function timePreview(g,u,v,spec){
  const plan=timeLanding(g,u,v,spec)
  return plan.center?plan:null
}

export function timeLanding(g,u,v,spec,shot,origin=u,hidden=e=>g.concealed(e,u.team)){
  const ultimate=spec===shape(u.hero,2)
  if(!shot&&origin===u&&u===g.player)origin=blastOrigin(g,ultimate?2:0)
  const plan=prepare(g,u,ultimate,hidden,shot,origin)
  if(plan.interrupted)return {interrupted:plan.interrupted,ultimate,shot,reach:0,victims:[],trails:[],dodges:[]}
  const result=trace(plan,v)
  const areaHit=ultimate||result.instant
  if(!shot&&origin!==u)result.origin=origin
  const trails=[],dodges=[],misses=[]
  for(const {e,points} of plan.paths){
    if(e.halberd){
      const victim=result.victims.find(h=>h.target===e)
      if(victim){
        if(halberdLandingPoint(e,result.at))trails.push({target:e,p:victim.p,inside:true})
        continue
      }
      // A nearer blocker ends the line. A field can still cover a
      // leaper's old position even if they were outside the line.
      const along=(e.x-plan.origin.x)*v.x+(e.y-plan.origin.y)*v.y
      const crossing=along<=result.reach+1e-8&&coversStrike(plan.area,plan.origin,v,e)&&
        plan.steps.find(s=>s.hi+1e-8>=along&&s.at<=result.at)
      if(crossing&&!halberdPoint(e,crossing.at)||
         areaHit&&dist(result.center,e)<=result.radius+1e-8&&!halberdPoint(e,result.at))dodges.push(e)
      continue
    }
    if(!points)continue
    const p=result.victims.find(h=>h.target===e)?.p
    if(p||e===result.target)trails.push({target:e,p:p||result.center,inside:true})
    else if(e.hero){
      const along=(e.x-plan.origin.x)*v.x+(e.y-plan.origin.y)*v.y
      const line=coversStrike(plan.area,plan.origin,v,e)&&along<=result.reach+1e-8
      const splash=areaHit&&dist(result.center,e)<=result.radius+1e-8
      if(!line&&!splash)continue
      const index=plan.steps.findIndex(s=>splash?s.at===result.at:s.hi+1e-8>=along)
      if(index<0||plan.steps[index].at>result.at)continue
      const point=points[index]
      trails.push({target:e,p:point,inside:false})
      if(strikeDash(e)&&dist(point,e)>1e-8)misses.push({target:e,p:point})
    }
  }
  return {...result,ultimate,trails,dodges,misses,shot}
}

// If no unit catches Time Lapse, the clock still opens at the end
// of the throw. Include headings that cover a hero with its outer rim.
function endCuts(cuts,origin,p,path){
  const r=path.distance+path.spawn,d=dist(origin,p)
  if(!d||Math.abs(d-r)>=path.blast)return
  const a=Math.atan2(p.y-origin.y,p.x-origin.x)
  const half=Math.acos((d*d+r*r-path.blast*path.blast)/(2*d*r))
  cuts.push((a-half+turn)%turn,(a+half+turn)%turn,a<0?a+turn:a)
}

function bearings(plan,primary,direct){
  const {origin,steps,paths,area,ultimate,path}=plan
  const side=Math.atan2(direct.y,direct.x)+Math.PI/2
  const cuts=[(side+turn)%turn,(side+Math.PI)%turn]
  for(const {e,points} of paths){
    if(!points||e===primary)windows(cuts,area,origin,e,0)
    if(e.halberd){
      windows(cuts,area,origin,e.halberd.to,0)
      if(ultimate)endCuts(cuts,origin,e.halberd.to,path)
    }
    if(points)for(const [a,b] of sweepWindows(origin,steps,points))
      cuts.push((a+turn)%turn,b%turn)
    if(ultimate&&e.hero)endCuts(cuts,origin,points?points.at(-1):e,path)
  }
  return cuts.sort((a,b)=>a-b)
}

export function tapTime(g,u,slot,primary,direct,locked,queued,origin=u){
  const plan=prepare(g,u,slot===2,e=>g.concealed(e,u.team),null,origin,queued)
  const group=g.settings.groupAim&&!locked
  if(!plan.paths.some(p=>p.e===primary)||!group&&!plan.paths.some(p=>p.points||p.e.halberd))return direct
  function rank(v){
    const hit=trace(plan,v)
    if(!hit.victims.some(h=>h.target===primary))return
    const count=group?hit.victims.filter(({target:e})=>!(e.shroud>hit.at||e.teleportGuards||
      g.practice?.guard.has(e)||e.recall>g.time&&e.recall<hit.at)).length:1
    const stop=trace(plan,v,true).victims.some(h=>h.target===primary)
    return {count,stop:+stop,direct:+(hit.target===primary)}
  }
  let best=rank(direct),aim=direct,room=0
  if(best?.stop&&(!group&&best.direct||!slot&&best.direct&&!plan.paths.some(p=>p.e!==primary&&p.e.hero)))return direct
  const cuts=bearings(plan,primary,direct)
  for(let i=0;i<cuts.length;i++){
    const width=(cuts[i+1]??cuts[0]+turn)-cuts[i]
    if(width<2*margin)continue
    const v=facing(cuts[i]+width/2)
    if(v.x*direct.x+v.y*direct.y<=0)continue
    const next=rank(v)
    if(!next)continue
    const gain=best?next.count-best.count||next.stop-best.stop||next.direct-best.direct:1
    if(gain<0||!gain&&(aim===direct||width<=room))continue
    aim=v
    best=next
    room=width
  }
  return aim
}
