// Match clock at defeat, frozen for that life. Regional balance notes give
// the opening steps and late cap. Interpolate the 4–20 minute interval.
export function respawnDelay(time){
  const step=Math.floor((time+1e-8)/30)
  if(step<8)return Math.round(80*1.11**step)/10
  if(step<40)return Math.round(10*(20+(step-8)*26/32))/10
  return Math.min(60,46+Math.floor((step-40)/2))
}

// Use the same tolerance as the simulation when the clock reaches a tick.
export function respawnSeconds(deadUntil,t){
  return Math.max(0,Math.ceil(deadUntil-t-1e-8))
}

export function respawnProgress(u,t){
  const start=u.defeat?.at
  if(u.hp||u.sanctuary||!(u.deadUntil>start))return 0
  return Math.max(0,Math.min(1,(u.deadUntil-t)/(u.deadUntil-start)))
}
