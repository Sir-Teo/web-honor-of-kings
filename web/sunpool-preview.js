import {attackContacts,weaponContact} from './attack-contacts.js'
import {basicDeadline} from './attack-speed.js'
import {sunpoolTarget} from './daybreak.js'
import {advanceTime,tickRate} from './match-clock.js'
import {rangedContact} from './ranged.js'
import {nimbusBefore,recallTick} from './wukong.js'
import {maxStrideSpeed,stridePositions,walkPending} from './stride.js'
import {rangedTimes} from './ranged-preview.js'
import {piercePreview} from './pierce-preview.js'
import {barrageReady} from './luban-chain.js'

// Preserve the first impact estimate before the attack consumes its
// charge. A pierce may trigger Sunpool on a unit in front of the aim.
export function sunpoolContact(g,u,v,t=g.time,hidden,swing){
  const d=Math.hypot(v.x-u.x,v.y-u.y)
  if(d>g.attackReach(u,t))return
  return weaponContact(g,u,attackContacts(g,u,v,d,t,hidden,swing),t)
}

// Model the next press without consuming a charge or rolling Yu's passive.
// Zero-delay hands leave on the input tick and first travel one tick later.
function nextContact(g,u,v,start,point){
  const p=point?point(v,start):v
  if(u.stun>start||u.moonUntil>start||u.recall>g.time||
    Math.hypot(p.x-u.x,p.y-u.y)>g.attackReach(u,start))return
  return rangedTimes(g,u,v,start,p,u.daybreakUntil,point,false)[0]
}

function liveContact(g,u,v,point){
  if(!u.weaponRoll||u.weaponRoll.used)return
  let first
  for(const s of g.shots){
    if(s.u!==u||s.v!==v||s.roll!==u.weaponRoll||s.done||s.secondary||
      s.life!==v.life||s.sourceLife!==u.life)continue
    const at=rangedContact(g,u,s,g.time,first??u.daybreakUntil,point)
    if(at!=null)first=at
  }
  return first
}

// Walking lead is optional. A visible Nimbus follows a known path
// both as the center of the extra hit and as a potential neighbor.
function sunpoolPath(g,u,hidden,lead){
  const walk=lead&&stridePositions(g,u)
  if(!g.heroes.some(e=>e.nimbus&&g.canFocus(e,hidden)))return walk
  const t=g.time
  return (e,at)=>{
    if(!e.nimbus)return walk?walk(e,at):e
    if(at>recallTick(e,t))return e.spawn
    return nimbusBefore(e,t,Math.round((at-t)*tickRate)+(walkPending(g,e)?1:0))
  }
}

export function sunpoolGuide(g,u,v,shot,hidden,follow=false,sweep){
  const t=g.time,id=u.hero.id
  const start=advanceTime(t,Math.max(1,Math.ceil((basicDeadline(u)-t-1e-8)*tickRate))/tickRate)
  let origin=v,at,point
  if(id===110||id===112&&(shot?shot.strafe:barrageReady(u,start))){
    if(shot&&u.weaponRoll?.used)return
    const lane=sweep??piercePreview(g,u,v,shot,hidden)
    const hit=lane&&weaponContact(g,u,lane.hits)
    if(!hit)return
    origin=hit.target
    at=hit.at[0]
    point=lane.point
  }else if(shot?.sunpoolOrigin){
    origin=shot.sunpoolOrigin
    at=shot.sunpoolAt
    if(u.weaponRoll?.used||origin.life!==shot.sunpoolLife||!g.canFocus(origin,hidden))return
  }else if(id===537){
    if(shot)return
    const hit=sunpoolContact(g,u,v,start,hidden)
    if(!hit)return
    origin=hit.target
    at=hit.at[0]
  }else{
    if(v.kind==='tower'||v.kind==='base'||v.teleportGuards||g.practice?.guard.has(v)||!g.canFocus(v,hidden))return
    point=sunpoolPath(g,u,hidden,g.settings?.leadAim)
    if(shot||follow)at=liveContact(g,u,v,point)
    if(at==null&&!shot&&start<u.daybreakUntil)at=nextContact(g,u,v,start,point)
  }
  if(!(at>=t&&at<u.daybreakUntil))return
  if(id===537)point=sunpoolPath(g,u,hidden,false)
  const target=sunpoolTarget(g,u,origin,at,hidden,point,point?maxStrideSpeed*(at-t):0)
  if(target&&g.canFocus(target,hidden)&&!g.practice?.guard.has(target)&&
    !target.teleportGuards&&!(target.immune>at||target.invulnerable>at))
    return {target,at,p:point?point(target,at):target}
}

export function sunpoolPreview(g,u,v,shot,hidden){
  return sunpoolGuide(g,u,v,shot,hidden)?.target
}
