import {inCombat} from './match-clock.js'
export const bootNotes={
  1421:'Sanctuary · Take 6–12% less physical damage.',
  1422:'Tough · Shorten control effects by 25%.',
  1423:'Tranquility · Reduce common skill cooldowns by 10–20%.',
  1424:'Magical Mastery · Gain 60–120 magic pierce and recover 10 mana every 5s.',
  1425:'Lightning Recovery · Basic hits heal 20–40 HP for melee or 30–60 for ranged heroes.',
  1426:'Divine Wind · Gain 35–70 movement speed after 5s out of combat.'
}

export const bootScale=u=>1+(u.level-1)/14
export const windBonus=u=>u.boots===1426?35*bootScale(u):0
export const windSpeed=(u,t)=>inCombat(u,t)?0:windBonus(u)
export const controlDuration=(u,t)=>(u.iceArmor?.9:1)*(u.boots===1422?.75:1)*(u.rageUntil>t?.85:1)
