import {previewWait} from './skill-buffer.js'
import {advanceTime,tickRate} from './match-clock.js'
import {sunRelease,sunSpeed} from './hou-yi.js'
import {intercept,rocketStep,rocketBox,sunBox,rocketBlast,sunBlast,rocketWindup,rocketCenter,
  cannonPush,cannonKnockback,pushBox,recoilRange} from './projectiles.js'
import {fieldDiagonal,flightRange,travel} from './nav.js'
import {projectileStride} from './stride.js'
import {shroudGuardEnd} from './wukong.js'
import {dist} from './kits.js'
import {dropsBefore,projectDrop,slowedRunner} from './ordnance-path.js'
import {curtainReady,darkCurtain} from './weapons.js'
import {windows,sweepWindows,turn,margin,facing} from './aim-windows.js'
import {flashLanding,flashTurn} from './common.js'
import {drawing} from './flash-windup.js'

export const globalSkill=(u,i)=>u.hero.id===112&&i===1||u.hero.id===169&&i===2
export const drawingGlobal=(g,u)=>(u.hero.id===112?g.rockets:g.sunArrows).find(s=>drawing(s,u))

// Flight precedes walking. On the launch tick the box already covers the
// muzzle, but it has zero travel. Keep the original deadline through Flash.
export function globalMotion(g,u,rocket,hidden,draw,shift=0){
  const wait=!draw&&u===g.player?previewWait(g,rocket?1:2):0
  const release=draw?.release??advanceTime(g.time,wait+(rocket?rocketWindup:sunRelease))
  const shape=rocket?rocketBox:sunBox
  const drops=rocket&&u===g.player&&g.bombs?.length?dropsBefore(g):[]
  const paths=[]
  for(const target of g.heroes){
    if(!target.hp||target.team===u.team||hidden(target))continue
    const track=projectileStride(g,u,target)
    const dir=track&&{x:track.dx,y:track.dy}
    paths.push({target,dir,speed:track?.speed,points:[],p:{x:target.x,y:target.y}})
  }
  const first=Math.max(1,Math.ceil((release-g.time)*tickRate-1e-8))
  const steps=[],body={travel:0}
  const stopped=Math.max(0,...paths.map(p=>dist(u,p.target)))
  for(let n=1;body.travel<=fieldDiagonal;n++){
    const time=advanceTime(g.time,n/tickRate)
    const dt=time-release<1e-8?0:Math.min(1/tickRate,time-release)
    const length=rocket?rocketStep(body,dt):dt*sunSpeed
    let far=stopped
    for(const path of paths){
      const {p,dir,speed}=path
      if(dir&&n>1)travel(p,dir,speed/tickRate)
      if(n<first)continue
      path.points.push({x:p.x,y:p.y})
      far=Math.max(far,dist(u,p))
    }
    if(n<first)continue
    // Neither shot can be overtaken by a visible walk. Leave room for
    // the launcher's displacement and the recoil of a nearby runner.
    if(body.travel>far+shift+(rocket?cannonKnockback:0)+1e-8)break
    steps.push({time,lo:body.travel,hi:body.travel+length+shape.front,width:shape.radius,length})
    body.travel+=length
  }
  const plan={u,rocket,shape,steps,paths,shift}
  if(drops.length){
    plan.game=g
    // Cannon collision precedes ordnance on ties. Only process a
    // release-tick drop once the rocket has cleared its first sample.
    for(const drop of drops){
      const index=Math.round((drop.time-g.time)*tickRate)-first
      if(index<0)(plan.before??=[]).push(drop)
      else if(steps[index])(steps[index].drops??=[]).push(drop)
    }
  }
  return plan
}

// The shove can send a hero out of a marked shell or into another.
// Only a shell that actually connects can change the interception.
function applyDrop(g,body,drop){
  if(!body.hp||body.invulnerable>drop.time)return
  const e=body.target
  const event=projectDrop(g,e,body,drop,body.prior??=[])
  if(!event)return
  if(event.blocked==='Shroud'){
    body.spent=true
    body.invulnerable=shroudGuardEnd(drop.time)
  }
  if(event.blocked)return
  if(!event.hp){
    if(!curtainReady(e,drop.time)){body.hp=0;return}
    const copy=Object.create(e)
    darkCurtain(copy,drop.time)
    body.invulnerable=copy.invulnerable
    body.hp=1
    return
  }
  body.runner=slowedRunner(e,drop,event,body.runner)
}

function walkAfterDrop(g,body,path,time){
  let speed=path.speed
  if(body.runner){
    // A bank slide may already have reduced the measured approach.
    // Preserve that fraction as the bomb changes the walking speed.
    const base=g.walkSpeed(body.target,path.dir,g.time)
    if(base>0)speed*=g.walkSpeed(body.runner,path.dir,time)/base
  }
  travel(body,path.dir,speed/tickRate)
}

