function breaksControl(u,action){
  return action==='common'&&u.common==='cleanse'||action==='skill'&&u.hero.id===129||
    action==='item'&&(u.activeItem===11311||u.activeItem===1157)
}

// A blocked button can still be held to aim. Recheck on release, so a
// cast prepared during a stun can fire as soon as the control ends.
export function controlLock(u,t,action){
  if(u.moonUntil>t)return 'Moonguard'
  if(breaksControl(u,action))return ''
  if(u.stun>t)return 'Stunned'
  if(action!=='attack'&&u.silence>t)return 'Silenced'
  return ''
}

// A skill can remain locked by silence after a stun ends. Report the time
// until the held cast clears all control, independent of its own cooldown.
export function castLockHint(u,t,action){
  const reason=controlLock(u,t,action)
  if(!reason)return ''
  const bypass=breaksControl(u,action)
  const end=Math.max(u.moonUntil||0,bypass?0:u.stun||0,bypass?0:u.silence||0)
  return reason+' · Locked '+(Math.ceil((end-t)*10)/10).toFixed(1)+'s'
}
