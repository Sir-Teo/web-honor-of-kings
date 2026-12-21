// Blazing Brilliance's channel and shield start together. Cancelling the
// channel releases movement, but never refreshes or removes the shield.
export const beamDuration=3,beamHits=12,beamCancel=.5,beamOpening=.42
export function beamGuard(u,t){
  return u.hero?.id===142&&u.shield>0&&u.shieldUntil>t&&
    Math.abs(u.shieldUntil-u.beamStart-beamDuration)<1e-5
}

export function beamRemaining(u,t){
  const left=u.beam-t,window=beamDuration-beamCancel
  return left>1e-8&&left<=window+1e-8?Math.min(1,left/window):0
}

// Match time is accumulated in 1/30 s increments. Expire before combat
// resolves on the boundary, including after an early Stop.
export function expireBeam(u,t){
  const end=u.beamStart+beamDuration
  if(!(t+1e-8>=end))return
  if(u.beam===end){
    u.beam=0
    u.beamEnd=end
    if(u.busy===end)u.busy=t
  }
  if(u.shieldUntil===end){
    u.shield=0
    u.shieldUntil=0
    if(u.indomitable===end)u.indomitable=Math.max(u.preBeamImmunity||0,u.purifyUntil||0)
  }
}

// Signed clearance from the damage strip, including its two ends.
export function beamGap(u,p,reach,width){
  const dx=p.x-u.x,dy=p.y-u.y,{x,y}=u.face
  const along=dx*x+dy*y
  return Math.max(-along,along-reach,Math.abs(dx*y-dy*x)-width)
}
