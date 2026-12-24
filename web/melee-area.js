import {coversStrike,strikeRange} from './strike-shapes.js'
import {kaizerActions} from './assets/kaizer-actions.js'
import {wukongActions} from './assets/wukong-actions.js'
import {meleeActions} from './assets/melee-actions.js'

// The primary has a target lock. Check other units against the horizontal
// footprint of the contact box, facing the original attack direction.
export const structure=v=>v.kind==='tower'||v.kind==='base'
export function meleeArea(g,u,key,yaw,extension=0){
  return meleeBox(g,u,meleeActions.boxes[key],yaw,u,extension)
}

export function boxArea(box,extension=0){
  return {lo:(box.forward-box.depth/2)/1000,hi:(box.forward+box.depth/2)/1000+extension,width:box.width/2000}
}

export function meleeBox(g,u,box,yaw,origin,extension=0){
  const area=boxArea(box,extension),dir={x:Math.sin(yaw),y:Math.cos(yaw)}
  return g.enemies(u,strikeRange(area)+1e-8,origin).filter(e=>
    !structure(e)&&coversStrike(area,origin,dir,e)&&!g.concealed(e,u.team))
}

export function swingBox(u,action,empowered){
  const id=u.hero.id
  if(empowered&&id===167)return wukongActions.staff.box
  if(empowered&&id===193)return kaizerActions.follow.box
  const key=id===105&&u.ramHits===2&&u.ranks[0]?'punch':id===167&&action==='Atk3'?'thrust':id
  return meleeActions.boxes[key]
}

export const axeExtension=(u,reach)=>u.hero.id===129?Math.max(0,reach-u.hero.range):0

export function besideTarget(g,u,v,reach=u.range,yaw=Math.atan2(v.x-u.x,v.y-u.y)){
  return meleeBox(g,u,swingBox(u,u.action),yaw,u,axeExtension(u,reach)).filter(e=>e!==v)
}
