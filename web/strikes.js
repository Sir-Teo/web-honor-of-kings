import {riverActions} from './assets/river-actions.js'
import {reignContact} from './reign.js'
import {reignDamage} from './river-rewards.js'
import {jungleDamageEnd} from './farming.js'
import {skyReduction,maimUntil,maimReduction} from './sky.js'
import {invading,junglePenalty} from './jungle-guard.js'
import {wildfireFactor,wildfireGuard} from './ying-stats.js'
import {starReduction} from './starburn.js'
import {dragonDamage,tempestBonus,tempestStacks,gainTempest,frostbiteDamage} from './item-effects.js'
import {hasWeaponEffects,weaponDamage} from './weapons.js'
import {fearless} from './defense-items.js'
import {boltPower} from './traits.js'
import {chargeDamage} from './arthur.js'
import {enhancedDamage,inPunchRange} from './devara.js'
import {rageAttack,dianDamage} from './dian-wei.js'
import {featherPower,featherDamage} from './garuda.js'
import {tripleShot,stacks,volleyPower} from './hou-yi.js'
import {armorAttack,isolatedMultiplier,bladeDashBonus,tempestNeighbors} from './kaizer.js'
import {heavyDamage} from './lian-po.js'
import {mechDamage} from './liu-shan.js'
import {barrageReady,barrageRounds,barragePower,barrageBase,barrageRatio} from './luban.js'
import {onPath,pathReduction} from './shadow.js'
import {besideTarget,structure} from './melee-area.js'
import {staffMark,staffBonus} from './wukong.js'
import {criticalStep,criticalMultiplier} from './attack-limits.js'
export {criticalRate,criticalDamage,criticalMultiplier} from './attack-limits.js'
import {hammerDamage} from './wuyan.js'
import {spearCount,spearHits,spearPower} from './ying.js'
import {iciclePower,iciclesReady} from './zhaojun.js'
import {frozenBonus} from './common.js'
import {frozenBreathDamage,echoDamage} from './magic-items.js'
import {defenseMultiplier} from './mitigation.js'
import {advanceTime,tickRate} from './match-clock.js'

// Inspect the next attack without rolling a crit, advancing a passive or
// consuming a buff. Additional weapon effects require a landed hit first.
export function basicBlocked(u,v,t){
  return v.invulnerable>t||!!v.teleportGuards||windsBlocksBasic(u,v,t)
}

export function windsBlocksBasic(u,v,t){
  if(!(v.immune>t))return false
  const id=u.hero?.id
  return !(id===110||id===152&&iciclesReady(u,t)||id===537&&u.thunderHit>t&&!structure(v)||
    id===123&&u.enchant>t&&!structure(v))
}

export const magicSkill=(hero,i)=>hero.role==='Mage'||hero.role==='Support'||
  hero.id===537||hero.id===169&&i===1

export const basePower=(u,t)=>u.atk+armorAttack(u,t)+rageAttack(u,t)

// Resolve damage before consuming marks, attack counters, or skill buffs.
// Reading a health bar must not advance the next attack.
export function strike(g,u,v,power){
  const t=g.time,id=u.hero.id,building=structure(v)
  // Valiant Charge replaces the attack with fixed skill damage. Keep the
  // critical meter for the next attack that can actually use it.
  if(u.charge>t)return {power:chargeDamage(u),critical:false,hammer:0,charge:u.critCharge||0}
  if(id===105&&!building)power+=heavyDamage(u)
  if(id===129&&u.empowered>t)power+=dianDamage(u,0,t)
  let isolated=false
  if(id===193){
    if(u.empowered>t)power+=bladeDashBonus(u.ranks[1]-1,(u.bonus?.attack||0)+armorAttack(u,t))
    if(!building)isolated=u.empowered>t?!tempestNeighbors(g,u,v).length:!besideTarget(g,u,v).length
  }
  const hammer=u.hammer>t&&!building?hammerDamage(u,0):0
  power+=hammer
  if(id===169){
    if(u.multi>t)power=volleyPower(u.ranks[0]-1,power)
    if(stacks(u,t)===3)return tripleShot(u,v,power)
  }
  const swingPower=power+(id===167&&u.empowered>t?staffBonus(u):0)
  if(isolated)power*=isolatedMultiplier
  const {charge,critical}=criticalStep(u,v)
  if(id===167)power=swingPower
  if(critical)power*=criticalMultiplier(u)
  return {power,critical,hammer,charge,swingPower}
}

