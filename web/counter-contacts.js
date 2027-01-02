import {sameUnit} from './unit.js'
import {wildfireFactor} from './ying-stats.js'
import {nearbyEnemies} from './chain-target.js'
import {reignChain,reignContact} from './reign.js'
import {reignDamage} from './river-rewards.js'
import {homingStep} from './ranged.js'
import {barrageReady,barrageRounds} from './luban.js'
import {steerBefore} from './ground-danger.js'
import {canSweep,swingPlan} from './swing-preview.js'
import {criticalStep,criticalMultiplier} from './attack-limits.js'
import {spearPower} from './ying.js'
import {meleeHits} from './counter-melee.js'
import {attackContacts,piercing,weaponContact} from './attack-contacts.js'
import {counterWitnessed} from './countersiege.js'
import {sunpoolActive,sunpoolPower,sunpoolTarget} from './daybreak.js'
import {canVolley,volleyFan,volleyAim,volleyRelease} from './hou-yi.js'
import {gainTempest,tempestStacks} from './item-effects.js'
import {attackRate} from './attack-speed.js'
import {maxStrideSpeed} from './stride.js'
import {advanceTime,tickRate,impactTime} from './match-clock.js'
import {rangedTimes} from './ranged-preview.js'
import {recallTick} from './wukong.js'
import {volleyImpact} from './ranged.js'
import {attackParts,basicBlocked,strike,basePower,adjustedDamage} from './strikes.js'
import {slingMark} from './contact-control.js'
import {projectSequence} from './team-aid.js'
import {defenseMultiplier} from './mitigation.js'
import {bossMultiplier} from './river-rewards.js'
import {frozenBonus} from './common.js'
import {frostscarRadius,sparkDeadline,sparkHop,weaponDamage} from './weapons.js'
import {chargeLanding} from './arthur.js'
import {dianPoint} from './dian-motion.js'
import {cleaveMotion} from './dian-wei.js'

export function contactOrigin(g,u,v,impact){
  const t=g.time
  if(u.hero.id===112&&barrageReady(u,t)&&barrageRounds(g,u)===1)return steerBefore(g,u,impact)
  if(u.empowered>t&&u.hero.id===129)return dianPoint(cleaveMotion(u,v,t),impact)
  if(u.charge>t)return chargeLanding(u,v)
  return u
}

// Skip geometry and damage work for ordinary single-target attacks.
export const spreadsWithoutContact=(u,t)=>canSweep(u)||piercing(u,t)||canVolley(u,t)
export const spreadsOnHit=(u,t)=>u.reign>t||sunpoolActive(u,t)||u.master?.scar&&u.master.until>t||
  u.sparks===2&&u.weapons?.has(1135)
export const canSpread=(u,t)=>spreadsWithoutContact(u,t)||spreadsOnHit(u,t)

function splashes(g,u,contact,tempest,add,include,forecast){
  const {target:v,at:[at]}=contact
  const {scar,chain}=weaponDamage(u,v,at)
  function extra(target,power,source,magic=false){
    if(target&&include(target)&&!g.concealed(target,u.team))
      add(target,{u,at,power,secondary:true,magic,tempest,source})
  }
  if(scar)for(const e of nearbyEnemies(g,u,v,frostscarRadius,at,forecast))if(e!==v)extra(e,scar,'Frostscar')
  if(sunpoolActive(u,at)){
    const margin=forecast?.point?maxStrideSpeed*(at-forecast.observedAt):0
    extra(sunpoolTarget(g,u,v,at,undefined,forecast?.point,margin),sunpoolPower(u),'Sunpool')
  }
  if(chain){
    const seen=new Set([v]),end=sparkDeadline(at)
    let from=v,time=at
    for(;;){
      const hop=sparkHop(g,u,from,seen,time,forecast)
      if(!hop)break
      from=hop.v
      seen.add(from)
      // The lock survives leaving the search circle. Pursue the new
      // position before choosing another victim or testing reflection.
      do{
        time=advanceTime(time,1/tickRate)
        if(time>end||from.untargetableUntil>time)return
      }while(!homingStep(hop,forecast?.point?.(from,time)??from,time))
      if(include(from))add(from,{u,at:time,power:chain,secondary:true,magic:true,tempest,source:'Spark'})
    }
  }
}

function farmDamage(g,v,hit,hp){
  const {u,at,magic,secondary,tempest}=hit
  if(v.invulnerable>at||!magic&&v.immune>at)return 0
  const scene={time:at,paths:g.paths,defenses:g.defenses,heroes:g.heroes}
  const power=hit.power*bossMultiplier(u,v,at)*(hit.wildfire?wildfireFactor(hp,v.max):1)
  return hit.pure?power:(adjustedDamage(scene,u,v,power,hp,tempest)+frozenBonus(u,v,at))*
    defenseMultiplier(u,v,at,magic,secondary)
}

