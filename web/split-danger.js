import {advanceTime,tickRate} from './match-clock.js'
import {targetable} from './targeting.js'
import {inSight} from './vision.js'
import {splitHero,splitTargets} from './gao.js'
import {splitRadius} from './gao-motion.js'
import {projectIncoming} from './team-aid.js'
import {slingMark,slingExpiry} from './contact-control.js'
import {curtainReady} from './weapons.js'
import {shadowLaunch,shadowArrival} from './double-motion.js'

// Match.tick may resume from a partial step. Advance the same way it
// does so an expiring guard is compared on the exact same frame.
const tick=t=>advanceTime(t,1/tickRate)

// The shadow chooses the lowest surviving HP. Its opening cut
// and its rescans run before selection, even on the same tick.
function shadowChoice(g,u,field,list,chooseAt){
  const opener=g.queue.find(job=>job.fn.field===field)
  if(!opener)return splitHero(list)
  let start=tick(g.time)
  while(start+1e-8<opener.at)start=tick(start)
  if(start>chooseAt)return splitHero(list)
  return splitHero(list,v=>{
    if(v.teleportGuards||g.practice?.guard.has(v))return v.hp
    const burst=slingExpiry(g,u,v,chooseAt)
    const hits=burst?[burst]:[]
    let at=start
    while(at<=chooseAt&&v.untargetableUntil>at)at=tick(at)
    if(!field.seen.has(v)&&at<=chooseAt&&at+1e-8<field.until){
      hits.push({u,at,power:field.power,source:field,slot:0,spell:true,requiresContact:true,stun:!!slingMark(u,v,at)})
    }
    if(!hits.length)return v.hp
    let hp=v.hp
    for(const event of projectIncoming(g,v,hits)){
      if(event.blocked==='Recall')return 0
      if(event.hp===0)return curtainReady(v,event.hit.at)?1:0
      hp=event.hp??hp
    }
    return hp
  })
}

// Split has two separate deadlines. Walking and Flash must beat selection,
// but a defensive skill can still block the later hit after the lock.
export function splitPath(g,job,h,source){
  const {u}=job
  if(!u.hp||u.team===h.team||u.retired||job.life!==u.life||
     g.concealed(u,h.team)||!inSight(g,u,h.team,h))return
  const shadow=source.kind==='shadow',split=shadow?source.field:source
  if(!shadow&&split.seen.has(h))return
  const {center:origin,power}=split,frames=[]
  const path={u,slot:0,name:u.hero.skills[0][0],requiresContact:true,power,source,split,shadow,frames}
  let at=tick(g.time),n=1
  while(at+1e-8<job.at){at=tick(at);n++}
  if(source.target){
    if(source.target!==h||source.life!==h.life)return
    at=shadowArrival(g.time,source.flight,h)
    if(!Number.isFinite(at)||!targetable(h,at,source.life))return
    n=Math.round((at-g.time)*tickRate)
    frames.push({at,n,point:u})
    path.locked=true
    path.arrival=point=>{
      const at=shadowArrival(g.time,source.flight,point)
      return {...frames[0],at,n:Math.round((at-g.time)*tickRate)}
    }
    return path
  }
  const x=h.x-origin.x,y=h.y-origin.y,d=Math.hypot(x,y)
  const v=d?{x:y/d,y:-x/d}:{x:1,y:0}
  const ring={origin,point:u,v,radius:splitRadius,cos:-1}
  for(let first=true;at+1e-8<source.until;at=tick(at),n++,first=false){
    if(!shadow){
      frames.push({...ring,n,at})
      continue
    }
    // Test the observer as if inside the ring. dashContact checks the
    // requested position separately, including a potential Flash landing.
    const list=splitTargets(g,u,origin,at,h)
    if(!list.length)continue
    if(shadowChoice(g,u,split,list,at)!==h)return
    // The initial selection keeps its authored start time. A retry
    // starts on its actual scan tick.
    const start=first&&source.select!=null?source.select:at
    const p=shadowLaunch(origin,source.face,start)
    // Flash can land inside the ring and still change which side of
    // a protection deadline the hit falls on. Keep n at selection for
    // walking routes, and use the landing point for the flight only.
    path.arrival=point=>({...ring,n,chooseAt:at,at:Math.max(at,shadowArrival(g.time,p,point))})
    const frame=path.arrival(h)
    if(!Number.isFinite(frame.at))return
    frames.push(frame)
    break
  }
  if(frames.length)return path
}
