import {fork} from './unit.js'
import {projectSequence} from './team-aid.js'
import {heartTargets,dajiDamage,reductionPerStack,charmDuration} from './daji.js'
import {heartCount,dajiRelease,heartRadius,heartReach,charmReach} from './daji-timing.js'
import {dajiContact,heartArrival,soulSweep,soulTouchdown} from './daji-contacts.js'
import {takeoffTick,halberdLandingPoint} from './lu-bu.js'
import {drawInterrupted} from './control.js'
import {controlDuration} from './boots.js'
import {curtainReady} from './weapons.js'
import {sanctuaryReady} from './sanctuary.js'
import {strikeDash,strikeDashPoint} from './strike-motion.js'
import {impactTime,advanceTime,tickRate} from './match-clock.js'
import {shape,pendingSkillTarget} from './aim.js'
import {enemyDistance} from './targeting.js'
import {stridePositions,maxStrideSpeed} from './stride.js'
import {previewWait,previewMark,queuedSkill} from './skill-buffer.js'
import {steering,steeringPath} from './ground-steering.js'

// An interrupted draw releases movement on the next tick and spends
// neither a shield nor a Captivate stack on the following spell.
function heartWalk(g,u){
  if(!steering(g,u))return
  const freed=u.shotReady&&drawInterrupted(u,impactTime(g.time,0))&&g.dajiShots.some(p=>p.u===u&&p.drawing)
  return steeringPath(g,freed?Object.assign(fork(u),{shotReady:0}):u)
}

// The cast ring and Charm strip share the pre-walk release pose.
// Immediate casts retain the interpolated player center.
export function heartOrigin(g,held){
  const {player:u,input}=g
  const slot=held??(input.shape===shape(u.hero,1)?1:input.shape===shape(u.hero,2)?2:0)
  if(!slot)return
  const wait=previewWait(g,slot)
  if(!wait)return
  const p=heartWalk(g,u)?.(advanceTime(g.time,wait))
  if(p&&(p.x!==u.x||p.y!==u.y))return p
}

function earlierHits(g,u,v,i,position){
  const hits=[],t=g.time
  for(const p of g.dajiShots){
    if(p.u!==u||p.drawing&&(!i&&!p.i||u.life!==p.sourceLife||drawInterrupted(u,impactTime(t,0))))continue
    let at
    if(p.target){
      if(p.target!==v||p.life!==v.life)continue
      at=heartArrival(t,p.i,p.drawing?u:p,p.start,v,position)
    }else{
      if(p.struck.has(v))continue
      const origin=p.drawing?u:p.origin,face={x:p.dx,y:p.dy}
      if(position&&!v.halberd)at=soulSweep(t,p.release,origin,face,time=>position(v,time))
      else{
        const wait=dajiContact(t,p,v)
        if(wait!=null)at=impactTime(t,wait)
        if(v.halberd&&(at==null||v.untargetableUntil>t||at>=takeoffTick(v,t)))
          at=soulTouchdown(t,p.release,origin,face,v)
      }
    }
    if(at!=null)hits.push({at,u,shot:p,power:p.power,magic:true,spell:true,stun:p.i===1})
  }
  return hits
}

// A Charm already flying can stop a runner before the next draw.
// Keep the observed path when the stun would be blocked or cleansed.
function heartPositions(g,u){
  // The queue, each draw and each homing step resolve after committed dashes
  // but before ordinary walks. Only infer those walks with Lead on.
  const stride=g.settings?.leadAim&&stridePositions(g,u)
  if(!stride&&!g.heroes.some(e=>e.team!==u.team&&strikeDash(e)&&!g.concealed(e,u.team)))return
  const path=(e,at)=>strikeDash(e)?strikeDashPoint(g,e,at):
    e.halberd?halberdLandingPoint(e,at)??e:stride?stride(e,at):e
  const charm=g.dajiShots.find(p=>p.u===u&&p.i===1&&p.life===p.target.life)
  const v=charm?.target
  if(!v||!v.hp||g.concealed(v,u.team)||v.teleportGuards||g.practice?.guard.has(v))return path
  const hits=earlierHits(g,u,v,2,path)
  const event=projectSequence(g,v,hits).find(e=>e.hit.shot===charm)
  if(!event||event.blocked||event.cleansed||v.indomitable>event.hit.at)return path
  const at=event.hit.at,duration=charmDuration*controlDuration(v,at)
  return (e,t)=>path(e,e===v&&t>at?Math.max(at,t-duration):t)
}