// Minions and monsters cannot reflect. Their health still limits how
// much lifesteal can save the attacker from an indirect return.
export function farmHits(g,v,hits){
  let hp=v.hp
  const events=[]
  for(const hit of hits){
    const damage=farmDamage(g,v,hit,hp)
    if(!damage)continue
    const hpLoss=Math.min(damage,hp)
    hp-=hpLoss
    events.push({hit,damage,hpLoss,hp})
    if(!hp)break
  }
  return events
}

// Project contacts before shield absorption. A hit can draw tower
// fire even if a shield prevents it from returning any damage.
export function attackHits(g,u,v,d,include,forecast){
  const t=g.time
  const plan=canSweep(u)&&swingPlan(u,forecast?.aim??v,t)
  const contacts=forecast?.contacts??(plan?meleeHits(g,u,v,d,plan,forecast):attackContacts(g,u,v,d))
  return resolveHits(g,u,v,plan,contacts,include,forecast)
}

// Project just the passes seen so far. Only a physical payment from
// Zhaojun's own shield can slow the next step, even with stacked shields.
export function spearChills(g,u,v,plan,contacts,target,at){
  const {targets}=resolveHits(g,u,v,plan,contacts,()=>false)
  const hits=targets.get(target)
  return hits&&projectSequence(g,target,hits,target,u.team).some(e=>e.hit.at===at&&e.chills)
}

function resolveHits(g,u,v,plan,contacts,include,forecast){
  const t=g.time,targets=new Map()
  const roll=weaponContact(g,u,contacts)
  // The cooldown may finish between two hits of the same attack. Keep
  // the first eligible primary across all victims, including lethal hits.
  let trigger
  const reign=u.reign>t&&u.reignQueued!==u.life
  const add=(target,hit)=>{
    if(target.teleportGuards||g.practice?.guard.has(target))return
    if(!targets.has(target))targets.set(target,[])
    targets.get(target).push(hit)
  }
  let tempest=tempestStacks(u,contacts[0]?.at[0]??t)
  // Spear passes visit the group in contact order across separate calls.
  const spear=plan?.kind==='spear'?{remaining:new Map(),charge:u.critCharge}:null
  // A feather can meet a new target after a primary effect comes ready.
  const shared=spear||u.hero.id===110?{}:null
  for(const contact of contacts){
    const {target,at:times}=contact
    if(target.kind==='tower'||target.kind==='base')continue
    const source=plan?contact.source:target===v?undefined:u.hero.id===110?'Feathers':'Strafe'
    let at=times[0]
    if(contact.secondary){
      const hit={u,at,tempest,source,secondary:true,power:contact.power,magic:contact.magic}
      if(contact.position)hit.position=contact.position
      if(contact.bonus)add(target,{...hit,magic:true,power:contact.bonus})
      add(target,hit)
      continue
    }
    if(contact.slam&&target.shroud>at)continue
    // The first pass can kill a soldier. Skip its later turns before
    // spending another critical step or an item that just came ready.
    let powerOverride=contact.power,spent
    if(spear){
      if(spear.remaining.get(target)<=0)continue
      const step=criticalStep(u,target,spear.charge)
      spear.charge=step.charge
      // Wildfire applies the missing-health factor during mitigation.
      powerOverride=spearPower(u,target,contact.n,contact.pass,target.max)*(step.critical?criticalMultiplier(u):1)
    }
    if(shared&&!basicBlocked(u,target,at)&&!g.practice?.guard.has(target))spent=shared
    attackParts(g,u,target,target.hp,(power,magic,secondary,pure,part,queuedAt)=>{
      if(!power)return
      if(part&&u.hero.id===123)pure=u.enchant>at
      const hit={at:queuedAt??at,u,power,magic,secondary,pure,part,tempest,source,melee:part==='basic'&&!u.hero.ranged}
      if(hit.melee&&target.dagger&&!secondary){
        // A tap forecast can move a temporary copy of the attacker.
        // Check the original owner, without spending the live mark.
        const owner=target.dagger.owner
        if(owner&&sameUnit(owner,u)&&slingMark(owner,target,hit.at)){
          hit.stun=true
          hit.slingHeal=target.dagger.heal
        }
      }
      if(contact.position)hit.position=contact.position
      if(contact.attackPoint)hit.attackPoint=contact.attackPoint
      if(part&&plan){
        hit.groupDrain=contact.groupDrain
        if(contact.n===2)hit.spearPass=contact.pass
        if(contact.n===3)hit.wildfire=true
        if(contact.slam)hit.stun=true
      }
      if(reign&&!secondary&&(!trigger||at<trigger.at)&&reignContact(u,at)&&
         !g.practice?.guard.has(target)&&!target.teleportGuards&&!(target.invulnerable>at)&&
         (magic||pure||!(target.immune>at)))trigger={at,target,tempest}
      add(target,hit)
      if(spent&&!target.hero){
        const hp=spear?.remaining.get(target)??target.hp
        const remaining=hp-farmDamage(g,target,hit,hp)
        spear?.remaining.set(target,remaining)
        return remaining>0
      }
    },i=>{
      at=times[i]
      return at!=null
    },()=>{tempest=gainTempest(tempest)},{
      weapon:contact===roll,powerOverride,timeAt:i=>times[i],spent
    })
    if(contact===roll&&spreadsOnHit(u,t))splashes(g,u,contact,tempest,add,include,forecast)
  }
  if(canVolley(u,t)){
    const {arrows}=strike(g,u,v,basePower(u,t))
    // The swing aims at windup. Each copy starts homing from that
    // facing after the sector picks its targets on the release tick.
    const point=forecast?.point
    const aim=point&&t>forecast.observedAt?point(v,t):v
    const release=volleyRelease(t,attackRate(u,t))
    const margin=point?maxStrideSpeed*(release-forecast.observedAt):0
    for(const target of volleyFan(g,u,volleyAim(u,v,t,aim),undefined,release,point,margin)){
      if(!target.hero||!include(target))continue
      const at=point?rangedTimes(g,u,target,t,aim,target.nimbus?recallTick(target,t):t+2,point,true)[0]:
        impactTime(t,volleyImpact(u,v,target,attackRate(u,t)))
      if(at==null)continue
      const stacksAtHit=at<(contacts[0]?.at[0]??Infinity)?tempestStacks(u,t):tempest
      for(const arrow of arrows)add(target,{u,at,power:arrow.damage/2,secondary:true,source:'Volley',tempest:stacksAtHit})
    }
  }
  if(trigger){
    const at=advanceTime(trigger.at,1/tickRate)
    reignChain(g,u,trigger.target,at,(from,target)=>{
      if(targets.has(target)||include(target))add(target,{u,at,magic:true,secondary:true,
        power:reignDamage(u,target.hero),tempest:trigger.tempest,source:'Reign'})
    },forecast,true)
  }
  return {targets,plan}
}

