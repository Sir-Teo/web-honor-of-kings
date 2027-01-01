import {buildMovePoints} from './movement.js'
import {vanguardHeal} from './arthur.js'
import {burnPerStack} from './angela.js'
import {bowSpeed,chaseBonus} from './attack-speed.js'
import {spiritRecovery} from './lian-po.js'
import {spearShield,spearHeal,spearPower} from './ying.js'
import {boltPower,boltSlow} from './traits.js'
import {staffBonus,staffCritical} from './wukong.js'
import {breezeSpeed} from './xiao-qiao.js'
import {reductionPerStack,captivatePenalty} from './daji.js'
import {stacks} from './hou-yi.js'
import {iceCapacity,iceBurstPower} from './zhaojun.js'
import {basicRecovery} from './lu-bu.js'
import {barrageBase,barragePower,barrageRatio} from './luban.js'
import {repairAmount} from './liu-shan.js'
import {earthShield} from './wuyan.js'
import {ragePerStack,rageAttack} from './dian-wei.js'
import {hymnHeal,hymnBoost} from './cai-yan.js'
import {hourglassSpeed} from './sun-bin.js'
import {armorAttack,isolatedMultiplier} from './kaizer.js'
import {featherPower} from './garuda.js'
import {enhancedDamage,enhancedHeal,waveDamage,wavePhysical} from './devara.js'
import {recoveryRate} from './kits.js'

const percent=n=>+(100*n).toFixed(2)+'%'
const round=Math.round

export function spearValues(u,t=0){
  return {
    shield:round(spearShield(u)),
    heal:round(spearHeal(u)*recoveryRate(u,t)),
    finalHeal:round(spearHeal(u,2)*recoveryRate(u,t)),
    wildfire:round(spearPower(u,{hp:1,max:1},3,0))
  }
}

// Show the contribution of each passive separately from the final stat.
// Captivate stores the caster's reduction on the target at impact.
export function stackReadout(u,t,key){
  if(key==='captivated'&&captivatePenalty(u,t))
    return u.stacksMagic+'/3 · −'+captivatePenalty(u,t)+' magic defense'
  if(key==='rage'&&u.rageEnd>t)
    return u.rage+'/6 · +'+rageAttack(u,t)+' physical attack'
  if(key==='shot'&&stacks(u,t))
    return u.chastise+'/3 · +'+percent(u.chastise*bowSpeed(u))+' attack speed'
}

// These values describe one trigger before target defenses and on-hit effects.
// When called from Pause use the player's current buffs and healing modifiers.
export function passiveDetails(u,t=0){
  const heal=n=>round(n*recoveryRate(u,t))+' HP'
  switch(u.hero.id){
    case 166:return heal(vanguardHeal(u,t))+' every 2s'
    case 142:return '+'+round(burnPerStack(u))+' damage per Burning stack'
    case 169:return '+'+percent(bowSpeed(u))+' attack speed per stack'
    case 105:return heal(spiritRecovery(u))+' per 10 Battle Spirit'
    case 538:{
      const {shield,heal,finalHeal,wildfire}=spearValues(u,t)
      return `${shield} shield at 1 stack · ${heal} / ${heal} / ${finalHeal} HP at 2 stacks · ${wildfire} damage at 3 stacks vs. full HP`
    }
    case 174:return round(boltPower(u))+' bonus bolt damage · '+percent(boltSlow(u))+' slow'
    case 167:{
      const normal=u.atk+staffBonus(u)
      return round(normal)+' empowered damage · '+round(normal*staffCritical(u))+' critical'
    }
    case 106:return round(buildMovePoints(u,breezeSpeed-1))+' movement speed before slows'
    case 109:return '−'+reductionPerStack(u)+' magic defense per stack'
    case 152:return Math.ceil(iceCapacity(u))+' shield · '+round(iceBurstPower(u))+' burst damage'
    case 123:return heal(basicRecovery(u))+' per enchanted attack'
    case 112:return barrageBase(u)+' + '+percent(barrageRatio(u))+' of hero max HP · '+round(barragePower(u))+' vs. minions and monsters per shot'
    case 114:return heal(repairAmount(u))+' per skill hit on a structure'
    case 117:return round(earthShield(u))+' shield every 3s'
    case 153:return '+'+percent(chaseBonus(u))+' speed toward visible enemies'
    case 129:return '+'+ragePerStack(u)+' attack per Rage stack'
    case 184:return heal(hymnHeal(u))+' per pulse · +'+percent(hymnBoost(u))+' initial speed'
    case 118:return '+'+round(hourglassSpeed(u))+' movement speed'
    case 193:return round((u.atk+armorAttack(u,t))*isolatedMultiplier)+' damage on an isolated basic hit'
    case 110:return round(featherPower(u,u.atk))+' magic damage per basic hit'
    case 537:return (u.resolve||0)+'/6 Resolve · '+round(enhancedDamage(u))+' bonus magic damage · '+heal(enhancedHeal(u))+' restored'+
      ' · Wave deals '+round(wavePhysical(u.atk))+' physical + '+round(waveDamage(u))+' magic damage'
  }
}
