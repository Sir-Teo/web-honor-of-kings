import {criticalStep,criticalMultiplier} from './attack-limits.js'
import {pendingFlurry,spearPower} from './ying.js'
import {inStrip,wildfireSweep} from './ying-timing.js'
import {dist} from './kits.js'
import {blastPoint} from './stride.js'
import {coversStrike,strikeRange} from './strike-shapes.js'
import {enemyDistance,targetable} from './targeting.js'
import {advanceTime,impactTime,tickRate} from './match-clock.js'
import {arcPower,isolatedPower,meleeNeighbors,swingActive,swingInReach} from './melee.js'
import {meleeArea} from './melee-area.js'
import {enhancedDamage,punchReach,punchSweep} from './devara.js'

// A primary lock must survive until contact, even to hit somebody else
// beside it. Use only visible bodies to forecast isolation and crit order.
// Keep the actual target for life checks and attack ownership. A Flash
// preview can supply a different position for contact and vision checks.
export function swingThreat(g,h,s,add,body=h,viewer=h.team,positions){
  const {u,v}=s,t=g.time,primary=h===v
  const lock=primary?body:positions?.lock??v
  if(!primary&&s.arcYaw==null&&!s.hammer)return
  if(s.done||u.retired||u.team===h.team||
    !swingActive(s,t)||!targetable(v,t)||g.concealed(u,viewer)||g.concealed(lock,u.team)||g.concealed(v,viewer))return
  const dash=u.tempestDash
  const origin=dash?.shot===s?dash.to:u.chargeDash?.shot===s?u.chargeDash.to:
    u.staffDash?.target===v?u.staffDash.to:positions?.walk??u
  if(!swingInReach(s,origin,lock)||dash?.shot===s&&dist(origin,lock)>u.range)return
  const at=impactTime(t,s.meleeAt-t)
  let power=s.damage,secondary=false
  if(!primary&&s.hammer){
    if(!meleeArea(g,u,'hammer',s.hammer.yaw).includes(body))return
    power=s.hammer.damage
    secondary=true
  }else if(!primary||u.hero.id===193&&s.arcYaw!=null){
    const others=meleeNeighbors(g,s,origin).filter(e=>e!==lock&&!g.concealed(e,viewer))
    if(primary)power=isolatedPower(s,others)
    else{
      if(!others.includes(body))return
      let charge=u.critCharge
      for(const e of others){
        const hit=arcPower(s,e,at,charge)
        if(e===body){power=hit.damage;break}
        charge=hit.charge
      }
    }
  }
  const pure=u.hero.id===123&&u.enchant>at
  add({at,u,power,source:s,melee:true,secondary,pure,silence:s.valiant,requiresContact:true,attackPoint:origin})
}

function flurryThreat(g,u,h,f,add,body){
  const bodies=inStrip(g,u,u,f.v,f.form).filter(e=>!g.concealed(e,h.team))
  if(!bodies.includes(body))return
  let charge=u.critCharge
  for(const [j,pass] of f.windows.entries()){
    const at=impactTime(g.time,pass.at-g.time)
    if(at+1e-8>=pass.end&&pass.at<=g.time)continue
    for(const target of bodies){
      if(pass.seen.has(target===body?h:target))continue
      const step=criticalStep(u,target,charge)
      charge=step.charge
      if(target!==body)continue
      const power=spearPower(u,h,f.n,j)*(step.critical?criticalMultiplier(u):1)
      add({u,at,power,source:pass,melee:true})
    }
  }
}

