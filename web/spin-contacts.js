import {whirlContacts,whirlHits} from './whirl-contacts.js'
import {impactTime} from './match-clock.js'
import {mechPulseAt,spinRadius,spinTicks} from './mech-timing.js'
import {hammerDuration,hammerLanding,hammerPoint,hammerPulseAt,hammerPowerAt,hurricaneHammer,spinPulses} from './wuyan.js'
import {dist} from './kits.js'
import {inSight} from './vision.js'
import {tempestPoint,armorBonus,burnPower} from './kaizer.js'
import {armorDuration,blastRadius,burnRadius,burnInterval} from './kaizer-motion.js'

export const spinSource=u=>u.hurricane||u.mechSpin||u.warrior||u.whirls?.[0]

// The queued blast and burns follow Kaizer, even while stunned. Only an
// uninterrupted Blade Tempest has a known future center.
function warriorFrames(g,u,spin,horizon){
  if(spin.life!==u.life||spin.transform!==u.summoning)return
  const t=g.time,dash=u.tempestDash
  const moving=dash&&!dash.cancelled&&dash.life===u.life&&u.action===(dash.action??'Spell2_1')&&
    !(u.stun>impactTime(t,0))
  const burn=spin.burn??burnPower(spin,armorBonus(u))
  let frames,landing
  for(let i=spin.count;i*burnInterval<=armorDuration;i++){
    const at=impactTime(t,spin.transform+i*burnInterval-t)
    if(at>t+horizon+1e-8)break
    let center=u
    if(moving){
      center=landing||tempestPoint(dash,at)
      if(at+1e-8>=dash.end)landing=center
    }
    frames??=[]
    frames.push({at,center,radius:i?burnRadius:blastRadius,warrior:true,blast:!i,power:i?burn:spin.blast,spin,u})
  }
  return frames
}

// Walking is still under the player's control. A dash already in flight
// has a known path. Sample it at the contact tick, including wall slides.
export function spinFrames(g,u,horizon=Infinity,aim,h=g.player){
  const spin=spinSource(u)
  if(!spin||!u.hp||u.retired)return
  if(u.whirls)return whirlContacts(g,u,h,h,horizon)
  if(u.warrior)return warriorFrames(g,u,spin,horizon)
  const hammer=!!u.hurricane
  const pulse=hammer?hammerPulseAt:mechPulseAt
  const radius=hammer?hurricaneHammer.reach:spinRadius
  const end=hammer?spinPulses:spinTicks
  const t=g.time
  const sliding=hammer&&(u.hammerDash||aim)&&!(u.stun>impactTime(t,0))
  let frames,landing
  for(let i=spin.count;i<end;i++){
    const at=impactTime(t,pulse(spin,i)-t)
    if(at>t+horizon+1e-8)break
    let center=u
    if(sliding){
      if(landing)center=landing
      else{
        center=u.hammerDash?hammerPoint(u,t,at-t):hammerLanding(u,aim,at-t)
        const dashEnd=u.hammerDash?.end??t+hammerDuration(true)
        if(at+1e-8>=dashEnd)landing=center
      }
    }
    frames??=[]
    frames.push({at,center,radius,hammer,spin,u})
  }
  return frames
}

export function spinPower(frame,p){
  if(frame.hammer){
    const dx=frame.center.x-p.x,dy=frame.center.y-p.y
    return dx*dx+dy*dy<=frame.radius**2?hammerPowerAt(frame.spin,Math.hypot(dx,dy)):0
  }
  const d=dist(frame.center,p)
  if(d>frame.radius)return 0
  if(frame.warrior||frame.whirl)return frame.power
  return frame.spin.damage
}

export function visibleSpin(g,u,h){
  return u.team!==h.team&&spinSource(u)&&u.hp&&!u.retired&&
    !g.concealed(u,h.team)&&inSight(g,u,h.team,h)
}

// Invincible Warrior deals direct magic damage. Neither physical
// immunity nor Shroud stops a pulse, even on the transformation tick.
export function exposedToSpin(h,f){
  if(f.whirl)return !f.blocked
  return !(h.invulnerable>f.at||h.untargetableUntil>f.at||!f.warrior&&h.immune>f.at)
}

// Only a damaging pulse interrupts Recall. A hit on the arrival tick
// resolves before the hero returns to the fountain.
export function escapesSpin(h,frames){
  if(!h.recall)return false
  let shroud=h.shroud
  for(const f of frames){
    if(h.recall<f.at-1e-8)return true
    if(!exposedToSpin(h,f)||!spinPower(f,h))continue
    if(!f.warrior&&!f.whirl&&shroud>f.at){shroud=0;continue}
    return false
  }
  return true
}

export function spinThreats(g,u,h,horizon,add){
  const frames=spinFrames(g,u,horizon,undefined,h)
  if(!frames||escapesSpin(h,frames))return
  for(const frame of frames){
    const {at,spin,hammer}=frame
    if(frame.whirl){
      whirlHits(frame,h,add)
      continue
    }
    if(frame.warrior){
      const power=spinPower(frame,h)
      if(power&&exposedToSpin(h,frame))add({at,u,power,slot:2,magic:true,source:spin,attackPoint:frame.center})
      continue
    }
    // Liu Shan checks physical immunity before calling blockSkill.
    // Wuyan goes through the regular spell path before damage mitigation.
    if(!hammer&&h.immune>at)continue
    const power=spinPower(frame,h)
    if(power)add({at,u,power,slot:2,spell:true,source:spin,requiresContact:!hammer})
  }
}
