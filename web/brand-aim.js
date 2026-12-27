import {shape} from './aim.js'
import {advanceBlade,brandShot} from './kaizer.js'
import {armorDuration,returnSpeed,brandBoxes,brandDistance,brandSpeed,brandRelease} from './kaizer-motion.js'
import {skillCooldown} from './skill-cooldown.js'
import {castOrigin,skillDelay} from './skill-buffer.js'
import {projectileStride,sweepFrames} from './stride.js'
import {travel} from './nav.js'
import {windows,sweepWindows,facing,turn,margin} from './aim-windows.js'
import {intercept} from './projectiles.js'
import {enemyDistance} from './targeting.js'
import {projectSequence} from './team-aid.js'
import {farmHits} from './counter-contacts.js'
import {dist,restorePreview,shieldTotal} from './kits.js'
import {curtainReady} from './weapons.js'
import {sanctuaryReady} from './sanctuary.js'
import {advanceTime,impactTime,impactCountdown,tickRate} from './match-clock.js'

const dt=1/tickRate
const ignoreCatch=()=>{}

// The return can start in the middle of a tick. Once it is in flight,
// update the catch estimate from the blade's actual position.
export function brandReturn(g){
  const {player:u,time:t}=g,b=u.blade
  if(!b||b.target!==u||!u.hp||g.replay||g.botPlayer||g.winner!=null||g.input.preview)return
  const wait=dist(b,u)/returnSpeed
  if(t+wait>b.expires+1e-8)return 'Out of reach'
  return 'Catch · '+impactCountdown(impactTime(t,wait),t)
}

// Cache each observed route once for all headings. Contact is checked
// before the corresponding walk. Cap extrapolation at nine map units.
function runner(target,track){
  const points=[{x:target.x,y:target.y}],v={x:track.dx,y:track.dy},step=track.speed*dt
  return n=>{
    const k=Math.min(n-1,Math.floor(9/step))
    while(points.length<=k){
      const point={...points.at(-1)}
      travel(point,v,step)
      points.push(point)
    }
    return points[k]
  }
}

function scene(g,u,wait,hidden){
  const t=g.time,start=advanceTime(t,wait*dt)
  const origin=castOrigin(u,0,t)??u
  const duration=skillCooldown(u,0,start)
  const caster=Object.assign(Object.create(u),{x:origin.x,y:origin.y,cd:[start+duration]})
  if(u.summoning>t&&u.summoning<=start)caster.armorUntil=u.summoning+armorDuration
  const box=brandBoxes[Number(caster.armorUntil>start)]
  const units=[],moving=[]
  for(const target of g.units){
    if(!target.hp||target.team===u.team||target.kind==='tower'||target.kind==='base'||
       target.retired||target.returning||hidden(target))continue
    const b=Object.assign(Object.create(target),{target,x:target.x,y:target.y})
    units.push(b)
    const track=g.settings.leadAim&&projectileStride(g,u,target)
    if(track)moving.push({b,point:runner(target,track)})
  }
  const visible=units.map(b=>b.target).filter(e=>!(e.untargetableUntil>t))
  const frame={units,enemies(source,r,p){
    return units.filter(b=>enemyDistance(source,b,p,r,this.time)>=0)
  }}
  return {frame,moving,visible,origin,t,start,caster,duration,wait,box}
}

// Run the same flight for the tap search and the damage guide. Only
// the latter needs to follow the return all the way to the caster.
function trace(plan,v,land,restore){
  const {caster,start,t,wait,frame,moving,duration}=plan
  const shot=caster.blade=brandShot(caster,start,v,duration,null,restore??ignoreCatch)
  for(let n=wait+1;caster.blade;n++){
    frame.time=advanceTime(t,n*dt)
    for(const {b,point} of moving)Object.assign(b,point(n))
    advanceBlade(frame,caster,dt,land)
    if(!restore&&shot.target===caster)break
  }
  return shot
}

function throwFrames({start,box,t}){
  const {front,radius:width}=box,release=advanceTime(start,brandRelease)
  const area={lo:0,hi:brandDistance+front,width}
  // The box appears on release but first sweeps on the next tick.
  const steps=sweepFrames(t,{area,release,front,speed:brandSpeed,duration:brandDistance/brandSpeed})
    .filter(f=>f.at>release+1e-9)
  return {area,steps}
}

function firstAtRest(plan,v){
  const {origin,box,caster,t,visible}=plan
  const ray={u:caster,x:origin.x,y:origin.y,dx:v.x,dy:v.y}
  return intercept({time:t},ray,brandDistance,box,visible)?.first
}

