import {tempestPath} from './kaizer.js'
import {tempestDistance} from './kaizer-motion.js'
import {dashLanding} from './nav.js'
import {hammerLanding,hammerReach} from './wuyan.js'
import {commonSkills,flashLanding} from './common.js'
import {areaLanding,reach,shape as skillShape} from './aim.js'
import {strikePath,strikeRoute} from './gao.js'
import {vaultPath,vaultReach} from './wukong.js'
import {cloudReach} from './ying.js'
import {starburn} from './starburn.js'
import {chargeInRange} from './arthur.js'

// Directional movement only. Targeted leaps, area placement, common spells
// and Ying's second ultimate cast keep their normal targeting rules.
export function directionalDash(u,i,t){
  const id=u.hero.id
  if(i===0)return id===105||id===117||id===166||id===537
  if(i===1)return id===167||id===193||id===538
  return i===2&&(id===153||id===538&&!(u.star?.until>t))
}

export function dashGuide(g,u,i,v,manual){
  if(!directionalDash(u,i,g.time))return
  const straight=distance=>({end:dashLanding(u,v,distance),distance})
  const strike=distance=>({...strikePath(u,v,distance),distance})
  switch(u.hero.id){
    case 193:{
      const {mid,to}=tempestPath(u,v)
      return {mid,end:to,distance:tempestDistance}
    }
    case 167:{
      const path=vaultPath(g,u,v)
      // Hitting a visible unit starts a second jump, not a wall collision.
      if(!path.victim)path.distance=vaultReach
      return path
    }
    case 153:return strikeRoute(u,v)
    case 537:return strike(skillShape(u.hero,i).reach)
    case 166:
      if(!manual||chargeInRange(g,u))return
      return straight(skillShape(u.hero,i).reach)
    case 105:return straight(skillShape(u.hero,i).reach)
    case 538:return straight(i===1?cloudReach(u,g.time):starburn.reach)
    case 117:{
      const steps=u===g.player?[]:undefined
      return {end:hammerLanding(u,v,Infinity,steps),distance:hammerReach,steps}
    }
  }
}

// Compare endpoints, not intervening cells. A dash that can cross a wall
// and reach open ground on the other side needs no warning.
export function collisionPoint(player,slot,{preview,shape,dashPath}){
  let distance=dashPath?.distance,end=dashPath?.end
  if(slot===3&&player.common==='flash'){
    distance=commonSkills.flash.reach
    end=flashLanding(player,preview)
  }else if(shape.snap){
    distance=reach(shape,preview)
    end=areaLanding(player,shape,preview,distance)
  }
  if(!distance)return
  const x=player.x+preview.x*distance,y=player.y+preview.y*distance
  if(!end||Math.hypot(end.x-x,end.y-y)>.1)return {x,y}
}