// Resolve each victim's shields and remaining health independently, even
// when a weapon hit and a copied arrow land on the same enemy. Merge the
// results by time before applying recovery or spending the shooter's shields.
export function counterContacts(g,u,v,d,forecast,observedAt=g.time){
  const reflecting=e=>e.counterUntil>observedAt
  const {targets,plan}=attackHits(g,u,v,d,reflecting,forecast)
  if(!Array.from(targets.keys()).some(reflecting))return []
  const contactsByTime=[]
  for(const [target,hits] of targets){
    const until=!reflecting(target)?0:counterWitnessed(target,u.team)?target.counterUntil:Infinity
    // A ram can start generating Spirit on the very tick of a tap.
    // Count the passive tick between that contact and the next swing.
    const spirit=target===v&&(forecast?.spirit??forecast?.spiritAt?.(Math.max(...hits.map(hit=>hit.at))))
    if(spirit)hits.unshift(...spirit)
    // Shields can refresh after the tap tick, before the first impact.
    const clock=forecast?.clock??g
    let events=target.hero?projectSequence(clock,target,hits):farmHits(g,target,hits)
    if(target.hero?.id===105&&reflecting(target)&&events.length>1){
      // Each successful return earns Spirit on the next tick. Same-tick
      // shafts share mitigation, but a later bolt can meet a tougher target.
      const last=events.at(-1).hit.at,returns=[]
      for(const {hit,hpLoss} of events){
        const at=advanceTime(hit.at,1/tickRate)
        if(hpLoss&&hit.at<until&&at<=last&&!(u.invulnerable>at||u.untargetableUntil>at))
          returns.push({u:target,at,spiritContact:true})
      }
      if(returns.length)events=projectSequence(clock,target,[...returns,...hits])
    }
    for(const event of events){
      if(!event.damage)continue
      event.target=target
      event.origin=event.hit.attackPoint??plan?.origin
      event.reflect=event.hit.at<until
      contactsByTime.push(event)
    }
  }
  return contactsByTime.sort((a,b)=>a.hit.at-b.hit.at)
}
