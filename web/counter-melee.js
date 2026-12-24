import {criticalMultiplier,criticalStep} from './attack-limits.js'
import {basePower,strike} from './strikes.js'
import {arcPower} from './melee.js'
import {structure} from './melee-area.js'
import {swingTargets,thunderHits} from './swing-preview.js'
import {spearPower} from './ying.js'
import {enhancedDamage} from './devara.js'
import {laneContacts} from './lane-impact.js'
import {advanceTime,tickRate} from './match-clock.js'

// Model only the first contact with each visible body. A moving enemy
// can still enter a lingering hitbox after this snapshot.
export function meleeHits(g,u,v,d,plan){
  const t=g.time,{kind}=plan
  const ticks=laneContacts(g,u,v,d)?.at
  if(!ticks)return []
  const at=advanceTime(t,ticks[0]/tickRate)
  if(kind==='thunder'){
    const extra=thunderHits(g,u,v,plan).map(hit=>({...hit,secondary:true,
      power:hit.magic ? .75*enhancedDamage(u) : .5*basePower(u,t)}))
    return [{target:v,at:[at]},...extra]
  }
  const group=swingTargets(g,u,v,plan)
  if(kind==='spear')return spearHits(g,u,v,group,plan,ticks)
  if(kind==='slam'||kind==='cleave'){
    const power=kind==='cleave'?strike(g,u,v,basePower(u,t)).power:undefined
    return group.map(target=>({target,at:[at],power,slam:kind==='slam',
      source:target===v?undefined:kind==='slam'?'Overcharge':'Cleave'}))
  }
  const primary={target:v,at:[at]},others=group.filter(e=>e!==v)
  if(!others.length)return [primary]
  // Both shockwaves happen before the selected target takes damage and
  // neither consumes the weapon roll nor adds a critical step.
  if(kind==='punch'||kind==='hammer'){
    const punch=kind==='punch'
    const power=punch?basePower(u,t):strike(g,u,v,basePower(u,t)).hammer
    const bonus=punch&&u.thunderHit>t?enhancedDamage(u):0
    return [...others.map(target=>({target,at:[at],power,bonus,secondary:true,source:punch?'Punch':'Hammer'})),primary]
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
    return {target,at:[at],power:hit.damage,groupDrain:true,source:'Swing'}
  })]
}

function spearHits(g,u,v,group,plan,ticks){
  const {n,dir}=plan
  const hits=[]
  for(const target of group){
    if(structure(target)&&target!==v)continue
    // Wildfire pierces near to far. For a strip, each pass visits the
    // whole group before the next pass advances the critical meter.
    const along=(target.x-u.x)*dir.x+(target.y-u.y)*dir.y
    const times=n===3?laneContacts(g,u,target,along).at:ticks
    for(const [pass,tick] of times.entries())
      hits.push({target,at:[advanceTime(g.time,tick/tickRate)],pass,n,source:target===v?undefined:'Spear'})
  }
  hits.sort((a,b)=>a.at[0]-b.at[0]||a.pass-b.pass)
  let charge=u.critCharge
  for(const hit of hits){
    const step=criticalStep(u,hit.target,charge)
    charge=step.charge
    // Wildfire checks missing health after earlier weapon procs land.
    hit.power=spearPower(u,hit.target,n,hit.pass,hit.target.max)*(step.critical?criticalMultiplier(u):1)
  }
  return hits
}