export function adjustedDamage(g,u,v,damage,hp=v.hp,tempest,point){
  const t=g.time
  if(u.kind==='minion'&&v.kind==='minion'&&!u.vanguard&&!v.vanguard)
    damage*=(u.siege?1.5:1.2)*(u.earlyWave?1.1:1)
  if(u.buff&&v.jungle)damage*=.75
  if(u.jungle&&v.kind==='minion'&&t<jungleDamageEnd)damage*=.75
  if(u.weapons?.has(1138)&&hp<v.max*.5)damage*=1.3
  damage*=1+tempestBonus(u,t,tempest)
  damage*=1+fearless(u,t)
  if(u.enlightenment)damage*=1+u.enlightenment
  if(v.enlightenment)damage*=1-v.enlightenment
  if(u.rageUntil>t)damage*=1.1
  if(u.weakenedUntil>t)damage*=1-u.weakness
  if(invading(u,t,point))damage*=1-junglePenalty
  if(u.pitWeakness>t)damage*=1-riverActions.weakness.reduction
  if(v.skyUntil>t)damage*=1-skyReduction(v.dome)/100
  if(maimUntil(v,u)>t)damage*=1-maimReduction/100
  if(v.guardUntil>t)damage*=.8
  if(v.wildUntil>t)damage*=1-wildfireGuard(v)
  if(v.starGuard>t)damage*=1-starReduction(v.ranks[2])
  if(onPath(g,v))damage*=1-pathReduction
  return damage
}

// A soldier removed by an earlier spell hit cannot intercept another
// pass. Evaluate its resistance and the caster's bonuses at contact.
export function minionSpellDamage(g,u,m,power,at,magic,hp=m.hp,point,bonus=0){
  return (adjustedDamage({time:at,paths:g.paths},u,m,power,hp,undefined,point)+bonus)*defenseMultiplier(u,m,at,magic)
}
export function minionMagicDamage(g,u,m,power,at,hp=m.hp,point){
  return minionSpellDamage(g,u,m,power,at,true,hp,point)
}

// Estimate a complete attack on a stationary lane minion. Exclude delayed
// burns, random follow-up bolts, and damage from attacks already in flight.
export function lastHitDamage(g,v,u=g.player,hp=v.hp){
  return forecastDamage(g,v,u,hp).damage
}

// Incoming damage is indexed by contact, not by damage component. Keep
// the first strike's item procs together. A later allied shot can lower
// the next HP threshold, steal the kill, or arrive after our lethal hit.
export function forecastDamage(g,v,u,hp,{between,defender=v,at,delay=0,hits,spent}={}){
  const t=g.time
  if(!u.hp||hp<=0||v.team===u.team||v.kind!=='minion'||v.invulnerable>t||g.winner!==null)return {hp,damage:0}
  // Keep a local running balance. The first contact can put the target
  // below half HP for Siege Breaker and add a Tempest stack before the
  // weapon damage or remaining hits. Never modify a live unit to preview.
  const timeAt=i=>at?advanceTime(t,(at[i]+delay)/tickRate):t
  let time=timeAt(0),damage=0,tempest=tempestStacks(u,time),finish
  // Shared swings know which victim triggered the one chain. Direct
  // attacks instead use the first eligible primary at the projected time.
  let bolt=hits?.find(h=>h.source==='Reign')?.at,discharged=false
  function apply(power,magic,secondary,pure,part,queuedAt){
    if(!power)return
    const contact=queuedAt??time
    if(!hits&&!secondary&&!bolt&&!discharged&&u.reign>contact&&(pure||magic||!(v.immune>contact)))
      bolt=reignContact(u,contact)
    if(pure)damage+=power
    else{
      const adjusted=adjustedDamage({time:contact,paths:g.paths},u,v,power,hp-damage,tempest)
      // Captivate and Prison can expire between consecutive icicles.
      damage+=(adjusted+frozenBonus(u,defender,contact))*defenseMultiplier(u,defender,contact,magic,secondary)
    }
    if(damage>=hp)finish??=contact
  }
  function incoming(i,boltAt){
    if(damage>=hp)return false
    if(!between)return true
    // An execute deals exactly the remaining HP. Subtracting it from
    // the original HP first can leave a rounding error and a phantom hit.
    const remaining=hp-damage,loss=between(i,remaining,boltAt)
    if(loss>=remaining){hp=0;return false}
    hp-=loss
    return true
  }
  function discharge(){
    discharged=true
    if(!incoming(0,bolt)||spent?.reign)return
    apply(reignDamage(u,false),true,true,false,undefined,bolt)
  }
  function begin(i){
    if(!hits)time=timeAt(i)
    if(bolt&&!discharged&&bolt<=time)discharge()
    return !between||!i||incoming(i)
  }
  if(hits){
    let pass=0
    for(const hit of hits){
      if(hit.source==='Reign')continue
      if(bolt&&!discharged&&bolt<=hit.at)discharge()
      if((hit.part==='basic'||hit.part==='strafe')&&!begin(pass++))break
      time=hit.at
      tempest=hit.tempest
      const power=hit.wildfire?hit.power*wildfireFactor(hp-damage,v.max):hit.power
      apply(power,hit.magic,hit.secondary,hit.pure)
    }
  }else attackParts(g,u,v,hp,apply,begin,()=>{tempest=gainTempest(tempest)},{timeAt:at?timeAt:undefined,spent})
  if(bolt&&!discharged)discharge()
  return {hp,damage,finish}
}

