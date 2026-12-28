import {advanceTime,tenthsLeft} from './match-clock.js'
import {controlDuration} from './boots.js'

// Apply after resolving the stun. A cleanse on impact cancels the launch,
// and a shorter follow-up cannot bring a longer launch down early.
export function markLaunch(u,t,duration){
  if(!u.hp||u.indomitable>t||!(u.stun>t))return
  const end=Math.min(u.stun,advanceTime(t,duration*controlDuration(u,t)))
  if(u.launchedUntil>=end)return
  u.launchDuration=end-t
  u.launchedUntil=end
}

export function launchPhase(u,t){
  return Math.max(0,Math.min(1,1-(u.launchedUntil-t)/(u.launchDuration||.5)))
}

// Test the tick that resolves the draw, including exact expiry. Once
// a projectile has launched, control cannot recall it.
export const drawInterrupted=(u,t)=>u.stun>t||u.silence>t||u.moonUntil>t

export function controlStatus(u,t){
  if(u.launchedUntil>t)return ['knock_up','Airborne']
  if(u.petrifiedUntil>t)return ['petrify','Petrified']
  if(u.frozen>t)return ['freeze','Frozen']
  if(u.fearUntil>t)return ['fear','Dread']
  if(u.stun>t)return ['stun','Stunned']
  if(u.silence>t)return ['silence','Silenced']
}

function breaksControl(u,action,item=u.activeItem){
  return action==='common'&&u.common==='cleanse'||action==='skill'&&u.hero.id===129||
    action==='item'&&(item===11311||item===1157)
}

// A blocked button can still be held to aim. Recheck on release, so a
// cast prepared during a stun can fire as soon as the control ends.
export function controlLock(u,t,action,item){
  // Fifteen 30 Hz steps can stop a fraction below an exact half second.
  // Expire on that frame, as with the dash and knock-up timelines.
  const now=t+1e-8
  if(u.moonUntil>now)return 'Moonguard'
  if(breaksControl(u,action,item))return ''
  if(u.stun>now)return controlStatus(u,now)[1]
  if(action!=='attack'&&u.silence>now)return 'Silenced'
  return ''
}

// A skill can remain locked by silence after a stun ends. Report the time
// until the held cast clears all control, independent of its own cooldown.
export function castLockHint(u,t,action){
  const reason=controlLock(u,t,action)
  if(!reason)return ''
  const bypass=breaksControl(u,action)
  const end=Math.max(u.moonUntil||0,bypass?0:u.stun||0,bypass||action==='attack'?0:u.silence||0)
  return reason+' · Locked '+tenthsLeft(end,t)+'s'
}

// A right-click chase is a stored command. Held buttons, portrait locks,
// ground routes and queued spells are independent of it. Count time actually
// spent stunned since this order, including overlapping disables.
export function expirePursuit(g){
  const order=g.input.order
  if(!order?.target)return
  const u=g.player
  if(!(u.stun>g.tickStart)){
    order.blockedAt=null
    return
  }
  order.blockedAt??=g.tickStart
  if(Math.min(g.time,u.stun)-order.blockedAt>=.5-1e-8){
    g.endPursuit('Stunned')
  }else if(u.stun<=g.time+1e-8)order.blockedAt=null
}
