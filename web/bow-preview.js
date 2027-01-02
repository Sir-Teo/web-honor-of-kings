import {fork} from './unit.js'
import {stacks,chastiseDuration,volleyFan,volleyAim,volleyRelease} from './hou-yi.js'
import {basicDeadline,attackRate} from './attack-speed.js'
import {rangedContact} from './ranged.js'
import {advanceTime,tickRate,impactTime} from './match-clock.js'
import {maxStrideSpeed} from './stride.js'
import {attackPositions} from './attack-positions.js'
import {dist} from './kits.js'

// A primary hit earns a stack before player input on the same tick.
export function volleyReady(g,u,start,point,hidden){
  if(stacks(u,start)===3)return true
  const hits=[]
  for(const s of g.shots){
    if(s.u!==u||!s.bow||s.secondary||s.done||s.sourceLife!==u.life)continue
    const v=s.v
    if(!v.hp||v.life!==s.life||v.teleportGuards||g.practice?.guard.has(v)||
      (hidden?hidden.has(v):g.concealed(v,u.team))||
      (v.kind==='tower'||v.kind==='base')&&g.locked(v))continue
    const hit=rangedContact(g,u,s,g.time,start,point)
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
    const draw=g.shots.find(s=>s.u===u&&s.launch&&s.fan?.target===target&&!s.done)
    if(draw){
      const {point}=attackPositions(g,u,g.settings.leadAim)
      return fanPreview(g,u,draw.fan,hidden,impactTime(g.time,draw.launch.at-g.time),point,true)
    }
    const targets=strike.volley.filter(lock=>lock.v.life===lock.life&&g.canFocus(lock.v,hidden)&&
      g.shots.some(s=>s.volleyLock===lock&&!s.done)).map(lock=>lock.v)
    if(targets.length)return {targets,draw:true}
    return
  }
  if(!(u.multi>g.time))return
  const ticks=Math.max(1,Math.ceil((basicDeadline(u)-g.time-1e-8)*tickRate))
  const start=advanceTime(g.time,ticks/tickRate)
  const {point}=attackPositions(g,u,g.settings.leadAim)
  if(!(u.multi>start)||u.stun>start||u.moonUntil>start||u.recall>g.time||
    dist(u,target)>g.attackReach(u)||!volleyReady(g,u,start,point,hidden))return

  const p=point(target,start)
  if(dist(u,p)>g.attackReach(u,start))
    return {targets:[],warning:'Leaving range',trails:[{target,p,inside:false}]}
  // A primary still in flight can grant the final stack on this tick.
  const actor=stacks(u,start)===3?u:Object.assign(fork(u),{chastise:3,chastiseUntil:Infinity})
  const release=volleyRelease(start,attackRate(actor,start))
  const preview=fanPreview(g,u,volleyAim(u,target,start,p),hidden,release,point,false)
  if(preview&&target.hero&&p!==target)preview.trails.unshift({target,p,inside:true})
  return preview
}

function fanPreview(g,u,fan,hidden,release,point,draw){
  const targets=volleyFan(g,u,fan,hidden,release,point,maxStrideSpeed*(release-g.time))
  if(!targets.length)return
  const trails=[]
  for(const e of targets){
    const p=point(e,release)
    if(e.hero&&p!==e)trails.push({target:e,p,inside:true})
  }
  return {targets,trails,draw}
}