// Weapon effects land after every shaft of the primary projectile.
// Resolve them separately so each one sees the remaining HP.
export function weaponParts(u,v,t,apply,master){
  const w=weaponDamage(u,v,t,master)
  apply(w.scar,false,true)
  apply(w.physical-w.scar,false,true)
  apply(w.sorcery,true,true)
  apply(w.excalibur,true,true)
  apply(w.spark-w.chain,true,true)
  apply(w.chain,true,true)
}

// Shared by an intended attack and primary shots already in flight.
// Cooldowns are checked at contact, separately from the weapon roll.
export function itemBonuses(u,v,at,spent,follow){
  const pool=v.buff||v.kind==='minion'?'farm':'divine'
  if(!spent[pool]){
    const amount=dragonDamage(u,v,at)
    if(amount){spent[pool]=true;follow(amount,false,pool)}
  }
  if(!spent.frost){
    const physical=frostbiteDamage(u,at)
    const amount=physical||frozenBreathDamage(u,at)
    if(amount){spent.frost=true;follow(amount,!physical,'frost')}
  }
}

// A single contact can deliver several damage components. Keep their
// order identical for last hits and the reflection forecast.
export function attackParts(g,u,v,hp,apply,begin,gain,{weapon=true,powerOverride,timeAt,spent=weapon?{}:null}={}){
  const t=g.time,id=u.hero.id
  // Strafe rolls its weapon once. Devara's enhanced ranged strike
  // bypasses both primary hooks and the on-hit weapon roll.
  const primary=!(id===112&&barrageReady(u,t)||id===537&&u.thunderHit>t&&!structure(v)&&!inPunchRange(u,v,t))
  let contact=0
  const hit=(power,magic=false,secondary=false,arrows)=>{
    const i=contact++
    if(!begin(i))return
    if(secondary)return apply(power,magic,true)
    // A lethal primary still spends the weapon roll. Only survivors
    // can trigger the delayed Frostbite and Dragon’s Rage hits.
    const survived=apply(power,magic,false,id===123&&u.enchant>t,primary?'basic':'strafe')!==false
    if(primary&&u.weapons?.has(1159))gain()
    // A bow burst resolves its three shafts before its single item trigger.
    if(arrows)for(let i=1;i<arrows.length;i++)apply(arrows[i].damage,false,true,false,'shaft')
    const gearTime=timeAt?timeAt(i):t
    if(!i&&weapon&&hasWeaponEffects(u))weaponParts(u,v,gearTime,apply)
    // A weapon roll is shared by the swing. Frostbite and Dragon’s
    // Rage check each primary hit, including later icicles and spears.
    if(!primary||!spent||!survived)return
    // Match.tick drains the queue after Overcharge and close punches
    // but before ordinary projectiles. Other zero-delay item hits
    // therefore resolve one tick after the attack that armed them.
    function follow(power,magic){
      const early=id===114&&u.slam>t||id===537&&inPunchRange(u,v,t)
      const queuedAt=timeAt&&v.kind==='minion'&&!early?advanceTime(gearTime,1/tickRate):undefined
      apply(power,magic,true,undefined,undefined,queuedAt)
    }
    itemBonuses(u,v,gearTime,spent,follow)
    // Overcharge and Storm and Stress also count as skill hits.
    if(!i&&(id===114&&u.slam>t||id===117&&u.hammer>t))follow(echoDamage(u,gearTime),true)
  }
  if(powerOverride!=null)hit(powerOverride)
  else prediction(g,v,u,t,id,hit,apply,hp,timeAt)
}

function prediction(g,v,u,t,id,hit,apply,hp,timeAt){
  if(id===538){
    const n=spearCount(u,t)
    if(n){
      let charge=u.critCharge||0
      for(let i=0;i<spearHits[n];i++){
        const step=criticalStep(u,v,charge)
        charge=step.charge
        hit(spearPower(u,v,n,i,hp)*(step.critical?criticalMultiplier(u):1))
      }
      return
    }
  }
  if(id===114&&u.slam>t)return hit(mechDamage(u,0))
  if(id===112&&barrageReady(u,t)||id===152&&iciclesReady(u,t)){
    const power=id===152?iciclePower(u):v.hero?barrageBase(u)+v.max*barrageRatio(u):barragePower(u)
    const rounds=id===152?3:barrageRounds(g,u)
    for(let i=0;i<rounds;i++)hit(power,id===152)
    return
  }
  const base=basePower(u,t)
  if(id===110)return hit(featherDamage(featherPower(u,base),v),true)
  if(id===537){
    if(structure(v))return hit(base)
    if(u.thunderHit>t)apply(enhancedDamage(u),true,!inPunchRange(u,v,t))
    if(u.thunderHit>t&&!inPunchRange(u,v,t))return hit(base,false,true)
    return hit(base)
  }
  const {power,arrows}=strike(g,u,v,base)
  const mark=id===167?staffMark(u,v,timeAt?.(0)??t):null
  hit(arrows?arrows[0].damage:power+(mark?.damage||0),false,false,arrows)
  if(id===174&&u.nextBolt>t&&!structure(v))hit(boltPower(u),false,true)
}
