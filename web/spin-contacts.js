import {fork} from './unit.js'
import {whirlContacts,whirlHits} from './whirl-contacts.js'
import {insidePulse,nextScan,visibleField} from './pulse-fields.js'
import {pulseRoute} from './river-motion.js'
import {mechSlow} from './liu-shan.js'
import {controlDuration} from './boots.js'
import {advanceTime,impactTime,tickRate} from './match-clock.js'
import {clawArea,clawContact,slamContact,slamRadius,mechPulseAt,spinRadius,spinTicks,slowingPulse,spinSlowDuration,clawStun,slamLaunch} from './mech-timing.js'
import {coversStrike} from './strike-shapes.js'
import {shroudGuardEnd} from './wukong.js'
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
export function spinFrames(g,u,horizon=Infinity,aim,h=g.player,groundAt){
  const spin=spinSource(u)
  if(!spin||!u.hp||u.retired)return
  if(u.whirls)return whirlContacts(g,u,h,h,horizon,u,pulseRoute(g,h,groundAt))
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
    const slow=!hammer&&slowingPulse(i)?mechSlow(u):0
    frames.push({at,center,radius,hammer,spin,u,slow})
  }
  return frames
}

export function spinPower(frame,p){
  if(frame.warrior||frame.whirl||frame.cape)return dist(frame.center,p)<=frame.radius?frame.power:0
  const dx=frame.center.x-p.x,dy=frame.center.y-p.y
  if(dx*dx+dy*dy>frame.radius**2)return 0
  return frame.hammer?hammerPowerAt(frame.spin,Math.hypot(dx,dy)):frame.spin.damage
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

// The mech resolves its claw or slam before its spin. Wuyan follows
// every mech on a tie, irrespective of the order of the two teams.
export function physicalSpinFrames(g,h,ready,horizon=Infinity){
  let frames,sort=false
  for(const u of g.heroes){
    const spin=u.mechSpin||u.hurricane,smash=u.claw||u.mechJump
    if(!(spin||smash)||!u.hp||u.retired||u.drawing||u.team===h.team||
       g.concealed(u,h.team)||!inSight(g,u,h.team,h))continue
    if(smash&&(!ready||ready(smash))){
      const claw=!!u.claw,at=impactTime(g.time,smash.start+(claw?clawContact:slamContact)-g.time)
      if(at<=g.time+horizon+1e-8){
        sort=!!frames
        frames??=[]
        frames.push({at,smash,claw,u,hammer:false})
      }
    }
    if(!spin||ready&&!ready(spin))continue
    const pulses=spinFrames(g,u,horizon)
    if(!pulses)continue
    if(!frames)frames=pulses
    else{frames.push(...pulses);sort=true}
  }
  // A visible Cudgel can spend Shroud before a later claw or spin.
  // On a tie its queued scan follows both hero motion passes.
  if(frames&&h.shroud>g.time)for(const f of g.pulseFields){
    if(f.kind!=='cudgel'||!visibleField(g,h,f)||g.concealed(f.u,h.team)||ready&&!ready(f))continue
    for(let i=nextScan(h,f);i<f.times.length;i++){
      const at=f.times[i]
      if(at>=h.shroud||at>g.time+horizon+1e-8)break
      frames.push({at,cudgel:f})
      sort=true
    }
  }
  const order=f=>f.cudgel?2:f.hammer?1:0
  if(sort)frames.sort((a,b)=>a.at-b.at||order(a)-order(b))
  return frames
}

function smashPower(frame,p){
  const {smash,claw,u}=frame
  if(claw)return coversStrike(clawArea,u,smash.face,p)?smash.damage:0
  const dx=smash.x-p.x,dy=smash.y-p.y
  return dx*dx+dy*dy<=slamRadius**2?smash.damage:0
}

// Each route gets its own block. Missing the opening pulse can save
// Shroud for a later one. Walking and Flash never spend the live shield.
export function spinExposure(h,frames,point=h,route){
  const powers=route&&new Map()
  let guard=0,contact,first,standing=0,blocked=false,spent
  for(const f of frames){
    const {at,cudgel}=f
    // Only Dread interleaves confirmed arrow arrivals. The first
    // exposure can ground Nimbus or slow Sprint before a later claw.
    if(f.arrow){
      if(guard>at||h.invulnerable>at||route.returned(at)||!route.targetAt(at))continue
      if(!guard&&h.shroud>at&&f.arrow.kind!=='feather')guard=shroudGuardEnd(at)
      else route.contact(at)
      continue
    }
    if(cudgel){
      if(guard||spent?.has(cudgel))continue
    }else if(h.invulnerable>at||h.untargetableUntil>at||guard>at&&!route?.includeGuarded)continue
    // The hammer checks Shroud before physical immunity. Liu Shan
    // checks in the opposite order, including his empowered basic hit.
    if(!cudgel&&!f.hammer&&h.immune>at)continue
    if(route?.returned(at))break
    const p=route?route.targetAt(at):typeof point==='function'?point(at):point
    if(!p)continue
    if(cudgel){
      if(!insidePulse(cudgel,p))continue
      // Invulnerability also uses the single visit. The Cudgel field
      // itself owns its damage and launch, never a second spin hit.
      if(h.invulnerable>at)(spent??=new Set()).add(cudgel)
      else{guard=shroudGuardEnd(at);blocked=!first}
      continue
    }
    const power=f.smash?smashPower(f,p):spinPower(f,p)
    if(!power)continue
    // A blocked pulse still spends Shroud. Keep its actual rim damage
    // for the shield timeline, then retime movement on the first hit.
    powers?.set(f,power)
    if(guard>at)continue
    if(!guard&&h.shroud>at){
      guard=shroudGuardEnd(at)
      blocked=!first
      continue
    }
    if(h.immune>at)continue
    route?.contact(at)
    if((f.slow||f.smash)&&!(h.indomitable>at))route?.control(f,p)
    contact??=f
    if(!f.smash)first??=f
    standing+=power
  }
  return {contact,first,standing,blocked,powers}
}

// Carry only landed control into later walking steps. A missed or
// blocked pulse cannot slow the target, and the pulse index advances
// even on misses. Pre-contact steps may be replayed at combat speed.
export function spinRoute(g,h,frames,groundAt,includeGuarded=false){
  let from=Infinity,stun=0,slow=0,rate
  function walkAs(actor,t){
    if(t<from||t>=slow&&t>=stun+1/tickRate)return actor
    const body=fork(actor)
    if(stun>0)body.stun=Math.max(actor.stun||0,stun)
    if(t<slow){body.mechSlow=slow;body.mechRate=rate}
    return body
  }
  const route=pulseRoute(g,h,groundAt,walkAs)
  route.includeGuarded=includeGuarded
  route.control=(f,p)=>{
    from=f.at
    const duration=controlDuration(h,f.at)
    if(f.smash){
      stun=advanceTime(f.at,(f.claw?clawStun:slamLaunch)*duration)
      route.stopDash(f.at,p)
    }else{
      slow=advanceTime(f.at,spinSlowDuration*duration)
      rate=f.slow
    }
  }
  return {...spinExposure(h,frames,h,route),route}
}

// The outer blast can reach someone who never touches the burn ring.
// Keep every center available to farming and fixed landings. Only an
// actual contact interrupts Recall or changes the next walking step.
export function warriorContacts(g,h,frames,groundAt){
  const route=pulseRoute(g,h,groundAt)
  return frames.filter(f=>{
    if(route.returned(f.at)||!exposedToSpin(h,f))return false
    const p=route.targetAt(f.at)
    if(!p||!spinPower(f,p))return false
    route.contact(f.at)
    return true
  })
}

export function spinThreats(g,u,h,horizon,add,groundAt){
  const frames=spinFrames(g,u,horizon,undefined,h,groundAt)
  if(!frames)return
  if(u.warrior){
    for(const {at,power,spin,center} of warriorContacts(g,h,frames,groundAt))
      add({at,u,power,slot:2,magic:true,source:spin,attackPoint:center})
    return
  }
  for(const frame of frames)whirlHits(frame,h,add)
}

// Resolve the claw, landing, spin and hammer together to preserve a
// shared Shroud and keep their walking positions in contact order.
export function physicalSpinThreats(g,h,horizon,add,groundAt){
  const frames=physicalSpinFrames(g,h,undefined,horizon)
  if(!frames)return
  // Another spell can spend Shroud earlier. Keep the contacts under
  // this projected guard for team-aid to resolve in the full timeline.
  const {powers}=spinRoute(g,h,frames,groundAt,true)
  for(const [{at,u,spin,smash,claw,hammer},power] of powers){
    const hit={at,u,power,slot:smash?(claw?1:0):2,spell:true,source:smash||spin,requiresContact:!hammer}
    if(smash)hit.stun=true
    add(hit)
  }
}
