import {attackContacts,weaponContact} from './attack-contacts.js'
import {attackRate,basicDeadline} from './attack-speed.js'
import {sunpoolTarget} from './daybreak.js'
import {advanceTime,tickRate} from './match-clock.js'
import {arrowOrigin,icicles,rangedContact,rangedLaunch,rangedTiming} from './ranged.js'
import {maxStrideSpeed,stridePositions} from './stride.js'
import {iciclesReady} from './zhaojun.js'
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
  const id=u.hero.id,p=point?point(v,start):v
  if(u.stun>start||u.moonUntil>start||u.recall>g.time||
    Math.hypot(p.x-u.x,p.y-u.y)>g.attackReach(u,start))return
  const yaw=p.x===u.x&&p.y===u.y?Math.atan2(u.face.x,u.face.y):Math.atan2(p.x-u.x,p.y-u.y)
  const duration=rangedTiming[id].recovery/(1000*attackRate(u,start))
  const index=id===174&&u.nextBolt>start?3:0
  const ice=id===152&&iciclesReady(u)
  let first
  for(let i=0;i<(ice?icicles.length:1);i++){
    const s={v,ice,offset:i-1}
    const {arrow,delay}=rangedLaunch(id,index,duration,s)
    s.speed=arrow.speed/1000
    if(delay)s.launch={arrow,yaw,at:start+delay}
    else Object.assign(s,arrowOrigin(u,p,arrow,yaw),{hitRadius:arrow.depth/2000})
    const at=rangedContact(g,u,s,start,first??u.daybreakUntil,point)
    if(at!=null)first=at
  }
  return first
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
    point=g.settings?.leadAim&&stridePositions(g,u)
    if(shot||follow)at=liveContact(g,u,v,point)
    if(at==null&&!shot&&start<u.daybreakUntil)at=nextContact(g,u,v,start,point)
  }
  if(!(at>=t&&at<u.daybreakUntil))return
  const target=sunpoolTarget(g,u,origin,at,hidden,point,point?maxStrideSpeed*(at-t):0)
  if(target&&g.canFocus(target,hidden)&&!g.practice?.guard.has(target)&&
    !target.teleportGuards&&!(target.immune>at||target.invulnerable>at))
    return {target,at,p:point?point(target,at):target}
}

export function sunpoolPreview(g,u,v,shot,hidden){
  return sunpoolGuide(g,u,v,shot,hidden)?.target
}
