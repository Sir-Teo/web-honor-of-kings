// A blocked button can still be held to aim. Recheck on release, so a
// cast prepared during a stun can fire as soon as the control ends.
export function controlLock(u,t,action){
  if(u.moonUntil>t)return 'Moonguard'
  if(action==='common'&&u.common==='cleanse')return ''
  if(action==='skill'&&u.hero.id===129)return ''
  if(action==='item'&&(u.activeItem===11311||u.activeItem===1157))return ''
  if(u.stun>t)return 'Stunned'
  if(action!=='attack'&&u.silence>t)return 'Silenced'
  return ''
}
