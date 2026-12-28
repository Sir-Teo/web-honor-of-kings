import {drawInterrupted} from './control.js'
import {advanceNote,earwormDamage,notePath,noteRate,noteStun,noteBodyHealth} from './cai-yan.js'
import {noteRelease,noteBox,noteDistance,noteSpeed} from './song-timing.js'
import {controlDuration} from './boots.js'
import {projectSequence} from './team-aid.js'
import {enemyDistance} from './targeting.js'
import {advanceTime,impactTime,tickRate} from './match-clock.js'
import {projectileStride,sweepFrames,strideSamples} from './stride.js'
import {walkTime} from './movement.js'
import {travel} from './nav.js'
import {turn,margin,windows,sweepWindows,facing} from './aim-windows.js'
import {previewWait} from './skill-buffer.js'
import {shape} from './aim.js'
import {unitContact} from './projectiles.js'

const dt=1/tickRate,area={lo:0,hi:noteDistance+noteBox.front,width:noteBox.radius}
function launchTime(g,u,shot){
  if(shot)return shot.drawing?shot.release:g.time
  return advanceTime(g.time,noteRelease+(u===g.player?previewWait(g,1):0))
}
function frames(t,shot,release){
  const left=shot?.left??noteDistance
  return sweepFrames(t,{area:{...area,hi:left+noteBox.front},release,
    front:noteBox.front,speed:noteSpeed,duration:left/noteSpeed})
}

// Cache by steps actually walked. Two candidate chains may stun the same
// runner at different times, but both use the same observed route.
function runners(g,u,hidden,queued){
  const routes=[]
  for(const e of g.units){
    if(!e.hp||e.team===u.team||e.kind==='tower'||e.kind==='base'||hidden(e))continue
    const track=projectileStride(g,u,e)
    if(!track){routes.push({e});continue}
    const dir={x:track.dx,y:track.dy},points=[{x:e.x,y:e.y}]
    routes.push({e,dir,speed:track.speed,point(steps){
      // A smart tap resolves before the release tick's walk.
      if(queued)steps++
      while(points.length<=steps){
        const p={...points.at(-1)}
        travel(p,dir,track.speed*dt)
        points.push(p)
      }
      return points[steps]
    }})
  }
  return routes
}

function trace(g,u,routes,origin,v,shot,release,limit=Infinity,firstOnly=false){
  const path=[],start=g.time
  const n=shot?{...shot,x:origin.x,y:origin.y,trail:null}:
    {...notePath(u,{x:origin.x,y:origin.y},v),contacts:0,damage:earwormDamage(Math.max(0,u.ranks[1]-1),u.magic||0)}
  n.visits=new Map()
  const units=routes.map(({e,point,dir,speed})=>{
    const body={e,point,dir,speed,x:e.x,y:e.y,life:e.life,hp:e.hp,team:e.team,buff:e.buff,returning:e.returning,
      invulnerable:e.invulnerable,untargetableUntil:e.untargetableUntil}
    const count=shot?.visits.get(e)
    if(count)n.visits.set(body,count)
    return body
  })
  if(shot?.target){
    n.target=units.find(b=>b.e===shot.target)
    if(!n.target)return path
  }

  // Contacts precede movement. After the first stun this runner leaves
  // the shared route. A hero can resume partway through a walking step.
  let tick
  function position(b){
    if(!b.point)return
    if(!b.stun){
      const p=b.point(tick-1)
      b.x=p.x;b.y=p.y
      return
    }
    while(b.walked<tick-1){
      const at=advanceTime(start,++b.walked*dt)
      if(at<b.stun)continue
      travel(b,b.dir,b.speed*(b.e.hero?walkTime(b,at,dt):dt))
    }
  }
  const frame={enemies(source,r,p){
    const targets=[]
    for(const b of units){
      position(b)
      if(enemyDistance(source,b,p,r,this.time)>=0)targets.push(b)
    }
    return targets
  }}
  function land({time:at},note,b,elapsed,count){
    const {e,x,y}=b,rate=noteRate(count),power=note.damage*rate
    const hit={target:e,p:{x,y},step:note.contacts+1,at:at-elapsed-start,blocked:false}
    path.push(hit)
    if(e.hero){
      b.hits??=[]
      b.hits.push({u,at,power,magic:true,spell:true,stun:true})
      const event=projectSequence(g,e,b.hits).at(-1)
      if(event.blocked){
        hit.blocked=event.blocked
        return false
      }
      if(e.teleportGuards||g.practice?.guard.has(e)){
        hit.protection='Immune'
      }else{
        hit.hpLoss=event.hpLoss
        b.hp=event.hp
        if(event.cleansed)return !firstOnly
      }
    }else{
      if(e.shroud>at||e.invulnerable>at){
        hit.blocked=e.invulnerable>at?'Immune':'Shroud'
        return false
      }
      b.hp=noteBodyHealth(g,u,e,b.hp,power,at,hit)
    }
    if(b.point&&!(e.indomitable>at)){
      b.stun=Math.max(b.stun||0,at+noteStun*rate*controlDuration(e,at))
      b.walked=tick-1
    }
    return !firstOnly
  }
  for(tick=Math.max(1,Math.ceil((release-start)*tickRate-1e-8));;tick++){
    frame.time=advanceTime(start,tick*dt)
    if(frame.time-start>limit+dt)break
    if(n.target)position(n.target)
    const elapsed=Math.max(0,Math.min(dt,frame.time-release))
    if(!advanceNote(frame,n,elapsed,land))break
  }
  return path
}

