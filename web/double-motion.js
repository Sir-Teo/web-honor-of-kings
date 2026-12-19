// Both detached bodies last half a second. Gao's Atk5 first crosses the
// 1.5-unit gap on frame 7. Fit the rest of the clip after that contact.
export const doubleDuration=.5,splitContact=.16
export function splitElapsed(clip,age){
  const t=Math.max(0,Math.min(age,doubleDuration))
  const frame=t<=splitContact?7*t/splitContact:
    7+(clip.rows.length-1-7)*(t-splitContact)/(doubleDuration-splitContact)
  return frame/clip.rate
}

// The blade arc leads the hit and peaks on contact in both renderers.
export function splitSlash(age){
  const offset=age-splitContact
  if(offset<=-.08||offset>=.23)return 0
  return offset<0?1+offset/.08:1-offset/.23
}
