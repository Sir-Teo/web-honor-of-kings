import {legacyArt} from './assets/devara-link.js'

// The shader plays a single strip of eight frames. The final frame
// holds until the action ends, including the longer bounce variant.
export function legacyFrame(age,duration,reduced){
  if(age<0||age>=duration)return
  const {frames,fps,delay}=legacyArt
  return reduced?0:Math.min(frames-1,Math.floor((age-delay)*fps+1e-8))
}

// The contact belongs to the original pair. Never follow a replacement
// life, a hidden runner or a recycled minion on either end of the link.
export function legacyEndpoints(game,f,team){
  const tracked=(e,life)=>e?.hp&&!e.retired&&e.life===life&&!game.concealed(e,team)
  const a=tracked(f.owner,f.ownerLife)?f.owner:f.p
  const b=tracked(f.target,f.targetLife)?f.target:f.end
  if(!f.forward)return [a,b]
  const dx=b.x-a.x,dy=b.y-a.y,d=Math.hypot(dx,dy)
  const k=d?Math.min(1,f.forward/d):0
  return [{x:a.x+k*dx,y:a.y+k*dy},b]
}