// No eligible target now means the cast itself would fail. Once cast,
// every launch samples a new pool before movement and before impacts.
export function heartDraws(g,u,current,queued=false){
  if(!current.length&&!queued)return
  const position=heartPositions(g,u)
  const steer=heartWalk(g,u)
  const wait=u===g.player?previewWait(g,2):0
  const cast=advanceTime(g.time,wait),center=steer&&wait?steer(cast):u
  const draws=Array.from({length:heartCount},(_,order)=>{
    const start=advanceTime(cast,dajiRelease(2,order)),at=impactTime(g.time,start-g.time)
    return {start,at,origin:steer?steer(at):u,pool:[]}
  })
  const last=draws.at(-1),targets=new Set(current)
  const horizon=last.at-g.time
  const reach=heartRadius+(position?maxStrideSpeed*horizon:0)+(steer?maxStrideSpeed*horizon:0)
  let changed=false,ready=false
  for(const e of g.units){
    if(e.kind==='base'||e.kind==='tower'||e.invulnerable>last.at||
      enemyDistance(u,e,u,reach,last.at,halberdLandingPoint(e,last.at))<0||g.concealed(e,u.team))continue
    const lift=takeoffTick(e,g.time)
    const eligible=(origin,at,radius)=>{
      const land=halberdLandingPoint(e,at)
      return !(e.invulnerable>at)&&(at<lift||!!land)&&
        enemyDistance(u,e,origin,radius,at,land??position?.(e,at))>=0
    }
    if(!ready&&eligible(center,cast,heartReach))ready=true
    const initial=targets.has(e)
    for(const draw of draws){
      const {origin,at,pool}=draw
      const inside=eligible(origin,at,heartRadius)
      if(inside){pool.push(e);targets.add(e)}
      if(initial!==inside)changed=true
    }
  }
  // The buffer validates again on the firing tick. A later arrival
  // cannot restart a cast canceled for lack of targets.
  if(!ready){
    for(const draw of draws)draw.pool.length=0
    return {draws,position,targets:current,changed:true,canceled:true}
  }
  return {draws,position,targets:[...targets],changed}
}

// Let earlier contacts consume shields and stack Captivate. Only charge
// HP loss to the held spell. A wave already drawing is itself the preview.
export function dajiForecast(g,u,v,i,wave,plan){
  if(v.teleportGuards||g.practice?.guard.has(v))return {protection:'Immune'}
  const t=g.time,position=plan?.position??heartPositions(g,u)
  const wait=i&&u===g.player&&!plan?previewWait(g,i):0
  const cast=advanceTime(t,wait)
  const walk=wait&&heartWalk(g,u)
  const origin=walk?walk(cast):u
  if(i===1&&wait){
    const point=position?.(v,cast)
    if(enemyDistance(u,v,origin,charmReach,cast,point)<0)
      return {contacts:0,protection:'Leaving range',point}
    const lost=previewMark(g,v,Math.round(wait*tickRate),walk,n=>position?position(v,advanceTime(t,n/tickRate)):v)
    if(lost)return {contacts:0,protection:'Aim lock breaks',point:lost.point}
  }
  const lift=takeoffTick(v,t)
  if(wave?.dodged)return {protection:'Takeoff dodges wave'}
  const hits=earlierHits(g,u,v,i,position)
  const shot={struck:new Set(),reduction:reductionPerStack(u)}
  const power=wave?.power??dajiDamage(u,i)
  const count=i===2?heartCount:1
  let contacts=0,point
  for(let order=0;order<count;order++){
    const draw=plan?.draws[order]
    if(draw&&!draw.pool.includes(v))continue
    const start=draw?.start??advanceTime(cast,dajiRelease(i,order))
    const at=i?heartArrival(t,i,draw?.origin??origin,start,v,position):wave?.at??impactTime(t,start-t)
    if(at==null)continue
    if(i===1)point=position?.(v,at)
    contacts++
    hits.push({at,u,shot,power,magic:true,spell:true,stun:i===1})
  }
  if(!contacts&&lift!==Infinity)return {protection:i===1?'Takeoff dodges Charm':'Takeoff dodges all',contacts}
  if(!contacts)return {protection:'Out of reach',contacts}
  const result={hpLoss:0}
  if(i===2)result.contacts=contacts
  if(point&&point!==v)result.point=point
  let blocked,landed=false
  for(const event of projectSequence(g,v,hits)){
    const {hit,hp,cleansed}=event
    if(event.blocked==='Recall'){blocked='Recall';break}
    if(hit.shot!==shot){
      if(hp===0&&!landed)return {protection:'Earlier hit',contacts,point}
      continue
    }
    if(event.blocked){blocked??=event.blocked;continue}
    landed=true
    result.hpLoss+=event.hpLoss
    if(!hp){
      if(curtainReady(v,hit.at))result.protection='Destiny'
      else if(sanctuaryReady(v,hit.at))result.protection='Revive'
      else result.lethal=true
      break
    }
    if(i===1){
      if(v.indomitable>hit.at)result.control='Resist'
      else if(cleansed)result.control='Cleanse'
      else result.control='Charm '+(charmDuration*controlDuration(v,hit.at)).toFixed(2).replace(/0$/,'')+'s'
    }
  }
  if(!landed)result.protection=blocked
  else if(!result.hpLoss)result.protection='Shielded'
  return result
}

