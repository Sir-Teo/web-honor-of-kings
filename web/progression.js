import {heroSkillStats} from './assets/hero-skill-stats.js'

const curves=heroSkillStats.attributes
// Apply growth once for the whole level delta. Attack speed uses millionths
// of a percentage point. MP recovery keeps fractional points between frames.
const gain=(step,n)=>Math.round(step*n/10000)
const hpPerFive=(hero,n)=>hero.regen+gain(curves[hero.id].growth.regen,n)
const mpPerFive=(curve,n)=>curve.base.manaRegen+curve.growth.manaRegen*n/10000

export function attributes(hero,level){
  const curve=curves[hero.id],{base,growth}=curve
  const n=level-1
  return {
    hp:hero.hp+gain(growth.hp,n),
    regen:hpPerFive(hero,n),
    atk:hero.atk+gain(growth.atk,n),
    mana:hero.mana+gain(growth.mana,n),
    manaRegen:mpPerFive(curve,n),
    move:hero.move,
    speed:base.speed+growth.speed*n/1000000,
    armor:base.armor+gain(growth.armor,n),
    resist:base.resist+gain(growth.resist,n)
  }
}

// Permanent recovery per five seconds, before situational bonuses, healing
// penalties and caps. Holy Grail specifically scales with equipped max MP.
export const healthRegen=u=>hpPerFive(u.hero,u.level-1)+(u.bonus?.regen||0)
export const manaRegen=u=>u.maxMana?mpPerFive(curves[u.hero.id],u.level-1)+
  (u.boots===1424?10:0)+(u.magicItems?.has(1226)?u.maxMana*.075:0):0
