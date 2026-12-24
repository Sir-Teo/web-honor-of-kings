import {combos,drawing,pendingFlashSkill} from './flash-windup.js'
import {turnFlames} from './angela.js'
import {shape} from './aim.js'
import {canUseCommon,commonSkills,flashLanding} from './common.js'

export {pendingFlashSkill} from './flash-windup.js'

export function flashSearchRange(u,slot){
  // Stay within the normal target-selection horizon. Long-range arrows
  // do not pick an enemy on the opposite side of the map.
  const spec=shape(u.hero,slot)
  return Math.min(16,commonSkills.flash.reach+spec.reach+(spec.overhang??0))
}

export function turnFlashSkill(g,u,slot){
  if(slot==null)return
  const {x,y}=u.face
  if(u.castMotion?.slot===slot)u.castMotion.yaw=Math.atan2(x,y)
  switch(u.hero.id){
    case 106:Object.assign(u.fan,{dx:x,dy:y});break
    // The recorder watches claw and oak object identity for a new heading.
    case 114:u.claw={...u.claw,face:{x,y}};break
    case 174:u.oak={...u.oak,v:{x,y}};break
    case 142:turnFlames(g,u,slot);break
    default:{
      const {key}=combos[u.hero.id][0]
      for(const s of g[key])if(drawing(s,u))Object.assign(s,{dx:x,dy:y})
    }
  }
}

// Preview only. Keep the charge at the real hands until Flash commits.
export function flashLine(g){
  const {player:u,input:i}=g
  if(!i.preview||i.cancel||i.shape!==shape(u.hero,3,'flash')||!canUseCommon(g,u))return
  const slot=pendingFlashSkill(g,u)
  if(slot==null)return
  const spec=shape(u.hero,slot)
  if(spec.kind!=='line')return
  const origin=flashLanding(u,i.preview)
  if(origin)return {origin,spec,v:origin.face}
}
