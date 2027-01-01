import {punchContacts,thunderInterrupt} from './thunder-preview.js'
import {takeoffTick} from './lu-bu.js'
import {criticalMultiplier,criticalStep} from './attack-limits.js'
import {basePower,strike} from './strikes.js'
import {arcPower,isolatedPower} from './melee.js'
import {spearSweep} from './spear-preview.js'
import {swingContact} from './swing-contact.js'
import {movingSwing,swingTargets,thunderHits} from './swing-preview.js'
import {cleaveHits} from './cleave-preview.js'
import {enhancedDamage,waveDamage,wavePhysical,echoDamage} from './devara.js'
import {laneContacts} from './lane-impact.js'
import {advanceTime,tickRate} from './match-clock.js'

// Model the first contact with each visible body.
export function meleeHits(g,u,v,d,plan,forecast){
  const t=g.time,{kind}=plan
  if(kind==='cleave'){
    const power=strike(g,u,v,basePower(u,t)).power
    return cleaveHits(g,u,v,plan,forecast?.point).map(({target,at})=>({
      target,at:[at],power,source:target===v?undefined:'Cleave'}))
  }
  if(kind==='spear')return spearSweep(g,u,v,plan,forecast).hits
  if(kind==='punch'){
    const hit=punchContacts(g,u,v,plan,forecast)
    if(!hit||hit.interrupted)return []
    const at=[hit.at],power=basePower(u,t),bonus=plan.enhanced?enhancedDamage(u):0
    const contacts=hit.targets.map(target=>({target,at,power,bonus,secondary:true,source:'Punch',
      position:target.halberd?hit.position(target):undefined}))
    if(!hit.lost)contacts.push({target:v,at})
    return contacts
  }
  const ticks=laneContacts(g,u,forecast?.aim??v,d)?.at
  if(!ticks)return []
  const at=advanceTime(t,ticks[0]/tickRate)
  if(kind==='thunder'){
    if(thunderInterrupt(forecast?.clock??g,u,plan))return []
    const main=forecast?forecast.main:at
    const power=basePower(u,t)
    const extra=thunderHits(g,u,v,plan,undefined,forecast,false).map(hit=>({...hit,secondary:true,
      bonus:hit.magic?waveDamage(u):0,magic:false,power:hit.magic?wavePhysical(power):echoDamage(power)}))
    return main==null||main>=takeoffTick(v,g.time)?extra:[{target:v,at:[main]},...extra]
  }
  const swing=kind==='arc'||kind==='hammer'
  if(swing&&g.player===u)plan=movingSwing(g,u,plan,at)
  const point=(swing||kind==='slam')&&forecast?.point
  if(kind==='slam')return swingTargets(g,u,v,plan,undefined,point&&(e=>point(e,at)))
    .map(target=>({target,at:[at],slam:true,source:target===v?undefined:'Overcharge'}))
  const {connects,targets:others,landings}=swingContact(g,u,v,plan,at,forecast)
  if(!connects)return []
  const primary={target:v,at:[at]}
  // Kaizer's isolation multiplier depends on the group at contact,
  // even though the primary's critical step is spent at windup.
  if(u.hero.id===193){
    const shot=strike(g,u,v,basePower(u,t))
    primary.power=isolatedPower({...shot,critMultiplier:criticalMultiplier(u)},others)
  }
  if(!others.length)return [primary]
  // The hammer shockwave precedes the primary without spending its roll.
  if(kind==='hammer'){
    const power=strike(g,u,v,basePower(u,t)).hammer
    return [...others.map(target=>({target,at:[at],power,secondary:true,source:'Hammer',position:landings?.get(target)})),primary]
  }
  // The primary spends its critical step at windup. Extras consume the
  // remaining meter in spawn order using each target's own staff mark.
  const result=strike(g,u,v,basePower(u,t))
  const shot={u,swingPower:result.swingPower,critMultiplier:criticalMultiplier(u)}
  let charge=result.charge
  primary.groupDrain=true
  return [primary,...others.map(target=>{
    const hit=arcPower(shot,target,at,charge)
    charge=hit.charge
    return {target,at:[at],power:hit.damage,groupDrain:true,source:'Swing',position:landings?.get(target)}
  })]
}