export function heartCaption(g,u,v,i,size,plan){
  if(plan){
    if(plan.canceled)return {text:'No target at cast',out:true}
    // A draw can still choose a hero who will dodge the heart in flight.
    // Keep that competitor in everyone else's odds until takeoff.
    const lifting=takeoffTick(v,g.time)!==Infinity
    const odds=plan.draws.map(({pool,origin,start})=>{
      if(!pool.includes(v)||lifting&&heartArrival(g.time,i,origin,start,v)==null)return 0
      return pool.length
    })
    const solo=odds.filter(n=>n===1).length,shared=odds.filter(n=>n>1).length
    if(!solo&&!shared)return {text:lifting?'Takeoff dodges all':'Out at launch',out:true}
    if(shared===heartCount){
      const changes=odds.filter((n,i)=>n!==odds[i-1])
      if(changes.length===1)return {text:'1 in '+odds[0]+' per heart'}
      if(changes.length===2)return {text:'1 in '+changes.join(' → 1 in ')}
    }
    if(shared)return {text:(solo?solo+' solo · ':'')+shared+' shared'+
      (solo+shared<heartCount?' · '+(heartCount-solo-shared)+' out':'')}
  }else if(i===2&&size>1)return {text:'1 in '+size+' per heart'}
  const {protection,lethal,hpLoss,control,contacts,point}=dajiForecast(g,u,v,i,null,plan)
  if(contacts===0)return {text:protection,out:true,point}
  const n=contacts??plan?.draws.filter(d=>d.pool.includes(v)).length??heartCount
  const prefix=i===2?n+(n===1?' heart':' hearts'):control||'Charm'
  const outcome=protection||(lethal?'KO':'−'+Math.round(hpLoss)+' HP')
  return {text:prefix+' · '+outcome,lethal,point}
}

// A marked Charm retains its original victim. A bare queued tap can
// still rerank, so leave that selection to the firing tick. Heartbreaker
// was valid on release even if its entire original pool has since left.
export function heartGuide(g,slot,target,queued=false){
  const u=g.player,charm=slot===1
  const current=charm?target?[target]:[]:heartTargets(g,u,2)
  const volley=charm?undefined:heartDraws(g,u,current,queued)
  const targets=volley?.targets??current,last=volley?.draws.at(-1)
  const charmHit=charm&&target?.hero&&u.ranks[1]&&enemyDistance(u,target,u,charmReach,g.time)>=0?
    heartCaption(g,u,target,1,1):undefined
  function anchor(e){
    if(!strikeDash(e))return e
    if(charm)return charmHit?.point??e
    const draw=volley?.draws.findLast(d=>d.pool.includes(e))??last
    return draw&&volley.position?.(e,draw.at)||e
  }
  return {slot,charm,target,volley,targets,last,charmHit,anchor}
}

export function queuedHearts(g,hidden){
  const {player:u,input}=g,slot=input.bufferedSkill?.i
  if(u.hero.id!==109||!u.hp||g.replay||g.botPlayer||g.winner!=null||
    !(slot===1||slot===2)||!queuedSkill(g,slot))return
  const target=slot===1?pendingSkillTarget(g,hidden):undefined
  if(slot===1&&!target)return
  return {...heartGuide(g,slot,target,true),origin:heartOrigin(g,slot)??u}
}
