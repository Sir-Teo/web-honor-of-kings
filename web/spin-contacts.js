import {impactTime} from './match-clock.js'
import {mechPulseAt,spinRadius,spinTicks} from './mech-timing.js'
import {hammerDuration,hammerLanding,hammerPoint,hammerPulseAt,hammerPowerAt,hurricaneHammer,spinPulses} from './wuyan.js'
import {dist} from './kits.js'
import {inSight} from './vision.js'

// Walking is still under the player's control. A dash already in flight
// has a known path. Sample it at the contact tick, including wall slides.
export function spinFrames(g,u,horizon=Infinity,aim){
  const spin=u.hurricane||u.mechSpin
  if(!spin||!u.hp||u.retired)return
  const hammer=!!u.hurricane
  const pulse=hammer?hammerPulseAt:mechPulseAt
  const radius=hammer?hurricaneHammer.reach:spinRadius
  const end=hammer?spinPulses:spinTicks
  const t=g.time
  let frames,landing
  for(let i=spin.count;i<end;i++){
    const at=impactTime(t,pulse(spin,i)-t)
    if(at>t+horizon+1e-8)break
    let center=u
    if(hammer&&(u.hammerDash||aim)){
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
  const d=dist(frame.center,p)
  if(d>frame.radius)return 0
  return frame.hammer?hammerPowerAt(frame.spin,d):frame.spin.damage
}

export function visibleSpin(g,u,h){
  return u.team!==h.team&&(u.hurricane||u.mechSpin)&&u.hp&&!u.retired&&
    !g.concealed(u,h.team)&&inSight(g,u,h.team,h)
}

// Only a damaging pulse interrupts Recall. A hit on the arrival tick
// resolves before the hero returns to the fountain.
export function escapesSpin(h,frames){
  if(!h.recall)return false
  let shroud=h.shroud
  for(const f of frames){
    if(h.recall<f.at-1e-8)return true
    if(h.invulnerable>f.at||h.immune>f.at||h.untargetableUntil>f.at||!spinPower(f,h))continue
    if(shroud>f.at){shroud=0;continue}
    return false
  }
  return true
}

export function spinThreats(g,u,h,horizon,add){
  const frames=spinFrames(g,u,horizon)
  if(!frames||escapesSpin(h,frames))return
  for(const frame of frames){
    const {at,spin,hammer}=frame
    // Liu Shan checks physical immunity before calling blockSkill.
    // Wuyan goes through the regular spell path before damage mitigation.
    if(!hammer&&h.immune>at)continue
    const power=spinPower(frame,h)
    if(power)add({at,u,power,slot:2,spell:true,source:spin,requiresContact:!hammer})
  }
}
