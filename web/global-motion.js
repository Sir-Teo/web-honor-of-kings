import {committedRoute} from './strike-motion.js'
import {hammerPoint} from './wuyan.js'
import {projectHalberd,halberdInterrupt,arenaRadius} from './lu-bu.js'
import {previewWait} from './skill-buffer.js'
import {advanceTime,tickRate} from './match-clock.js'
import {sunRelease,sunSpeed} from './hou-yi.js'
import {intercept,rocketStep,rocketBox,sunBox,rocketBlast,sunBlast,rocketWindup,rocketCenter,
  cannonPush,cannonKnockback,pushBox,recoilRange} from './projectiles.js'
import {fieldDiagonal,flightRange,travel} from './nav.js'
import {projectileStride,walkPending} from './stride.js'
import {advanceNimbus,copyNimbus,nimbusPoint,recallTick,shroudGuardEnd} from './wukong.js'
import {dist} from './kits.js'
import {dropsBefore,applyDrop,walkAfterDrop} from './ordnance-path.js'
import {windows,sweepWindows,turn,margin,facing} from './aim-windows.js'
import {flashLanding,flashTurn} from './common.js'
import {drawing} from './flash-windup.js'

export const globalSkill=(u,i)=>u.hero.id===112&&i===1||u.hero.id===169&&i===2
export const drawingGlobal=(g,u)=>(u.hero.id===112?g.rockets:g.sunArrows).find(s=>drawing(s,u))

// Flight precedes walking. On the launch tick the box already covers the
// muzzle, but it has zero travel. Keep the original deadline through Flash.
export function globalMotion(g,u,rocket,hidden,draw,{shift=0,origin=u,stopAt,start=stopAt}={}){
  const cast=start??advanceTime(g.time,!draw&&u===g.player?previewWait(g,rocket?1:2):0)
  const release=draw?.release??advanceTime(cast,rocket?rocketWindup:sunRelease)
  const shape=rocket?rocketBox:sunBox
  const drops=g.bombs?.length?dropsBefore(g,Infinity,u.team):[]
  const paths=[]
  for(const target of g.heroes){
    if(!target.hp||target.team===u.team||hidden(target))continue
    const dash=!target.halberd&&!target.recall&&committedRoute(g,u,target)
    const track=!dash&&!target.halberd&&!target.recall&&projectileStride(g,u,target)
    const dir=track&&{x:track.dx,y:track.dy}
    paths.push({target,dash,pending:walkPending(g,target),recall:recallTick(target,g.time),dir,speed:track?.speed,points:[],p:{x:target.x,y:target.y}})
  }
  const first=Math.max(1,Math.ceil((release-g.time)*tickRate-1e-8))
  const steps=[],body={travel:0}
  // A committed flight can put a hero farther down the line even
  // after the projectile has passed the original location.
  const stopped=Math.max(0,...paths.map(({target:e})=>{
    const end=e.halberd?.to??(e.nimbus&&e.spawn)
    return Math.max(dist(origin,e),end?dist(origin,end):0)
  }))
  for(let n=1;body.travel<=fieldDiagonal;n++){
    const time=advanceTime(g.time,n/tickRate)
    const dt=time-release<1e-8?0:Math.min(1/tickRate,time-release)
    const length=rocket?rocketStep(body,dt):dt*sunSpeed
    let far=stopped
    for(const path of paths){
      const {p,dir,speed}=path
      if(path.dash){
        const point=path.dash(time)
        p.x=point.x
        p.y=point.y
      }else if(n>1||path.pending){
        if(path.target.nimbus)nimbusPoint(path.target,advanceTime(g.time,(n-1)/tickRate),p)
        else if(dir)travel(p,dir,speed/tickRate)
      }
      // A queued tap compares a runner against stopping at the cast
      // point, after all walks before the reservation fires.
      if(time===stopAt)path.stop={x:p.x,y:p.y}
      if(n<first)continue
      path.points.push({x:p.x,y:p.y})
      far=Math.max(far,dist(origin,p))
    }
    if(n<first)continue
    // Neither shot can be overtaken by a visible walk. Leave room for
    // the launcher's displacement and the recoil of a nearby runner.
    if(body.travel>far+shift+(rocket?cannonKnockback:0)+1e-8)break
    steps.push({time,lo:body.travel,hi:body.travel+length+shape.front,width:shape.radius,length})
    body.travel+=length
  }
  const plan={u,origin,rocket,shape,steps,paths,shift,stopAt,game:g}
  // Landing resolves before either weapon releases, including ties.
  // Flash can move the shooter outside the arena between forecasts.
  for(const {target} of paths){
    const launch=halberdInterrupt(g,u,target,steps[0].time)
    if(!launch)continue
    plan.launches??=[]
    plan.launches.push(launch)
  }
  if(drops.length){
    // Keep release-tick drops with the flight. On a tie they land
    // after Shark Cannon but before Burning Sun Arrow.
    for(const drop of drops){
      const index=Math.round((drop.time-g.time)*tickRate)-first
      if(index<0)(plan.before??=[]).push(drop)
      else if(steps[index])(steps[index].drops??=[]).push(drop)
    }
  }
  return plan
}

