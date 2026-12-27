import {advanceTime,tickRate} from './match-clock.js'
import {targetable} from './targeting.js'
import {inSight} from './vision.js'
import {splitHero,splitTargets} from './gao.js'
import {splitRadius} from './gao-motion.js'
import {splitContact} from './double-motion.js'

// Match.tick may resume from a partial step. Advance the same way it
// does so an expiring guard is compared on the exact same frame.
const tick=t=>advanceTime(t,1/tickRate)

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
    if(source.target!==h||!targetable(h,at,source.life))return
    frames.push({at,n,point:u})
    path.locked=true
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
    if(splitHero(list)!==h)return
    // The initial selection keeps its authored start time. A retry
    // starts on its actual scan tick.
    const start=first&&source.select!=null?source.select:at
    let hit=at
    while(hit+1e-8<start+splitContact)hit=tick(hit)
    frames.push({...ring,n,chooseAt:at,at:hit})
    break
  }
  if(frames.length)return path
}