// A push depends on the proposed heading and the victim's position at
// release. Continue from the displaced point, including slides along walls.
function candidate(path,origin,dx,dy,plan,stopped){
  const {target:e}=path
  const start=stopped?e:path.points[0]
  const body={x:start.x,y:start.y,hp:e.hp,team:e.team,invulnerable:e.invulnerable,target:e}
  const launch=plan.steps[0]
  if(plan.before){
    const g=plan.game
    body.x=e.x;body.y=e.y
    let index=0
    for(let n=1;;n++){
      const time=advanceTime(g.time,n/tickRate)
      if(time>=launch.time)break
      while(plan.before[index]?.time===time)applyDrop(g,body,plan.before[index++])
      if(!body.hp)return body
      if(!stopped&&path.dir)walkAfterDrop(g,body,path,time)
    }
  }
  if(!plan.rocket||e.untargetableUntil>launch.time||dist(body,origin)>recoilRange||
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

export function globalSweep(plan,origin,dx,dy,range,stopped=false){
  const {u,rocket,paths,steps,shape}=plan
  const bodies=paths.map(path=>candidate(path,origin,dx,dy,plan,stopped))
  const ray={u,x:origin.x,y:origin.y,dx,dy}
  for(let i=0;i<steps.length;i++){
    const frame=steps[i]
    if(frame.lo>range+1e-8)break
    if(i&&!stopped)for(let j=0;j<paths.length;j++){
      const body=bodies[j],path=paths[j]
      if(!path.dir||!body.hp)continue
      if(body.pushed||body.runner)walkAfterDrop(plan.game,body,path,steps[i-1].time)
      else{
        body.x=path.points[i].x
        body.y=path.points[i].y
      }
    }
    const hit=intercept(frame,ray,Math.min(frame.length,range-frame.lo),shape,bodies)
    if(hit){
      const {first}=hit,distance=frame.lo+hit.distance
      const center=rocket?rocketCenter(ray,dx,dy,hit.distance):{x:first.x,y:first.y}
      const radius=rocket?rocketBlast:sunBlast
      const victims=bodies.filter(b=>b.hp&&!(b.invulnerable>frame.time||b.target.untargetableUntil>frame.time)&&dist(b,center)<=radius)
      return {target:first.target,center,distance,radius,at:frame.time,victims,prior:first.prior}
    }
    if(frame.drops)for(const drop of frame.drops)
      for(const body of bodies)applyDrop(plan.game,body,drop)
    ray.x+=frame.length*dx
    ray.y+=frame.length*dy
  }
}

// Sample the center of each distinct contact window. Other heroes can
// cut a window in two by walking into the line before the intended hit.
function bearings(plan,primary,direct){
  const {u,steps,paths,shift,shape}=plan
  const cuts=[],area={lo:shift,hi:fieldDiagonal,width:shape.radius}
  const boxes=steps.map(({lo,hi,width})=>({lo:lo+shift,hi:hi+shift,width}))
  // On clear ground the shove moves the victim four units along this
  // same axis. Shift the boxes back for those bearings. The final test
  // still resolves actual wall contact and immunity on every candidate.
  const pushed=plan.rocket&&boxes.map(({lo,hi,width})=>({lo:lo-cannonKnockback,hi:hi-cannonKnockback,width}))
  for(const {target,points,dir} of paths){
    if(!dir||target===primary)windows(cuts,area,u,target,0)
    if(!dir)continue
    const near=pushed&&dist(u,points[0])<=recoilRange+shift
    if(near)windows(cuts,{lo:shift,hi:shift+pushBox.front,width:pushBox.radius},u,points[0],0)
    for(const frames of near?[boxes,pushed]:[boxes]){
      for(const [a,b] of sweepWindows(u,frames,points))
        cuts.push((a+turn)%turn,b%turn)
    }
  }
  const side=Math.atan2(direct.y,direct.x)+Math.PI/2
  // A wall can stop or deflect a close shove anywhere inside a valid
  // box. Test smaller turns there before making a sideways correction.
  if(pushed&&dist(u,primary)<=recoilRange+shift)
    for(let i=1;i<12;i++)cuts.push((side+Math.PI+i*Math.PI/12+turn)%turn)
  cuts.push((side+turn)%turn,(side+Math.PI)%turn)
  return cuts.sort((a,b)=>a-b)
}

export function tapGlobal(g,u,target,direct,locked,flash=false){
  const draw=flash&&drawingGlobal(g,u)
  const landing=flash?flashLanding(u,direct):u
  if(!landing||flash&&!draw)return direct
  const plan=globalMotion(g,u,u.hero.id===112,e=>g.concealed(e,u.team),draw,dist(u,landing))
  if(!plan.paths.some(p=>p.dir)||!plan.paths.some(p=>p.target===target))return direct
  const group=g.settings.groupAim&&!locked
  function score(v,origin){
    const range=flightRange(origin,v.x,v.y,fieldDiagonal)
    const hit=globalSweep(plan,origin,v.x,v.y,range)
    if(!hit?.victims.some(b=>b.target===target))return
    const stop=globalSweep(plan,origin,v.x,v.y,range,true)
    const covers=stop?.victims.some(b=>b.target===target)
    const extra=group?hit.victims.filter(({target:e,spent})=>e!==target&&!e.teleportGuards&&
      !g.practice?.guard.has(e)&&!(!spent&&e.shroud>hit.at||e.recall>g.time&&e.recall<hit.at)).length:0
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
    const point=flash?flashTurn(u,landing,v):u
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