// A push depends on the proposed heading and the victim's position at
// release. Continue from the displaced point, including slides along walls.
function candidate(path,origin,dx,dy,plan,stopped){
  const {target:e}=path
  const start=stopped&&!path.dash?path.stop??e:path.points[0]
  const body={x:start.x,y:start.y,hp:e.hp,team:e.team,invulnerable:e.invulnerable,target:e,recall:path.recall}
  const launch=plan.steps[0]
  if(e.nimbus)copyNimbus(body,e)
  if(plan.before||body.nimbus){
    const g=plan.game
    body.x=e.x;body.y=e.y
    let index=0
    for(let n=path.pending?0:1;;n++){
      const time=advanceTime(g.time,n/tickRate)
      if(time>=launch.time)break
      if(departed(body,time))return body
      if(e.halberd)projectHalberd(body,e,time)
      else if(path.dash&&time>g.time){
        const point=path.dash(time)
        body.x=point.x
        body.y=point.y
      }
      while(plan.before?.[index]?.time===time)applyDrop(g,body,plan.before[index++])
      if(!body.hp)return body
      if(body.nimbus)advanceNimbus(body,time)
      else if(path.dir&&(!stopped||time<plan.stopAt))walkAfterDrop(g,body,path,time)
    }
  }
  if(path.dash)Object.assign(body,path.points[0])
  if(e.halberd)projectHalberd(body,e,launch.time)
  if(departed(body,launch.time)||!plan.rocket||body.untargetableUntil>launch.time||e.untargetableUntil>launch.time||dist(body,origin)>recoilRange||
    !cannonPush(launch,origin,dx,dy,{...body,indomitable:e.indomitable}))return body
  if(!body.spent&&e.shroud>launch.time){
    body.invulnerable=shroudGuardEnd(launch.time)
    body.spent=true
    body.prior??=[]
    body.prior.push({u:plan.u,at:launch.time,power:0,spell:true})
  }else{
    travel(body,{x:dx,y:dy},cannonKnockback)
    body.pushed=true
  }
  return body
}

// A shot can interrupt Recall on the return tick. The following
// sweep no longer sees the hero at their previous position.
const departed=(body,time)=>body.recall&&body.recall<time-1e-8

function landDrops(plan,frame,bodies){
  for(const drop of frame.drops)for(const body of bodies)applyDrop(plan.game,body,drop)
}

export function globalSweep(plan,origin,dx,dy,range,stopped=false,guide){
  const {u,rocket,paths,steps,shape}=plan
  const launch=plan.launches?.find(({center})=>dist(origin,center)<=arenaRadius+1e-8)
  if(launch){
    if(guide)guide.interrupted=launch
    return
  }
  const bodies=paths.map(path=>candidate(path,origin,dx,dy,plan,stopped))
  const ray={u,x:origin.x,y:origin.y,dx,dy}
  let gone,miss
  for(let i=0;i<steps.length;i++){
    const frame=steps[i]
    if(frame.lo>range+1e-8)break
    for(let j=0;j<paths.length;j++){
      const body=bodies[j],path=paths[j]
      if(!body.hp)continue
      if(departed(body,frame.time)){
        // Keep the last visible point only for the missed-shot caption.
        // A departure cannot trigger splash or score a tap target.
        if(guide&&!miss&&!body.nimbus)(gone??=[]).push({...body})
        body.hp=0
        continue
      }
      if(!i)continue
      if(path.target.halberd&&!body.pushed){
        projectHalberd(body,path.target,frame.time)
        continue
      }
      if(body.nimbus){
        advanceNimbus(body,steps[i-1].time)
        continue
      }
      if(path.dash){
        // Absolute dash samples resume after a shove. A hammer slide
        // instead travels from its displaced position on every tick.
        if(body.pushed&&path.target.hammerDash){
          const dash=path.target.hammerDash
          if(dash.end>steps[i-1].time+1e-8)
            Object.assign(body,hammerPoint({...body,hammerDash:dash},steps[i-1].time,1/tickRate))
        }else if(!body.pushed||dist(path.points[i],path.points[0])>1e-8)
          Object.assign(body,path.points[i])
        continue
      }
      if(stopped||!path.dir)continue
      if(body.pushed||body.runner)walkAfterDrop(plan.game,body,path,steps[i-1].time)
      else{
        body.x=path.points[i].x
        body.y=path.points[i].y
      }
    }
    if(!rocket&&frame.drops)landDrops(plan,frame,bodies)
    const step=Math.min(frame.length,range-frame.lo)
    const hit=intercept(frame,ray,step,shape,bodies)
    if(hit){
      const {first}=hit,distance=frame.lo+hit.distance
      const center=rocket?rocketCenter(ray,dx,dy,hit.distance):{x:first.x,y:first.y}
      const radius=rocket?rocketBlast:sunBlast
      const victims=bodies.filter(b=>b.hp&&!(b.invulnerable>frame.time||b.target.untargetableUntil>frame.time)&&dist(b,center)<=radius)
      return {target:first.target,center,distance,radius,at:frame.time,victims,prior:first.prior}
    }
    if(gone&&!miss){
      const past=intercept(frame,ray,step,shape,gone)
      if(past)miss={target:past.first.target,at:frame.time}
    }
    if(rocket&&frame.drops)landDrops(plan,frame,bodies)
    ray.x+=frame.length*dx
    ray.y+=frame.length*dy
  }
  if(miss)guide.recall=miss
}