export function noteForecast(g,u,v,hidden=e=>g.concealed(e,u.team),shot,origin=u){
  if(shot&&!shot.drawing)origin=shot
  return trace(g,u,runners(g,u,hidden),origin,v,shot,launchTime(g,u,shot))
}

// Keep a direct shot whenever possible. Only Group aim may deliberately
// send the note to a different unit to reach the selected hero.
export function tapNote(g,u,primary,direct,group,queued){
  const hidden=e=>g.concealed(e,u.team)
  const routes=runners(g,u,hidden,queued)
  if(!routes.some(r=>r.e===primary))return
  const release=launchTime(g,u)
  // Keep the two-second bounce search relative to cast, even after a wait.
  const limit=2+release-g.time-noteRelease
  const steps=frames(g.time,null,release)
  const cuts=[]
  let best
  function consider(v,width){
    const path=trace(g,u,routes,u,v,null,release,limit,!group)
    const hit=path.find(h=>h.target===primary&&!h.blocked)
    if(!hit||hit.at>limit+1e-8)return
    const straight=hit===path[0]
    const stopped=straight&&unitContact(g,notePath(u,{x:u.x,y:u.y},v),noteDistance,hidden)?.first===primary
    const score=stopped?3:straight?2:1
    if(best&&(score<best.score||score===best.score&&
      (straight?width<=best.width:hit.at>=best.at-.05)))return
    best={v,score,width,at:hit.at}
  }
  consider(direct,Infinity)
  if(best?.score===3)return direct
  for(const {e,point,speed=0} of routes){
    if(Math.hypot(e.x-u.x,e.y-u.y)>Math.hypot(area.hi,area.width)+speed*(steps.at(-1).n+(queued?1:0))*dt)continue
    if(!point||e===primary)windows(cuts,area,u,e,0)
    if(point)for(const [a,b] of sweepWindows(u,steps,steps.map(s=>point(s.n-1))))
      cuts.push((a+turn)%turn,b%turn)
  }
  cuts.sort((a,b)=>a-b)
  for(let i=0;i<cuts.length;i++){
    const width=(cuts[i+1]??cuts[0]+turn)-cuts[i]
    if(width<2*margin)continue
    const v=facing(cuts[i]+width/2)
    if(v.x*direct.x+v.y*direct.y>=.5)consider(v,width)
  }
  return best?.v
}

// Once homing, a lost target ends the visible prediction. Never switch
// to another unit just because the true destination entered fog.
export function notePreview(g,flash,hidden){
  const {player:u,input}=g
  if(u.hero.id!==184||!g.settings.leadAim||!u.hp||g.botPlayer||g.replay||
    g.winner!=null||input.cancel||input.castError)return
  const held=input.preview&&input.shape===shape(u.hero,1)
  if(input.preview&&!held&&!flash)return
  const shot=held?null:g.notes.findLast(n=>n.u===u&&n.sourceLife===u.life)
  if(!held&&!shot||shot?.drawing&&drawInterrupted(u,impactTime(g.time,0)))return
  const origin=shot?.drawing?flash||u:shot||u
  const path=noteForecast(g,u,input.preview,hidden,shot,origin)
  const trails=[],seen=new Set()
  for(const {target,p} of path){
    if(seen.has(target))continue
    seen.add(target)
    trails.push({target,p,inside:true})
  }
  if(!shot?.target){
    const ray=shot?{...shot,x:origin.x,y:origin.y}:notePath(u,{x:u.x,y:u.y},input.preview)
    const e=unitContact(g,ray,ray.left,hidden)?.first
    if(e&&!seen.has(e)){
      const track=projectileStride(g,u,e)
      if(track){
        const steps=frames(g.time,shot,launchTime(g,u,shot))
        const along=(e.x-origin.x)*ray.dx+(e.y-origin.y)*ray.dy
        const frame=steps.find(f=>f.hi>=along-1e-8)
        if(frame&&(!path.length||frame.at-g.time<=path[0].at+dt))
          trails.push({target:e,p:strideSamples(e,track,[frame])[0],inside:false})
      }
    }
  }
  return {path,trails}
}
