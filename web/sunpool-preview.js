import {attackContacts,weaponContact} from './attack-contacts.js'
import {basicDeadline} from './attack-speed.js'
import {sunpoolTarget} from './daybreak.js'
import {advanceTime,tickRate} from './match-clock.js'

// Preserve the first impact estimate before the attack consumes its
// charge. A pierce may trigger Sunpool on a unit in front of the aim.
export function sunpoolContact(g,u,v,t=g.time,hidden,swing){
  const d=Math.hypot(v.x-u.x,v.y-u.y)
  if(d>g.attackReach(u,t))return
  return weaponContact(g,u,attackContacts(g,u,v,d,t,hidden,swing),t)
}

export function sunpoolPreview(g,u,v,shot,hidden){
  const t=g.time
  let origin,at
  if(shot){
    origin=shot.sunpoolOrigin
    at=shot.sunpoolAt
    if(!origin||u.weaponRoll?.used||origin.life!==shot.sunpoolLife||!g.canFocus(origin,hidden))return
  }else{
    const start=advanceTime(t,Math.max(0,Math.ceil((basicDeadline(u)-t)*tickRate-1e-8))/tickRate)
    const hit=sunpoolContact(g,u,v,start,hidden)
    if(!hit)return
    origin=hit.target
    at=hit.at[0]
  }
  if(!(at>=t&&at<u.daybreakUntil))return
  // Positions can change in flight. Do not reserve the secondary target.
  const second=sunpoolTarget(g,u,origin,at,hidden)
  if(second&&g.canFocus(second,hidden)&&!g.practice?.guard.has(second)&&
    !second.teleportGuards&&!(second.immune>at||second.invulnerable>at))return second
}
