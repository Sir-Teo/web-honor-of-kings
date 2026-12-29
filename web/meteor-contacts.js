import {impactTime} from './match-clock.js'
import {stormRadius} from './qiao-timing.js'
import {takeoffTick,halberdLandingPoint} from './lu-bu.js'
import {dist} from './kits.js'

// Falling meteors check the target's life on impact. A committed
// leap can dodge a selected fall without spending a successful hit.
export const dodgesMeteor=(e,t,at)=>at>=takeoffTick(e,t)&&!halberdLandingPoint(e,at)

// A meteor follows its chosen target outside the aura. The queued hit
// still belongs to the caster's life. Old recordings lack owner data.
export function fallingMeteor(f,t){
  return f.kind==='meteor'&&f.start+f.duration>t+1e-8&&f.target.hp>0&&
    f.target.life===f.life&&!f.target.returning&&
    (!f.owner||f.owner.hp>0&&f.owner.life===f.sourceLife&&!f.owner.retired)
}

// Only a committed fall is public. Never sample a future target while
// evaluating a heal, a block or a warning. Overlapping casts in Practice
// can put two independent hits on the same hero.
export function meteorContact(g,h,f){
  const u=f.owner
  if(f.kind!=='meteor'||f.target!==h||!u||u.team===h.team||!fallingMeteor(f,g.time)||
    h.teleportGuards||g.practice?.guard.has(h)||g.concealed(u,h.team))return
  const at=impactTime(g.time,f.start+f.duration-g.time)
  if(h.invulnerable>at||h.untargetableUntil>at||dodgesMeteor(h,g.time,at))return
  return {u,at,power:f.power,magic:true,spell:true,slot:2,source:f}
}

export function meteorWarning(g,h){
  if(g.winner!=null||g.replay||!h.hp||g.settings.shotWarnings===false)return
  let first
  for(const f of g.fx){
    const hit=meteorContact(g,h,f)
    if(hit&&(!first||hit.at<first.at))first=hit
  }
  return first
}

// Only show the latest cast's counter. An in-flight strike is pending,
// not a hit. A successful block therefore leaves the same slot open.
export function meteorTally(g,u,e){
  const end=u.meteorUntil
  if(!(end>g.time)||!u.hp||!e.hp||e.team===u.team)return
  const count=e.meteorEnd===end?e.meteorCount:0
  const pending=g.fx.find(f=>f.owner===u&&f.target===e&&f.stormEnd===end&&fallingMeteor(f,g.time))
  if(!pending&&(!count||dist(u,e)>stormRadius))return
  return {count,pending}
}
