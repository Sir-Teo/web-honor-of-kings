import {stacks,chastiseDuration,volleyFan} from './hou-yi.js'
import {basicDeadline} from './attack-speed.js'
import {arrowOrigin} from './ranged.js'
import {advanceTime,tickRate} from './match-clock.js'
import {maxStrideSpeed,projectileStride,strideSamples} from './stride.js'
import {dist} from './kits.js'

// A primary hit earns a stack before player input on the same tick.
// Follow the released arrow or its pending launch without advancing
// the real projectile, critical meter or attack animation.
function bowContact(g,u,s,steps,track){
  const {v,launch}=s
  const points=track&&strideSamples(v,track,steps)
  let x=s.x,y=s.y,radius=s.hitRadius,waiting=!!launch
  for(const {n,at} of steps){
    if(v.untargetableUntil>at||v.recall>g.time&&v.recall<at-1e-8)return
    const p=points?points[n-1]:v
    let dt=1/tickRate
    if(waiting){
      if(u.stun>at)return
      if(at+1e-8<launch.at)continue
      const start=arrowOrigin(u,p,launch.arrow,launch.yaw)
      x=start.x;y=start.y;radius=launch.arrow.depth/2000
      dt=Math.max(0,Math.min(dt,at-launch.at))
      waiting=false
    }
    const dx=p.x-x,dy=p.y-y,d=Math.hypot(dx,dy),step=s.speed*dt
    if(d-radius<=step+1e-8){
      if(!(v.invulnerable>at||v.immune>at))return at
      return
    }
    x+=dx/d*step
    y+=dy/d*step
  }
}

function volleyReady(g,u,start,ticks,hidden){
  if(stacks(u,start)===3)return true
  let steps
  const hits=[]
  for(const s of g.shots){
    if(s.u!==u||!s.bow||s.secondary||s.done||s.sourceLife!==u.life)continue
    const v=s.v
    if(!v.hp||v.life!==s.life||v.teleportGuards||g.practice?.guard.has(v)||
      (hidden?hidden.has(v):g.concealed(v,u.team))||
      (v.kind==='tower'||v.kind==='base')&&g.locked(v))continue
    steps??=Array.from({length:ticks},(_,i)=>({n:i+1,at:advanceTime(g.time,(i+1)/tickRate)}))
    const hit=bowContact(g,u,s,steps,g.settings.leadAim&&projectileStride(g,u,v))
    if(hit!=null)hits.push(hit)
  }
  let count=u.chastise||0,until=u.chastiseUntil
  for(const at of hits.sort((a,b)=>a-b)){
    count=until>at?count+1:1
    until=at+chastiseDuration
  }
  return until>start&&count>=3
}

export function bowPreview(g,u,target,strike,hidden){
  if(strike?.volley){
    const targets=strike.volley.filter(lock=>lock.v.life===lock.life&&g.canFocus(lock.v,hidden)&&
      g.shots.some(s=>s.volleyLock===lock&&!s.done)).map(lock=>lock.v)
    if(targets.length)return {targets,draw:true}
    return
  }
  if(!(u.multi>g.time))return
  const ticks=Math.max(1,Math.ceil((basicDeadline(u)-g.time-1e-8)*tickRate))
  const start=advanceTime(g.time,ticks/tickRate)
  if(!(u.multi>start)||u.stun>start||u.moonUntil>start||u.recall>g.time||
    dist(u,target)>g.attackReach(u)||!volleyReady(g,u,start,ticks,hidden))return

  const points=new Map()
  const lead=g.settings.leadAim&&ticks>1
  const position=e=>{
    if(!lead)return e
    if(!points.has(e)){
      const track=projectileStride(g,u,e)
      points.set(e,track?strideSamples(e,track,[{n:ticks}])[0]:e)
    }
    return points.get(e)
  }
  const p=position(target)
  if(dist(u,p)>g.attackReach(u,start))
    return {targets:[],warning:'Leaving range',trails:[{target,p,inside:false}]}
  const targets=volleyFan(g,u,target,hidden,start,lead&&position,lead?maxStrideSpeed*(ticks-1)/tickRate:0)
  if(!targets.length)return
  const trails=[]
  for(const e of [target,...targets]){
    const p=position(e)
    if(e.hero&&p!==e)trails.push({target:e,p,inside:true})
  }
  return {targets,trails}
}