// Sample the center of each distinct contact window. Other heroes can
// cut a window in two by walking into the line before the intended hit.
function bearings(plan,primary,direct){
  const {origin,steps,paths,shift,shape}=plan
  const cuts=[],area={lo:shift,hi:fieldDiagonal,width:shape.radius}
  const boxes=steps.map(({lo,hi,width})=>({lo:lo+shift,hi:hi+shift,width}))
  // On clear ground the shove moves the victim four units along this
  // same axis. Shift the boxes back for those bearings. The final test
  // still resolves actual wall contact and immunity on every candidate.
  const pushed=plan.rocket&&boxes.map(({lo,hi,width})=>({lo:lo-cannonKnockback,hi:hi-cannonKnockback,width}))
  let primaryPoint=primary
  for(const {target,points,dir,stop,dash} of paths){
    if(target===primary&&stop)primaryPoint=stop
    const moving=dir||target.nimbus||dash
    if(!moving||target===primary)windows(cuts,area,origin,stop??target,0)
    if(target.halberd)windows(cuts,area,origin,target.halberd.to,0)
    if(!moving)continue
    const near=pushed&&dist(origin,points[0])<=recoilRange+shift
    if(near)windows(cuts,{lo:shift,hi:shift+pushBox.front,width:pushBox.radius},origin,points[0],0)
    for(const frames of near?[boxes,pushed]:[boxes]){
      for(const [a,b] of sweepWindows(origin,frames,points))
        cuts.push((a+turn)%turn,b%turn)
    }
  }
  const side=Math.atan2(direct.y,direct.x)+Math.PI/2
  // A wall can stop or deflect a close shove anywhere inside a valid
  // box. Test smaller turns there before making a sideways correction.
  if(pushed&&dist(origin,primaryPoint)<=recoilRange+shift)
    for(let i=1;i<12;i++)cuts.push((side+Math.PI+i*Math.PI/12+turn)%turn)
  cuts.push((side+turn)%turn,(side+Math.PI)%turn)
  return cuts.sort((a,b)=>a-b)
}

export function tapGlobal(g,u,target,direct,locked,{flash=false,origin=u,hidden,stopAt}={}){
  const draw=flash&&drawingGlobal(g,u)
  const landing=flash?flashLanding(u,direct):origin
  if(!landing||flash&&!draw)return direct
  const plan=globalMotion(g,u,u.hero.id===112,e=>hidden?.has(e)||g.concealed(e,u.team),draw,
    {shift:dist(origin,landing),origin,stopAt})
  if(!plan.paths.some(p=>p.dir||p.dash||p.target.nimbus||p.target.halberd)||!plan.paths.some(p=>p.target===target))return direct
  const group=g.settings.groupAim&&!locked
  function score(v,origin){
    const range=flightRange(origin,v.x,v.y,fieldDiagonal)
    const hit=globalSweep(plan,origin,v.x,v.y,range)
    if(!hit?.victims.some(b=>b.target===target))return
    const stop=globalSweep(plan,origin,v.x,v.y,range,true)
    const covers=stop?.victims.some(b=>b.target===target)
    const extra=group?hit.victims.filter(({target:e,spent})=>e!==target&&!e.teleportGuards&&
      !g.practice?.guard.has(e)&&(spent||!(e.shroud>hit.at))).length:0
    return {main:+(hit.target===target),extra,stop:Number(!!covers)}
  }
  let best=score(direct,landing),aim=direct,room=0
  if(!group&&best?.main&&best.stop)return direct
  const cuts=bearings(plan,target,direct)
  for(let i=0;i<cuts.length;i++){
    const width=(cuts[i+1]??cuts[0]+turn)-cuts[i]
    if(width<2*margin)continue
    const v=facing(cuts[i]+width/2)
    if(v.x*direct.x+v.y*direct.y<=0)continue
    const point=flash?flashTurn(u,landing,v):origin
    if(!point)continue
    const value=score(v,point)
    if(!value)continue
    const gain=best?value.main-best.main||value.extra-best.extra||value.stop-best.stop:1
    if(gain<0||!gain&&(aim===direct||width<=room))continue
    aim=v
    best=value
    room=width
  }
  return aim
}
