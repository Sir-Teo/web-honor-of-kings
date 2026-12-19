import {dashLanding,travel} from './nav.js'
import {strikePath} from './gao.js'
import {vaultPath} from './wukong.js'
import {chargeLevel} from './ying.js'
import {chargeInRange} from './arthur.js'

// Directional movement only. Targeted leaps, area placement, common spells
// and Ying's second ultimate cast keep their normal targeting rules.
export function directionalDash(u,i,t){
  const id=u.hero.id
  if(i===0)return id===105||id===117||id===166||id===537
  if(i===1)return id===167||id===538
  return i===2&&(id===153||id===538&&!(u.star?.until>t))
}

export function dashGuide(g,u,i,v,manual){
  if(!directionalDash(u,i,g.time))return
  switch(u.hero.id){
    case 167:return vaultPath(g,u,v)
    case 153:return strikePath(u,v,9)
    case 537:return strikePath(u,v,6)
    case 166:
      if(!manual||chargeInRange(g,u))return
      return {end:dashLanding(u,v,4)}
    case 105:return {end:dashLanding(u,v,8)}
    case 538:return {end:dashLanding(u,v,i===1?4+3*chargeLevel(u,g.time):10)}
    case 117:{
      const end={x:u.x,y:u.y},steps=u.hurricane?12:9
      for(let j=0;j<steps;j++)travel(end,v,5/steps)
      return {end}
    }
  }
}
