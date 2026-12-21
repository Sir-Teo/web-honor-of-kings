import {turnFlames} from './angela.js'
import {shape} from './aim.js'
import {canUseCommon,commonSkills,flashLanding} from './common.js'

// The supported casts each have their own contact or launch clock.
// Bolts with a homing target keep their lock. Angela's five projectiles
// can be on opposite sides of a release boundary on the same tick.
const drawing=(s,u)=>s.u===u&&s.drawing&&s.sourceLife===u.life&&!s.i
const drawnShot=(slot,key)=>({slot,key,active:(g,u)=>g[key].some(s=>drawing(s,u))})
const flame=slot=>({slot,active:(g,u)=>g.fireballs.some(p=>
  p.u===u&&p.slot===slot&&!p.launched&&p.life===u.life)})
const combos={
  106:[{slot:0,active:(g,u)=>u.fan&&u.fan.x==null}],
  109:[drawnShot(0,'dajiShots')],
  112:[drawnShot(1,'rockets')],
  114:[{slot:1,active:(g,u)=>u.claw}],
  142:[flame(0),flame(1)],
  169:[drawnShot(2,'sunArrows')],
  174:[{slot:0,active:(g,u)=>u.oak}]
}
export function flashHelp(hero){
  if(!hero)return 'Smart targeting aims at a visible enemy hero during supported skill windups.'
  const names=combos[hero.id]?.map(({slot})=>hero.skills[slot][0])
  return names?'Tap Flash during '+names.join(' or ')+' to aim at a visible enemy hero with Smart targeting.':
    'Smart targeting uses Hero facing for '+hero.name+'.'
}
export function pendingFlashSkill(g,u){
  return combos[u.hero.id]?.find(c=>c.active(g,u))?.slot
}

export function flashSearchRange(u,slot){
  // Stay within the normal target-selection horizon. Long-range arrows
  // do not pick an enemy on the opposite side of the map.
  return Math.min(16,commonSkills.flash.reach+shape(u.hero,slot).reach)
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
