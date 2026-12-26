import {advanceTime} from './match-clock.js'

export const maxLevel=15
export const autoSkillDelay=6
export const skillDeadline=now=>advanceTime(now,autoSkillDelay)

export function autoSkills(settings,id){
  const local=settings.autoByHero?.[id]
  return typeof local==='boolean'?local:settings.auto!==false
}

// Preserve the three-wave opening. Scale the remaining measured level
// costs by the same 400/448 ratio as the first ultimate, to the nearest 5.
const costs=[0,140,170,400,...[531,621,673,772,901,1027,1179,1325,1504,1683,1885]
  .map(x=>5*Math.round(x*80/448))]
export const xpNeeded=level=>costs[level]??Infinity

// Integrate the successive rate increases across any step or replay seek.
export function passiveXP(start,end){
  const span=at=>Math.max(0,end-Math.max(at,start))
  return span(30)*1.9+span(60)*1.1+span(240)*1.05+span(420)+span(600)*.53+span(780)*1.045
}

export const maxRank=(level,i)=>i===2?Math.min(3,Math.floor(level/4)):Math.min(6,Math.ceil(level/2))

// The saved order controls recommendations. Manual upgrades are available
// as soon as both the level requirement and a spare point are satisfied.
export function rankLevel(i,rank){
  for(let level=1;level<=maxLevel;level++)if(maxRank(level,i)>=rank)return level
  return null
}

export function learnLevel(p,i){
  const level=Math.max(p.level+(p.points?0:1),rankLevel(i,1))
  return level<=maxLevel?level:null
}

export function learnHint(p,i){
  const level=learnLevel(p,i)
  if(level==null)return 'No skill points'
  if(level===p.level)return 'Available'
  let xp=-p.xp
  for(let n=p.level;n<level;n++)xp+=xpNeeded(n)
  return 'Learn at Lv. '+level+' · '+Math.max(0,Math.ceil(xp))+' XP left'
}

// Replay the planned prefix, counting manual choices against the earliest
// matching rank. Fill the first missing legal rank before following later picks.
export function nextSkill(ranks,level,order){
  const needed=[0,0,0]
  for(const i of order){
    if(++needed[i]>ranks[i]&&ranks[i]<maxRank(level,i))return i
  }
  return [2,0,1].find(i=>ranks[i]<maxRank(level,i))
}

export function completeOrder(prefix=[],preferred=0){
  const ranks=[0,0,0],order=[]
  for(let level=1;level<=maxLevel;level++){
    const i=[prefix[level-1],2,preferred,1-preferred].find(i=>
      Number.isInteger(i)&&i>=0&&i<=2&&ranks[i]<maxRank(level,i))
    ranks[i]++
    order.push(i)
  }
  return order
}

export const defaultOrder=Object.freeze(completeOrder())
export function validOrder(saved){
  if(Array.isArray(saved)&&saved.length===maxLevel){
    const order=completeOrder(saved)
    return order.every((skill,i)=>skill===saved[i])
  }
  return false
}

// The published first unlock and the skill prioritized after level 2
// are separate decisions. Garuda, Kaizer and Luban switch priorities.
const openSecond=new Set([105,112,117,129,166,167,169,193])
const maxSecond=new Set([105,110,117,129,166,167,169])
export function skillOrder(hero,settings){
  const saved=settings?.orders?.[hero.id]
  if(validOrder(saved))return saved.slice()
  // A jungle Cai Yan needs Earworm to clear the first camp.
  const damageFirst=hero.id===184&&hero.lane==='Jungle'
  const first=Number(damageFirst||openSecond.has(hero.id))
  return completeOrder([first],Number(damageFirst||maxSecond.has(hero.id)))
}

// Bot loadouts are independent of the player's saved orders.
export const botOrder=skillOrder

export function botPreview(hero,loadouts){
  return {...loadouts,orders:{[hero.id]:botOrder(hero,loadouts)}}
}