// Keep an unobstructed direct hit. Otherwise search the angular windows
// of the actual forward sweep, including blockers crossing it mid-flight.
// A bounce may replace a missed throw only for unlocked Group aim.
export function tapBrand(g,u,primary,direct,group){
  const delay=skillDelay(g,0)
  if(delay&&(!delay.queue||!delay.ticks))return
  const plan=scene(g,u,delay?.ticks??0,e=>g.concealed(e,u.team))
  if(!group&&!plan.moving.length)return
  const {frame,origin,moving}=plan
  if(!frame.units.some(b=>b.target===primary))return
  let best,first
  function consider(v,width){
    const forward=v.x*direct.x+v.y*direct.y
    if(forward<.5)return
    trace(plan,v,({time},blade,b)=>{
      if(v===direct)first??=b.target
      if(b.immune>time||b.invulnerable>time||b.shroud>time||b.recall&&b.recall<time-1e-8)return false
      if(b.target!==primary)return group
      const score=blade.seen.size?1:firstAtRest(plan,v)===primary?3:2
      if(!best||score>best.score||score===best.score&&
        (score===1?time<best.time:width>best.width||width===best.width&&forward>best.forward))
        best={v,score,time,width,forward}
      return false
    })
  }
  consider(direct,Infinity)
  if(best?.score===3)return direct
  // An unrelated runner must not enable Group aim around a stationary
  // blocker. Only lead a moving target or a crossing on this line.
  if(!group){
    const resting=firstAtRest(plan,direct)
    if(!moving.some(({b})=>b.target===primary||b.target===first||b.target===resting))return
  }
  const {area,steps}=throwFrames(plan),cuts=[]
  const reach=Math.hypot(area.hi,area.width)
  for(const b of frame.units){
    if(dist(b.target,origin)<=reach+1e-8)windows(cuts,area,origin,b.target,0)
  }
  for(const {point} of moving){
    for(const [a,b] of sweepWindows(origin,steps,steps.map(s=>point(s.n))))
      cuts.push((a+turn)%turn,b%turn)
  }
  cuts.sort((a,b)=>a-b)
  for(let i=0;i<cuts.length;i++){
    const width=(cuts[i+1]??cuts[0]+turn)-cuts[i]
    if(width>=2*margin)consider(facing(cuts[i]+width/2),width)
  }
  return best?.v
}

function missedRunner(plan,v,path){
  if(!plan.moving.length)return
  const target=firstAtRest(plan,v)
  if(!target||path.some(h=>h.target===target))return
  const route=plan.moving.find(r=>r.b.target===target)
  if(!route)return
  const along=(target.x-plan.origin.x)*v.x+(target.y-plan.origin.y)*v.y
  const frame=throwFrames(plan).steps.find(f=>f.hi>=along-1e-8)
  if(frame&&(!path.length||frame.at<=path[0].at))return {target,p:route.point(frame.n)}
}

export function brandAim(g,hidden){
  const {player:u,input:i,time:t}=g,v=i.preview
  if(u.hero.id!==193||!v||i.shape!==shape(u.hero,0)||i.cancel||i.castError||
     !u.hp||g.replay||g.botPlayer||g.winner!=null||u.teleport||u.moonUntil>t||
     !u.ranks[0]||u.mana<u.hero.cost[0]||u.cd[0]>t)return
  const delay=skillDelay(g,0)
  if(delay&&(!delay.queue||!delay.ticks))return
  const plan=scene(g,u,delay?.ticks??0,e=>hidden.has(e))
  const {caster,origin}=plan,path=[]
  let caught
  function land({time:at},blade,b){
    const target=b.target
    const hit={target,p:{x:b.x,y:b.y},step:path.length+1,at}
    path.push(hit)
    if(target.immune>at||target.invulnerable>at){hit.blocked='Immune';return false}
    const damage={u,at,power:blade.damage,spell:true,slot:0,attackPoint:caster}
    const [event]=target.hero?projectSequence(g,target,[damage]):farmHits(g,target,[damage])
    if(event?.blocked){hit.blocked=event.blocked;return false}
    if(target.teleportGuards||g.practice?.guard.has(target)){hit.protection='Immune';return true}
    if(event){
      hit.remaining=event.hp
      hit.absorbed=Math.min(shieldTotal(target,t),Math.max(0,event.damage-event.hpLoss))
      hit.hpLoss=event.hpLoss
      if(!event.hp){
        if(curtainReady(target,at)){hit.protection='Destiny';hit.remaining=1}
        else hit.protection=sanctuaryReady(target,at)?'Revive':'KO'
      }
    }
    return true
  }
  const shot=trace(plan,v,land,scene=>{caught=scene.time})
  const miss=missedRunner(plan,v,path)
  const count=shot.seen.size
  const blocked=path.at(-1)?.blocked
  let hint=blocked?blocked+' · No catch':'No visible hit'
  let healing=0
  if(caught){
    healing=restorePreview(u,shot.heal,caught)
    hint=count+(count===1?' hit':' hits')+' · Catch in '+impactCountdown(caught,t)
    if(healing)hint+=' · +'+healing+' HP'
  }
  const refund=caught&&!g.practice?.unlimited?.has(u)?shot.refund:0
  const description=hint+(refund?' · '+refund.toFixed(1)+'s cooldown refund':'')
  return {path,miss,origin,box:shot.box,caught,healing,refund,hint,description}
}