// Wildfire rolls critical hits in contact order. A Flash copy occupies
// the same slot as the real hero and shares its one-hit history.
function wildfireThreat(g,u,h,fire,add,body){
  if(fire.seen.has(h)||!fire.origin&&!fire.uninterrupted())return
  const {form,v}=fire
  let at=impactTime(g.time,fire.launch-g.time)
  const origin=fire.origin??blastPoint(g,h,u,at-g.time)
  const area={lo:Math.max(0,fire.previous+form.lo),hi:form.reach,width:form.width}
  if(!coversStrike(area,origin,v,body))return
  const range=strikeRange(area)+1e-8
  const bodies=g.units.filter(e=>e.team!==u.team&&e.hp&&!fire.seen.has(e)&&
    coversStrike(area,origin,v,e)&&!g.concealed(e,h.team))
  let charge=u.critCharge,previous=fire.previous
  for(;;){
    const scan=wildfireSweep(fire,at,previous)
    for(let i=0;i<bodies.length;i++){
      const e=bodies[i]
      if(!e||enemyDistance(u,e,origin,range,at)<0||!coversStrike(scan,origin,v,e))continue
      const step=criticalStep(u,e,charge)
      charge=step.charge
      bodies[i]=null
      if(e!==body)continue
      // Apply missing-health scaling after earlier hits and healing.
      const power=spearPower(u,h,3,0,h.max)*(step.critical?criticalMultiplier(u):1)
      add({u,at,power,source:fire,melee:true,wildfire:true})
      return
    }
    if(scan.hi>=form.reach-1e-8)return
    previous=scan.travel
    at=advanceTime(at,1/tickRate)
  }
}

// These attacks stay on the actor until their own contact event. A
// Tempest strike only joins the shot list on its final simulation tick.
export function pendingMelee(g,h,add,body=h){
  for(const u of g.heroes){
    if(u.team===h.team||!u.hp||u.retired)continue
    if(u.hero.id===538){
      const f=pendingFlurry(u,g.time)
      if(f&&!g.concealed(u,h.team))flurryThreat(g,u,h,f,add,body)
      for(const job of g.queue??[]){
        if(job.u===u&&job.life===u.life&&job.fn?.wildfire&&!g.concealed(u,h.team))
          wildfireThreat(g,u,h,job.fn.wildfire,add,body)
      }
    }
    const dash=u.tempestDash
    if(dash?.shot&&dash.life===u.life&&u.action==='Spell2_1')swingThreat(g,h,dash.shot,add,body)
    const a=u.thunderWindup
    const lock=a?.v===h?body:a?.v
    if(!a?.melee||!a.v.hp||a.life!==a.v.life||u.stun>g.time||u.action!==a.action||
      dist(u,lock)>punchReach(a.enhanced)||g.concealed(u,h.team)||g.concealed(lock,u.team)||g.concealed(a.v,h.team))continue
    const secondary=a.v!==h
    if(secondary){
      let inside=false
      punchSweep(g,u,a.v,{x:Math.sin(a.yaw),y:Math.cos(a.yaw)},a.enhanced,e=>{if(e===body)inside=true})
      if(!inside)continue
    }
    const at=impactTime(g.time,a.at-g.time)
    if(a.enhanced)add({at,u,power:enhancedDamage(u),magic:true,source:a,melee:true,secondary})
    add({at,u,power:a.power,source:a,melee:true,secondary})
  }
}

// Reuse the damage forecast's contact boxes, locks and release ticks.
// Only substitute the hero in area queries. Keep the real team vision
// when checking whether an attacker can be shown.
export function meleeLanding(g,h,point){
  if(!g.shots.some(s=>s.meleeAt!=null&&s.u.team!==h.team)&&
     !g.heroes.some(u=>u.team!==h.team&&(u.tempestDash?.shot||
       u.thunderWindup?.melee||u.hero.id===538&&(pendingFlurry(u,g.time)||
         g.queue?.some(job=>job.u===u&&job.fn?.wildfire)))))return
  function first(scene,body){
    let earliest
    function add(hit){
      const {at}=hit
      if(!(hit.power>0)||h.invulnerable>at||h.untargetableUntil>at||
         !hit.magic&&!hit.pure&&h.immune>at)return
      if(!earliest||at<earliest.at)earliest=hit
    }
    pendingMelee(scene,h,add,body)
    for(const s of g.shots)if(s.meleeAt!=null)swingThreat(scene,h,s,add,body)
    return earliest
  }
  const body=Object.assign(Object.create(h),{x:point.x,y:point.y,recall:0})
  const scene=Object.create(g)
  scene.units=g.units.map(e=>e===h?body:e)
  scene.concealed=g.concealed.bind(g)
  const after=first(scene,body)
  if(after)return {clear:false,at:after.at,label:after.wildfire?'In Wildfire':'In melee reach'}
  const stay=first(g,h)
  if(stay&&(!h.recall||h.recall>=stay.at-1e-8))
    return {clear:true,at:stay.at,label:stay.wildfire?'Clears Wildfire':'Clears melee'}
}
