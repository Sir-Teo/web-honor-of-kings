import {fork} from './unit.js'
import {strikeDash,strikeDashPoint} from './strike-motion.js'
import {drawInterrupted} from './control.js'
import {advanceNote,earwormDamage,notePath,noteRate,noteStun,noteBodyHealth} from './cai-yan.js'
import {noteRelease,noteBox,noteDistance,noteSpeed} from './song-timing.js'
import {controlDuration} from './boots.js'
import {projectSequence} from './team-aid.js'
import {enemyDistance} from './targeting.js'
import {dist} from './kits.js'
import {curtainReady,darkCurtain} from './weapons.js'
import {sanctuaryReady} from './sanctuary.js'
import {arenaRadius,halberdInterrupt,halberdLandingPoint,halberdPoint,projectHalberd} from './lu-bu.js'
import {advanceTime,impactTime,tickRate} from './match-clock.js'
import {projectileStride,sweepFrames,strideSamples} from './stride.js'
import {walkTime} from './movement.js'
import {travel} from './nav.js'
import {turn,margin,windows,sweepWindows,facing} from './aim-windows.js'
import {blastOrigin} from './area-aim.js'
import {previewWait,queuedThrow} from './skill-buffer.js'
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
function runners(g,u,hidden,queued,lead=true){
  const routes=[]
  for(const e of g.units){
    if(!e.hp||e.team===u.team||e.kind==='tower'||e.kind==='base'||hidden(e))continue
    const track=lead&&!e.halberd&&!strikeDash(e)&&projectileStride(g,u,e)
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

// Run the live throw on private bodies. A launch on the release tick
// cancels the draw. Once released, only the chosen life can break a lock.
function simulateNote(g,n,units,release,land,{position,limit=Infinity,guide}={}){
  const start=g.time
  const jumps=units.filter(b=>b.e.halberd)
  const dashes=units.filter(b=>strikeDash(b.e))
  if(release>start)for(const {e} of jumps){
    const launch=halberdInterrupt(g,n.u,e,release)
    if(launch&&dist(n,launch.center)<=arenaRadius+1e-8){
      if(guide)guide.interrupted=e
      return
    }
  }
  const frame={enemies(source,r,p){
    const targets=[]
    for(const b of units){
      position?.(b,this.tick)
      if(enemyDistance(source,b,p,r,this.time)>=0)targets.push(b)
    }
    return targets
  }}
  for(let tick=Math.max(1,Math.ceil((release-start)*tickRate-1e-8));;tick++){
    frame.tick=tick
    frame.time=advanceTime(start,tick*dt)
    if(frame.time-start>limit+dt)break
    for(const b of jumps)projectHalberd(b,b.e,frame.time)
    for(const b of dashes)if(!b.stopped){
      const p=strikeDashPoint(g,b.e,frame.time)
      b.x=p.x;b.y=p.y
    }
    if(n.target){
      position?.(n.target,tick)
      if(guide&&n.target.e.halberd&&!halberdPoint(n.target.e,frame.time))
        guide.lostBounce=n.target.e
    }
    const elapsed=Math.max(0,Math.min(dt,frame.time-release))
    if(!advanceNote(frame,n,elapsed,land))break
  }
}

function trace(g,u,routes,origin,v,shot,release,{limit,firstOnly,guide}){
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
  function position(b,tick){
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
  function land({time:at,tick},note,b,elapsed,count){
    const {e,x,y}=b,rate=noteRate(count),power=note.damage*rate
    const hit={target:e,p:{x,y},step:note.contacts+1,at:at-elapsed-start,blocked:false}
    if(halberdLandingPoint(e,at)||strikeDash(e))hit.position=hit.p
    path.push(hit)
    if(e.hero){
      b.hits??=[]
      b.hits.push({u,at,power,magic:true,spell:true,stun:true})
      const defender=b.saved??e
      const event=projectSequence(g,defender,b.hits,defender,u.team).at(-1)
      if(event.blocked){
        hit.blocked=event.blocked
        return false
      }
      if(e.teleportGuards||g.practice?.guard.has(e)){
        hit.protection='Immune'
      }else{
        hit.hpLoss=event.hpLoss
        b.hp=event.hp
        if(!b.hp){
          if(curtainReady(defender,at)){
            // Destiny keeps the same life, potentially allowing a late
            // second visit after its short invulnerability expires.
            b.saved=Object.assign(fork(e),{hp:1,shield:0,veil:0})
            darkCurtain(b.saved,at)
            b.hp=1
            b.invulnerable=b.saved.invulnerable
            b.hits=[]
            hit.hpLoss=Math.max(0,hit.hpLoss-1)
            hit.protection='Destiny'
          }else if(sanctuaryReady(e,at))hit.protection='Revive'
          else hit.ko=true
        }
        if(event.cleansed||event.controlImmune)return !firstOnly
        if(hit.position&&event.hp>0)hit.stun=noteStun(count)*controlDuration(e,at)
      }
    }else{
      if(e.shroud>at||e.invulnerable>at){
        hit.blocked=e.invulnerable>at?'Immune':'Shroud'
        return false
      }
      b.hp=noteBodyHealth(g,u,e,b.hp,power,at,hit)
    }
    if(strikeDash(e)&&!(e.indomitable>at))b.stopped=true
    if(b.point&&!(e.indomitable>at)){
      b.stun=Math.max(b.stun||0,at+noteStun(count)*controlDuration(e,at))
      b.walked=tick-1
    }
    return !firstOnly
  }
  simulateNote(g,n,units,release,land,{position,limit,guide})
  return path
}

export function noteForecast(g,u,v,hidden=e=>g.concealed(e,u.team),shot,origin=u,{guide,lead=true}={}){
  if(shot&&!shot.drawing)origin=shot
  return trace(g,u,runners(g,u,hidden,false,lead),origin,v,shot,launchTime(g,u,shot),{guide})
}

function scripted(g,u,hidden){
  return g.heroes.some(e=>(e.halberd||strikeDash(e))&&e.hp&&e.team!==u.team&&!hidden(e))
}

const throwPoint=(g,u)=>u===g.player?blastOrigin(g,1):u

export function earwormTarget(g,u,v){
  const origin=throwPoint(g,u)
  const hidden=e=>g.concealed(e,u.team)
  if(scripted(g,u,hidden))return earwormChain(g,u,v,hidden,origin)[0]?.target
  return unitContact(g,notePath(u,{x:origin.x,y:origin.y},v),noteDistance,hidden)?.first
}

// Fixed aim ignores ordinary walks but shares the same committed movement,
// shields, health and visit limits as the leading guide. Keep compact labels.
export function earwormChain(g,u,v,hidden=e=>g.concealed(e,u.team),origin=throwPoint(g,u)){
  if(!scripted(g,u,hidden)&&!unitContact(g,notePath(u,{x:origin.x,y:origin.y},v),noteDistance,hidden))return []
  return noteForecast(g,u,v,hidden,null,origin,{lead:false}).map(h=>{
    const hit={target:h.target,at:h.at,blocked:!!h.blocked}
    if(h.ko)hit.ko=true
    if(h.protection)hit.protection=h.protection
    if(h.position)hit.position=h.position
    return hit
  })
}

// Keep a clear direct shot. When screened, try the two sides of the
// priority hero's hitbox and nearby visible units as starting points.
// Every candidate must pass the same first-contact sweep as a manual cast.
export function earwormAim(g,u,primary,original,origin=throwPoint(g,u)){
  if(!primary?.hero||g.concealed(primary,u.team))return
  const sight=new Map()
  const hidden=e=>{
    if(!sight.has(e))sight.set(e,g.concealed(e,u.team))
    return sight.get(e)
  }
  const trace=v=>earwormChain(g,u,v,hidden,origin)
  const path=trace(original)
  if(path[0]?.target===primary)return path[0].blocked?undefined:original
  function score(chain){
    const hit=chain.find(c=>c.target===primary&&!c.blocked)
    if(!hit)return
    const heroes=new Set(chain.filter(c=>c.target.hero&&!c.blocked).map(c=>c.target))
    return {at:hit.at,heroes:heroes.size}
  }
  let best=score(path),choice
  function consider(aim){
    const rank=score(trace(aim))
    if(!rank||rank.at>2||best&&(rank.at>best.at+1e-8||
      rank.heroes<best.heroes||rank.heroes===best.heroes&&rank.at>=best.at-.05))return
    best=rank
    choice=aim
  }
  const d=dist(origin,primary)
  if(d>noteBox.radius&&d<=noteDistance+noteBox.front){
    const sin=(noteBox.radius-.2)/d,cos=Math.sqrt(1-sin*sin)
    for(const side of [-sin,sin])consider({x:original.x*cos-original.y*side,
      y:original.y*cos+original.x*side,distance:d})
  }
  for(const e of g.enemies(u,noteDistance+noteBox.front,origin)){
    if(e===primary||e.kind==='tower'||e.kind==='base'||e.invulnerable>g.time||hidden(e))continue
    const length=dist(origin,e)
    if(!length)continue
    const x=(e.x-origin.x)/length,y=(e.y-origin.y)/length
    if(x*original.x+y*original.y>=.5)consider({x,y,distance:length})
  }
  // An unchanged direction can itself reach a distant hero by bouncing.
  // Beyond the direct range, wait if the first plausible hit is too late.
  return choice??(best?.at<=2?original:undefined)
}

// Keep a direct shot whenever possible. Only Group aim may deliberately
// send the note to a different unit to reach the selected hero.
export function tapNote(g,u,primary,direct,group,queued,origin=throwPoint(g,u)){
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
    const path=trace(g,u,routes,origin,v,null,release,{limit,firstOnly:!group})
    const hit=path.find(h=>h.target===primary&&!h.blocked)
    if(!hit||hit.at>limit+1e-8)return
    const straight=hit===path[0]
    const stopped=straight&&unitContact(g,notePath(u,{x:origin.x,y:origin.y},v),noteDistance,hidden)?.first===primary
    const score=stopped?3:straight?2:1
    if(best&&(score<best.score||score===best.score&&
      (straight?width<=best.width:hit.at>=best.at-.05)))return
    best={v,score,width,at:hit.at}
  }
  consider(direct,Infinity)
  if(best?.score===3)return direct
  for(const {e,point,speed=0} of routes){
    if(e.halberd||strikeDash(e)){
      for(const [a,b] of sweepWindows(origin,steps,steps.map(s=>strikeDashPoint(g,e,s.at))))
        cuts.push((a+turn)%turn,b%turn)
      continue
    }
    if(Math.hypot(e.x-origin.x,e.y-origin.y)>Math.hypot(area.hi,area.width)+speed*(steps.at(-1).n+(queued?1:0))*dt)continue
    if(!point||e===primary)windows(cuts,area,origin,e,0)
    if(point)for(const [a,b] of sweepWindows(origin,steps,steps.map(s=>point(s.n-1))))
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
  if(u.hero.id!==184||!u.hp||g.botPlayer||g.replay||
    g.winner!=null||input.cancel||input.castError)return
  const lead=g.settings.leadAim
  const queued=queuedThrow(g,1)
  const held=queued||input.preview&&input.shape===shape(u.hero,1)
  if(input.preview&&!held&&!flash)return
  const shot=held?null:g.notes.findLast(n=>n.u===u&&n.sourceLife===u.life)
  if(!held&&!shot||shot?.drawing&&drawInterrupted(u,impactTime(g.time,0)))return
  const origin=shot?.drawing?flash||u:shot||throwPoint(g,u)
  if(!lead&&!queued&&(!held||origin===u)&&!scripted(g,u,hidden))return
  const guide={}
  const aim=queued||input.preview
  const path=noteForecast(g,u,aim,hidden,shot,origin,{guide,lead})
  if(guide.interrupted){
    const hint=guide.interrupted.hero.name+' interrupts Earworm'
    return {path,trails:[],hint,description:hint}
  }
  const trails=[],seen=new Set()
  for(const {target,p} of path){
    if(seen.has(target))continue
    seen.add(target)
    trails.push({target,p,inside:true})
  }
  if(!shot?.target){
    const ray=shot?{...shot,x:origin.x,y:origin.y}:notePath(u,{x:origin.x,y:origin.y},aim)
    const e=unitContact(g,ray,ray.left,hidden)?.first
    if(e&&!seen.has(e)){
      const track=lead&&!e.halberd&&!strikeDash(e)&&projectileStride(g,u,e)
      if(track||e.halberd||strikeDash(e)){
        const steps=frames(g.time,shot,launchTime(g,u,shot))
        const along=(e.x-origin.x)*ray.dx+(e.y-origin.y)*ray.dy
        const frame=steps.find(f=>f.hi>=along-1e-8)
        if(frame&&(!path.length||frame.at-g.time<=path[0].at+dt)){
          if(e.halberd&&!halberdPoint(e,frame.at))guide.dodge=e
          else if(strikeDash(e)){
            const p=strikeDashPoint(g,e,frame.at)
            if(dist(p,e)>1e-8){
              guide.miss=e
              trails.push({target:e,p,inside:false})
            }
          }else if(track)trails.push({target:e,p:strideSamples(e,track,[frame])[0],inside:false})
        }
      }
    }
  }
  const result={path,trails}
  if(queued)result.queued=queued
  if(held&&origin!==u)result.origin=origin
  const dodge=guide.lostBounce??guide.dodge
  if(dodge){
    result.dodge=dodge
    result.hint=dodge.hero.name+(guide.lostBounce?' dodges bounce':' dodges Earworm')
    result.description=result.hint
  }
  if(guide.miss&&!result.hint){
    result.hint=guide.miss.hero.name+' dashes clear'
    result.description=result.hint
  }
  const first=path.find(h=>h.position)
  if(first){
    const loss=path.reduce((sum,h)=>sum+(h.target===first.target&&h.position?h.hpLoss||0:0),0)
    const kind=first.target.halberd?'Landing':first.target.tempestDash?'Blade Tempest':'Dash path'
    const name=first.target.hero.name+' · '+kind
    const damage=loss?' · −'+Math.round(loss)+' HP':''
    const stun=first.stun&&'Stun · '+Number(first.stun.toFixed(2))+'s'
    const outcome=first.blocked||first.protection||(first.ko?'KO':stun)
    result.hint??=outcome||name
    result.description=[result.description,name+damage,outcome].filter(Boolean).join(' · ')
  }
  return result
}
