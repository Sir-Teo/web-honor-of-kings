import {flameMotion,flameIntercept,flameOrigin,flameRelease} from './flame-motion.js'
import {shroudGuardEnd} from './wukong.js'
import {firePath,fireLanes,fireFocus,fireContact,maxFocus} from './angela-path.js'
import {flameTargets} from './angela.js'
import {impactTime} from './match-clock.js'
import {projectSpellSequence} from './team-aid.js'

// Non-heroes can be hit on the way through. Only the first visible hero
// shortens a lane. Never invoke live damage callbacks while tracing.
function fireLaneHit(g,p,hidden){
  if(p.launched){
    const motion=flameMotion(g,p.u,0,hidden,p,p)
    if(motion)return flameIntercept(motion,p)
  }
  const target=flameTargets(g,p,p.left).find(e=>e.hero&&!hidden(e))
  if(!target)return
  const reach=(target.x-p.x)*p.v.x+(target.y-p.y)*p.v.y
  const wait=Math.max(0,p.release-g.time)+fireContact(p,Math.max(0,reach-p.front))
  return {target,reach,at:impactTime(g.time,wait)}
}

// Each projectile stops on its first hero, but a defeated blocker
// cannot catch another lane. Resolve tied arrivals in projectile order.
export function barrageFlight(g,shots,h,hidden){
  const hits=new Map(),blocked=new Map(),fallen=new Set()
  const missing=e=>fallen.has(e)||hidden(e)
  const trace=p=>{
    const hit=fireLaneHit(g,p,missing)
    if(hit)hits.set(p,hit)
    else hits.delete(p)
  }
  for(const p of shots)trace(p)
  const waiting=shots.filter(p=>hits.get(p)?.target!==h&&hits.has(p))
  while(waiting.length>1){
    let first=0
    for(let i=1;i<waiting.length;i++)if(hits.get(waiting[i]).at<hits.get(waiting[first]).at)first=i
    const [p]=waiting.splice(first,1),{target,at}=hits.get(p)
    if(target.teleportGuards||g.practice?.guard.has(target))continue
    const group=blocked.get(target)??[]
    group.push({at,u:p.u,power:p.power,magic:true,spell:true,slot:0,shot:p,source:p})
    blocked.set(target,group)
    if(projectSpellSequence(g,target,group,h.team).health>0)continue
    fallen.add(target)
    for(let i=waiting.length-1;i>=0;i--){
      const q=waiting[i]
      if(hits.get(q).target!==target)continue
      trace(q)
      if(!hits.has(q)||hits.get(q).target===h)waiting.splice(i,1)
    }
  }
  return hits
}

export function barrageAim(g,u,aim,hidden,motion,pending,origin=motion?.origin??flameOrigin(g,u,0)){
  const lanes=pending??fireLanes(origin,aim,fireFocus(aim))
  const release=pending?.[0]?.release??flameRelease(g,u,0)
  const contacts=new Map(),positions=motion?new Map():null
  for(const p of lanes){
    p.u=u
    p.release??=release
    const hit=motion?flameIntercept(motion,p):fireLaneHit(g,p,hidden)
    p.length=hit?.reach??p.left+p.front
    if(!hit)continue
    const {target,at}=hit
    let times=contacts.get(target)
    if(!times)contacts.set(target,times=[])
    if(positions&&(!times.length||at<Math.min(...times)))positions.set(target,hit.point)
    times.push(at)
  }
  for(const times of contacts.values())times.sort((a,b)=>a-b)
  return {lanes,contacts,positions}
}

// The times must be sorted. Shroud stops the first eligible skill and
// protects against any other lanes arriving during its short immunity.
export function barrageHits(h,times){
  let count=0,first,shroud=h.shroud,guard=0,blocked=false
  for(const at of times){
    if(h.invulnerable>at||h.untargetableUntil>at||guard>at)continue
    if(shroud>at){
      shroud=0
      guard=shroudGuardEnd(at)
      blocked=true
      continue
    }
    first??=at
    count++
  }
  return {first,count,blocked}
}

// Compare changes of focus and small turns, giving priority to keeping
// fireballs on the selected hero. A nearer focus can spread the outer
// pair past another hero or cover two nearby opponents.
export function assistedBarrage(g,u,primary,aim,motion,origin){
  const d=aim.distance
  if(!(d>firePath.width)||g.concealed(primary,u.team))return aim
  const visible=new Set(g.heroes.filter(e=>e.team!==u.team&&e.hp&&!g.concealed(e,u.team)))
  if(visible.size<2)return aim
  const hidden=e=>!visible.has(e)
  let best=-1,choice=aim
  function consider(v){
    const {contacts}=barrageAim(g,u,v,hidden,motion,null,origin)
    let main=0,extra=0
    for(const [e,times] of contacts){
      if(e.teleportGuards||g.practice?.guard.has(e))continue
      const {count}=barrageHits(e,times)
      if(e===primary)main=count
      else extra+=count
    }
    if(!main)return
    const score=main*firePath.offsets.length+extra
    if(score>best){choice=v;best=score}
  }
  consider(aim)
  const focus=Math.min(d,maxFocus)
  for(const side of [0,-1,1]){
    if(best===firePath.offsets.length**2)break
    const sin=side*(firePath.width-.15)/d,cos=Math.sqrt(1-sin*sin)
    const x=aim.x*cos-aim.y*sin,y=aim.y*cos+aim.x*sin
    if(side)consider({x,y,distance:focus})
    consider({x,y,distance:focus*.65})
    if(focus<maxFocus)consider({x,y,distance:maxFocus})
  }
  return choice
}
