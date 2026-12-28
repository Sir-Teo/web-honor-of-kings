import {criticalMultiplier,criticalStep} from './attack-limits.js'
import {basePower,strike} from './strikes.js'
import {arcPower,isolatedPower} from './melee.js'
import {structure} from './melee-area.js'
import {movingSwing,swingConnects,swingTargets,thunderHits} from './swing-preview.js'
import {cleaveHits} from './cleave-preview.js'
import {enhancedDamage} from './devara.js'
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
  const ticks=laneContacts(g,u,forecast?.aim??v,d)?.at
  if(!ticks)return []
  const at=advanceTime(t,ticks[0]/tickRate)
  if(kind==='thunder'){
    const main=forecast?forecast.main:at
    const extra=thunderHits(g,u,v,plan,undefined,forecast).map(hit=>({...hit,secondary:true,
      power:hit.magic ? .75*enhancedDamage(u) : .5*basePower(u,t)}))
    return main==null?extra:[{target:v,at:[main]},...extra]
  }
  const swing=kind==='arc'||kind==='hammer'
  if(swing&&g.player===u)plan=movingSwing(g,u,plan,at)
  const point=(swing||kind==='punch'||kind==='slam')&&forecast?.point
  if(swing&&!swingConnects(plan,plan.origin??u,point?point(v,at):v))return []
  const group=swingTargets(g,u,v,plan,undefined,point&&(e=>point(e,at)))
  if(kind==='spear')return spearHits(g,u,v,group,plan,ticks)
  if(kind==='slam')return group.map(target=>({target,at:[at],slam:true,
    source:target===v?undefined:'Overcharge'}))
  const primary={target:v,at:[at]},others=group.filter(e=>e!==v)
  // Kaizer's isolation multiplier depends on the group at contact,
  // even though the primary's critical step is spent at windup.
  if(point&&u.hero.id===193){
    const shot=strike(g,u,v,basePower(u,t))
    primary.power=isolatedPower({...shot,critMultiplier:criticalMultiplier(u)},others)
  }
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
  return hits
}
