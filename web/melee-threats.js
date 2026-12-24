import {criticalStep,criticalMultiplier} from './attack-limits.js'
import {pendingFlurry,spearPower} from './ying.js'
import {inStrip} from './ying-timing.js'
import {dist} from './kits.js'
import {targetable} from './targeting.js'
import {impactTime} from './match-clock.js'
import {arcPower,isolatedPower,meleeNeighbors,swingActive,swingInReach} from './melee.js'
import {meleeArea} from './melee-area.js'
import {cleaveRadius} from './dian-motion.js'
import {enhancedDamage,punchReach,punchSweep} from './devara.js'

// A primary lock must survive until contact, even to hit somebody else
// beside it. Use only visible bodies to forecast isolation and crit order.
export function swingThreat(g,h,s,add){
  const {u,v}=s,t=g.time,primary=h===v
  if(!primary&&s.arcYaw==null&&!s.hammer)return
  if(s.done||u.retired||u.team===h.team||
    !swingActive(s,t)||!targetable(v,t)||g.concealed(u,h.team)||g.concealed(v,u.team)||g.concealed(v,h.team))return
  const dash=u.tempestDash
  const origin=dash?.shot===s?dash.to:u.chargeDash?.shot===s?u.chargeDash.to:
    u.staffDash?.target===v?u.staffDash.to:u
  if(!swingInReach(s,origin)||dash?.shot===s&&dist(origin,v)>u.range)return
  const at=impactTime(t,s.meleeAt-t)
  let power=s.damage,secondary=false
  if(!primary&&s.hammer){
    if(!meleeArea(g,u,'hammer',s.hammer.yaw).includes(h))return
    power=s.hammer.damage
    secondary=true
  }else if(!primary||u.hero.id===193&&s.arcYaw!=null){
    const others=meleeNeighbors(g,s,origin).filter(e=>!g.concealed(e,h.team))
    if(primary)power=isolatedPower(s,others)
    else{
      if(!others.includes(h))return
      let charge=u.critCharge
      for(const e of others){
        const hit=arcPower(s,e,at,charge)
        if(e===h){power=hit.damage;break}
        charge=hit.charge
      }
    }
  }
  const pure=u.hero.id===123&&u.enchant>at
  const mark=h.dagger
  const stun=mark?.owner===u&&mark.life===u.life&&mark.until>at&&!mark.triggered
  add({at,u,power,source:s,melee:true,secondary,pure,stun,silence:s.valiant,requiresContact:true})
}

function flurryThreat(g,u,h,f,add){
  const bodies=inStrip(g,u,u,f.v,f.form).filter(e=>!g.concealed(e,h.team))
  if(!bodies.includes(h))return
  let charge=u.critCharge
  for(const [j,pass] of f.windows.entries()){
    const at=impactTime(g.time,pass.at-g.time)
    if(at+1e-8>=pass.end&&pass.at<=g.time)continue
    for(const target of bodies){
      if(pass.seen.has(target))continue
      const step=criticalStep(u,target,charge)
      charge=step.charge
      if(target!==h)continue
      const power=spearPower(u,h,f.n,j)*(step.critical?criticalMultiplier(u):1)
      add({u,at,power,source:pass,melee:true})
    }
  }
}

// These attacks stay on the actor until their own contact event. A
// Tempest strike only joins the shot list on its final simulation tick.
export function pendingMelee(g,h,add){
  for(const u of g.heroes){
    if(u.team===h.team||!u.hp||u.retired)continue
    if(u.hero.id===538){
      const f=pendingFlurry(u,g.time)
      if(f&&!g.concealed(u,h.team))flurryThreat(g,u,h,f,add)
    }
    const dash=u.tempestDash
    if(dash?.shot&&dash.life===u.life&&u.action==='Spell2_1')swingThreat(g,h,dash.shot,add)
    const motion=u.dianMotion,cleave=motion?.cleave
    if(cleave&&!motion.lostTarget&&motion.life===u.life&&dist(cleave.center,h)<=cleaveRadius+1e-8){
      const {shot}=cleave,v=shot.v
      if(v.hp&&v.life===shot.life&&!g.concealed(u,h.team)&&!g.concealed(v,u.team)&&!g.concealed(v,h.team))
        add({at:impactTime(g.time,cleave.at-g.time),u,power:shot.damage,source:shot,melee:true})
    }
    const a=u.thunderWindup
    if(!a?.melee||!a.v.hp||a.life!==a.v.life||u.stun>g.time||u.action!==a.action||
      dist(u,a.v)>punchReach(a.enhanced)||g.concealed(u,h.team)||g.concealed(a.v,u.team)||g.concealed(a.v,h.team))continue
    const secondary=a.v!==h
    if(secondary){
      let inside=false
      punchSweep(g,u,a.v,{x:Math.sin(a.yaw),y:Math.cos(a.yaw)},a.enhanced,e=>{if(e===h)inside=true})
      if(!inside)continue
    }
    const at=impactTime(g.time,a.at-g.time)
    if(a.enhanced)add({at,u,power:enhancedDamage(u),magic:true,source:a,melee:true,secondary})
    add({at,u,power:a.power,source:a,melee:true,secondary})
  }
}
