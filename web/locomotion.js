import {travel} from './nav.js'

// Only walking advances the stride. Teleports, knockbacks and dashes use
// their own movement paths and must not skip frames of the next run.
export function walkGround(u,v,distance){
  const x=u.x,y=u.y
  travel(u,v,distance)
  const moved=Math.hypot(u.x-x,u.y-y)
  u.moving=!u.hero||moved>0
  if(u.hero&&moved){
    u.runDistance=(u.runDistance||0)+moved
    u.runYaw=Math.atan2(u.x-x,u.y-y)
  }
}

// Preserve the APK's authored cadence at base speed. Hovering rigs and
// airborne casts keep their continuous bob even under heavy slows.
export function groundRun(u,action,legacy){
  if(!u.hero||legacy||[110,118,184].includes(u.hero.id))return false
  return action==='Run'||(action==='Run01'&&u.hero.id===538)||action==='Run_Suit'||(action==='Spell1_Run'&&u.hero.id===166)
}
export const runSeconds=u=>(u.runDistance||0)*50/u.hero.move

// Garuda's folded-wing takeoff and braking clips play once. A new input
// may interrupt either, and combat always takes priority.
export function glideAction(m,action,t){
  if(action!=='Idle'&&action!=='Run')return action
  const start=action==='Run'
  const transition=start?'Idle_Run':'Run_Stop'
  if(m.last===transition){
    const clip=m.clips[transition]
    return (t-m.since)*clip.rate<clip.rows.length-1?transition:action
  }
  const switching=start?m.last==='Idle'||m.last==='Run_Stop':m.last==='Run'||m.last==='Idle_Run'
  return switching?transition:action
}
